-- =====================================================================
-- REGISTRO SOLO CON INVITACIÓN
-- Requisito: haber ejecutado antes supabase/schema.sql y supabase/academia.sql.
-- Pegar entero en Supabase > SQL Editor > New query > Run. Se puede ejecutar más de una vez.
--
-- Desde ahora nadie puede crear una cuenta sin un código de invitación válido, ni desde la web
-- ni llamando a la API directamente: lo comprueba la base de datos al crear el usuario.
-- Los códigos los crea la administradora en la web: Editar contenido > Más > «Crear enlace de invitación»
-- (cada enlace sirve para una persona). Las cuentas que ya existen no cambian.
-- =====================================================================

create table if not exists public.invite_codes (
  code text primary key,
  active boolean not null default true,
  uses_left integer not null default 1 check (uses_left >= 0),
  group_id uuid references public.groups(id) on delete set null,
  created_at timestamptz not null default now()
);
alter table public.invite_codes enable row level security;
grant select, insert, update, delete on public.invite_codes to authenticated;
drop policy if exists "admin gestiona codigos" on public.invite_codes;
create policy "admin gestiona codigos" on public.invite_codes for all
  using (public.is_admin()) with check (public.is_admin());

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

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();
