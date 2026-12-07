-- Textos editables de la web (portada inicio-nevera.html y vistas sueltas de los recursos).
-- Los cambios de «Editar textos» se guardan en acad_settings con claves que empiezan por «txt:».
-- Dentro de la Academia ya se leen (usuarios con sesión). Esto deja que también los lea quien visita la portada
-- sin iniciar sesión. Solo esas claves: el resto de ajustes sigue siendo privado. Escribir sigue siendo solo de la administradora.
-- Se puede ejecutar más de una vez.

grant select on public.acad_settings to anon;

drop policy if exists "textos web publicos" on public.acad_settings;
create policy "textos web publicos" on public.acad_settings
  for select to anon
  using (key like 'txt:%');
