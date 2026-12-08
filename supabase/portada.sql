-- =====================================================================
-- PORTADA PÚBLICA
-- Requisito: haber ejecutado antes supabase/academia.sql.
-- Pegar entero en Supabase > SQL Editor > New query > Run. Se puede ejecutar más de una vez.
-- =====================================================================

-- Quien no ha iniciado sesión solo puede LEER la fila «portada». Nada más.
grant select on public.acad_settings to anon;
drop policy if exists "portada publica" on public.acad_settings;
create policy "portada publica" on public.acad_settings for select to anon using (key = 'portada');

-- Imágenes de la portada: se ven sin sesión; solo la administradora sube, cambia o borra.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('portada', 'portada', true, 5242880, array['image/png', 'image/jpeg', 'image/webp'])
on conflict (id) do update
  set public = true, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "portada admin imagenes" on storage.objects;
create policy "portada admin imagenes" on storage.objects for all to authenticated
  using (bucket_id = 'portada' and public.is_admin())
  with check (bucket_id = 'portada' and public.is_admin());
