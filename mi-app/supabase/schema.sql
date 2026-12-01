-- =====================================================================
-- ESQUEMA: App de pacientes (Supabase, plan gratuito)
-- Pegar entero en: Supabase > SQL Editor > New query > Run
-- =====================================================================

-- ---------- TABLAS ----------

create table public.groups (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  created_at timestamptz not null default now()
);

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  full_name text,
  role text not null default 'patient' check (role in ('patient', 'admin')),
  status text not null default 'active' check (status in ('active', 'blocked')),
  group_id uuid references public.groups(id) on delete set null,
  consent_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.invite_codes (
  code text primary key,
  active boolean not null default true,
  uses_left integer not null default 1 check (uses_left >= 0),
  group_id uuid references public.groups(id) on delete set null,
  created_at timestamptz not null default now()
);

create table public.folders (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  position integer not null default 0,
  created_at timestamptz not null default now()
);

create table public.documents (
  id uuid primary key default gen_random_uuid(),
  folder_id uuid not null references public.folders(id) on delete cascade,
  title text not null,
  kind text not null check (kind in ('pdf', 'image', 'video', 'link')),
  storage_path text,
  url text,
  position integer not null default 0,
  created_at timestamptz not null default now(),
  constraint document_has_source check (
    (kind = 'link' and url is not null) or (kind <> 'link' and storage_path is not null)
  )
);

create table public.document_access (
  document_id uuid not null references public.documents(id) on delete cascade,
  group_id uuid references public.groups(id) on delete cascade,
  user_id uuid references public.profiles(id) on delete cascade,
  constraint one_target check ((group_id is null) <> (user_id is null))
);

create unique index document_access_unique on public.document_access (
  document_id,
  coalesce(group_id, '00000000-0000-0000-0000-000000000000'::uuid),
  coalesce(user_id, '00000000-0000-0000-0000-000000000000'::uuid)
);

create table public.document_views (
  user_id uuid not null references public.profiles(id) on delete cascade,
  document_id uuid not null references public.documents(id) on delete cascade,
  viewed_at timestamptz not null default now(),
  primary key (user_id, document_id)
);

create table public.announcements (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  body text not null,
  created_at timestamptz not null default now()
);

-- ---------- FUNCIONES AUXILIARES ----------

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from profiles where id = auth.uid() and role = 'admin');
$$;

create or replace function public.is_active()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from profiles where id = auth.uid() and status = 'active');
$$;

create or replace function public.can_access_document(doc_id uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select public.is_admin() or (
    public.is_active() and exists (
      select 1
      from document_access a
      join profiles p on p.id = auth.uid()
      where a.document_id = doc_id
        and (a.user_id = p.id or (a.group_id is not null and a.group_id = p.group_id))
    )
  );
$$;

-- Impide que un paciente cambie su rol, su estado, su grupo o su correo desde la app.
create or replace function public.protect_profile()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  -- auth.uid() es nulo cuando se trabaja directamente en el SQL Editor (acceso de confianza)
  if auth.uid() is not null and not public.is_admin() then
    new.role := old.role;
    new.status := old.status;
    new.group_id := old.group_id;
    new.email := old.email;
    new.consent_at := old.consent_at;
  end if;
  return new;
end $$;

create trigger protect_profile_columns
before update on public.profiles
for each row execute function public.protect_profile();

-- Al registrarse: exige un código de invitación válido y consentimiento.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  v_code text := upper(trim(coalesce(new.raw_user_meta_data->>'invite_code', '')));
  v_group uuid;
begin
  if new.raw_user_meta_data->>'consent' is distinct from 'true' then
    raise exception 'Debes aceptar la política de privacidad';
  end if;

  update invite_codes
     set uses_left = uses_left - 1
   where code = v_code and active and uses_left > 0
   returning group_id into v_group;

  if not found then
    raise exception 'Código de invitación no válido o agotado';
  end if;

  insert into profiles (id, email, full_name, group_id, consent_at)
  values (new.id, new.email, new.raw_user_meta_data->>'full_name', v_group, now());

  return new;
end $$;

create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

-- Permite al paciente borrar su propia cuenta y sus datos.
create or replace function public.delete_my_account()
returns void language plpgsql security definer set search_path = public as $$
begin
  delete from auth.users where id = auth.uid();
end $$;

revoke execute on function public.delete_my_account() from anon;
grant execute on function public.delete_my_account() to authenticated;

-- ---------- ROW LEVEL SECURITY ----------

alter table public.groups enable row level security;
alter table public.profiles enable row level security;
alter table public.invite_codes enable row level security;
alter table public.folders enable row level security;
alter table public.documents enable row level security;
alter table public.document_access enable row level security;
alter table public.document_views enable row level security;
alter table public.announcements enable row level security;

-- Permisos de tabla (RLS decide qué filas). Necesario en proyectos sin "auto grant".
grant select, insert, update, delete on public.groups, public.invite_codes, public.folders,
  public.documents, public.document_access, public.document_views, public.announcements to authenticated;

-- Columnas que el usuario puede tocar directamente (el trigger filtra el resto)
revoke all on public.profiles from authenticated, anon;
grant select, update (full_name, status, group_id) on public.profiles to authenticated;

-- groups
create policy "admin gestiona grupos" on public.groups for all
  using (public.is_admin()) with check (public.is_admin());
create policy "paciente ve su grupo" on public.groups for select
  using (public.is_active() and id in (select group_id from profiles where id = auth.uid()));

-- profiles
create policy "ver mi perfil" on public.profiles for select
  using (id = auth.uid());
create policy "admin ve todos los perfiles" on public.profiles for select
  using (public.is_admin());
create policy "editar mi perfil" on public.profiles for update
  using (id = auth.uid()) with check (id = auth.uid());
create policy "admin edita perfiles" on public.profiles for update
  using (public.is_admin()) with check (public.is_admin());

-- invite_codes: solo admin (el registro lo valida la función handle_new_user)
create policy "admin gestiona codigos" on public.invite_codes for all
  using (public.is_admin()) with check (public.is_admin());

-- folders
create policy "admin gestiona carpetas" on public.folders for all
  using (public.is_admin()) with check (public.is_admin());
create policy "paciente ve carpetas" on public.folders for select
  using (public.is_active());

-- documents
create policy "admin gestiona documentos" on public.documents for all
  using (public.is_admin()) with check (public.is_admin());
create policy "paciente ve documentos asignados" on public.documents for select
  using (public.can_access_document(id));

-- document_access: solo admin
create policy "admin gestiona accesos" on public.document_access for all
  using (public.is_admin()) with check (public.is_admin());

-- document_views: cada paciente solo ve y marca lo suyo
create policy "ver mis vistas" on public.document_views for select
  using (user_id = auth.uid());
create policy "marcar mis vistas" on public.document_views for insert
  with check (user_id = auth.uid() and public.can_access_document(document_id));
create policy "actualizar mis vistas" on public.document_views for update
  using (user_id = auth.uid()) with check (user_id = auth.uid());

-- announcements
create policy "ver avisos" on public.announcements for select
  using (public.is_active() or public.is_admin());
create policy "admin gestiona avisos" on public.announcements for all
  using (public.is_admin()) with check (public.is_admin());

-- ---------- STORAGE (bucket privado) ----------

insert into storage.buckets (id, name, public)
values ('documents', 'documents', false)
on conflict (id) do nothing;

create policy "admin sube y gestiona ficheros" on storage.objects for all to authenticated
  using (bucket_id = 'documents' and public.is_admin())
  with check (bucket_id = 'documents' and public.is_admin());

create policy "paciente lee ficheros asignados" on storage.objects for select to authenticated
  using (
    bucket_id = 'documents' and exists (
      select 1 from public.documents d
      where d.storage_path = storage.objects.name
        and public.can_access_document(d.id)
    )
  );

-- ---------- PRIMER ADMIN Y PRIMER CÓDIGO ----------
-- 1) Regístrate en la app con tu correo (con un código cualquiera que crees abajo).
-- 2) Después ejecuta esta línea cambiando el correo por el tuyo:
--    update public.profiles set role = 'admin' where email = 'TU_CORREO@ejemplo.com';
-- Para tu primer código de invitación, puedes crearlo desde el panel de admin.
-- Si necesitas uno ahora mismo para registrarte, ejecuta:
--    insert into public.invite_codes (code, uses_left) values ('BIENVENIDO1', 5);
