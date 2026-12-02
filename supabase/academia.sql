-- =====================================================================
-- INFÓRMATE ACADEMIA: contenido por paciente y por semana
-- Requisito: haber ejecutado antes supabase/schema.sql (usa profiles, is_admin, is_active).
-- Pegar entero en Supabase > SQL Editor > New query > Run. Se puede ejecutar más de una vez.
-- =====================================================================

create table if not exists public.acad_sections (
  id uuid primary key default gen_random_uuid(),
  area text not null check (area in ('planificacion', 'recursos')),
  patient_id uuid references public.profiles(id) on delete cascade,  -- null = para todos
  title text not null default '',
  pos integer not null default 0,
  published boolean not null default false,                          -- false = borrador (el paciente no lo ve)
  created_at timestamptz not null default now()
);

create table if not exists public.acad_items (
  id uuid primary key default gen_random_uuid(),
  section_id uuid not null references public.acad_sections(id) on delete cascade,
  pos integer not null default 0,
  type text not null default 'nota',
  title text not null default '',
  blocks jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.acad_progress (
  user_id uuid not null references public.profiles(id) on delete cascade,
  item_id uuid not null references public.acad_items(id) on delete cascade,
  done boolean not null default false,
  checks jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  primary key (user_id, item_id)
);

create table if not exists public.acad_settings (
  key text primary key,
  value text not null default ''
);

create or replace function public.acad_section_visible(sid uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select public.is_admin() or exists (
    select 1 from acad_sections s
    where s.id = sid and s.published and public.is_active()
      and (s.patient_id is null or s.patient_id = auth.uid())
  );
$$;

alter table public.acad_sections enable row level security;
alter table public.acad_items enable row level security;
alter table public.acad_progress enable row level security;
alter table public.acad_settings enable row level security;

grant select, insert, update, delete on public.acad_sections, public.acad_items,
  public.acad_progress, public.acad_settings to authenticated;

-- secciones
drop policy if exists "acad admin secciones" on public.acad_sections;
create policy "acad admin secciones" on public.acad_sections for all
  using (public.is_admin()) with check (public.is_admin());
drop policy if exists "acad paciente ve sus secciones" on public.acad_sections;
create policy "acad paciente ve sus secciones" on public.acad_sections for select
  using (published and public.is_active() and (patient_id is null or patient_id = auth.uid()));

-- documentos
drop policy if exists "acad admin documentos" on public.acad_items;
create policy "acad admin documentos" on public.acad_items for all
  using (public.is_admin()) with check (public.is_admin());
drop policy if exists "acad paciente ve documentos" on public.acad_items;
create policy "acad paciente ve documentos" on public.acad_items for select
  using (public.acad_section_visible(section_id));

-- progreso: cada paciente solo lo suyo; la nutricionista puede leerlo todo
drop policy if exists "acad ver mi progreso" on public.acad_progress;
create policy "acad ver mi progreso" on public.acad_progress for select
  using (user_id = auth.uid() or public.is_admin());
drop policy if exists "acad crear mi progreso" on public.acad_progress;
create policy "acad crear mi progreso" on public.acad_progress for insert
  with check (user_id = auth.uid() and exists (
    select 1 from public.acad_items i where i.id = item_id and public.acad_section_visible(i.section_id)));
drop policy if exists "acad editar mi progreso" on public.acad_progress;
create policy "acad editar mi progreso" on public.acad_progress for update
  using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists "acad borrar mi progreso" on public.acad_progress;
create policy "acad borrar mi progreso" on public.acad_progress for delete
  using (user_id = auth.uid());

-- ajustes (textos de las páginas)
drop policy if exists "acad leer ajustes" on public.acad_settings;
create policy "acad leer ajustes" on public.acad_settings for select to authenticated using (true);
drop policy if exists "acad admin ajustes" on public.acad_settings;
create policy "acad admin ajustes" on public.acad_settings for all
  using (public.is_admin()) with check (public.is_admin());

-- ---------------------------------------------------------------------
-- REGISTRO ABIERTO POR ENLACE
-- Cualquiera con el enlace puede crear su cuenta con correo y contraseña.
-- El código de invitación pasa a ser opcional (si es válido, asigna grupo).
-- Solo ve contenido publicado para todos o para esa persona, nunca el de otros.
-- ---------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  v_code text := upper(trim(coalesce(new.raw_user_meta_data->>'invite_code', '')));
  v_group uuid;
begin
  if new.raw_user_meta_data->>'consent' is distinct from 'true' then
    raise exception 'Debes aceptar la política de privacidad';
  end if;

  if v_code <> '' then
    update invite_codes
       set uses_left = uses_left - 1
     where code = v_code and active and uses_left > 0
     returning group_id into v_group;
  end if;

  insert into profiles (id, email, full_name, group_id, consent_at)
  values (new.id, new.email, new.raw_user_meta_data->>'full_name', v_group, now());

  return new;
end $$;
