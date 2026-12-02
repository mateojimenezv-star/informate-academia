-- =====================================================================
-- INFÓRMATE ACADEMIA: archivos (PDF y Word) en los documentos
-- Requisito: haber ejecutado antes supabase/academia.sql.
-- Pegar entero en Supabase > SQL Editor > New query > Run. Se puede ejecutar más de una vez.
-- =====================================================================

-- Depósito privado: nadie accede sin sesión y permiso.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'academia', 'academia', false, 20971520,
  array['application/pdf', 'application/msword',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document']
)
on conflict (id) do update
  set file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- Un documento es visible si lo es su sección (la misma regla que ya usan los textos).
create or replace function public.acad_item_visible(iid uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select public.is_admin() or exists (
    select 1 from acad_items i
    where i.id = iid and public.acad_section_visible(i.section_id)
  );
$$;

-- La ruta de cada archivo empieza por el id de su documento: "<item_id>/<fichero>".
drop policy if exists "acad admin archivos" on storage.objects;
create policy "acad admin archivos" on storage.objects for all to authenticated
  using (bucket_id = 'academia' and public.is_admin())
  with check (bucket_id = 'academia' and public.is_admin());

drop policy if exists "acad paciente lee archivos" on storage.objects;
create policy "acad paciente lee archivos" on storage.objects for select to authenticated
  using (
    bucket_id = 'academia'
    and public.is_active()
    and public.acad_item_visible(((storage.foldername(name))[1])::uuid)
  );
