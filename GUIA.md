# Guía paso a paso (sin conocimientos de programación)

Tiempo estimado: 1 hora. Todo es gratuito.

## 1. Crear la base de datos en Supabase

1. Entra en **supabase.com** y crea una cuenta gratuita (con tu correo, sin tarjeta).
2. Pulsa **New project**. Elige un nombre (p. ej. `mi-consulta`), una contraseña para la base de datos (guárdala en un gestor de contraseñas) y la región **Europe (Frankfurt)**.
3. Espera 1–2 minutos a que se cree.
4. En el menú izquierdo, entra en **SQL Editor** → **New query**.
5. Abre el fichero `supabase/schema.sql` de esta carpeta, copia **todo** su contenido, pégalo y pulsa **Run**. Debe aparecer "Success". Si sale un error, copia el mensaje y pídeme ayuda.

## 2. Copiar tus claves en la app

1. En Supabase, ve a **Project Settings → API**.
2. Copia **Project URL** y la clave **anon public** (la de `anon`, nunca la `service_role`).
3. Abre `config.js` y sustituye `TU-PROYECTO` y `TU_ANON_KEY_PUBLICA` por esos valores. Guarda el fichero.

## 3. Configurar los correos y las redirecciones

1. En Supabase: **Authentication → URL Configuration**.
2. En **Site URL** pon la dirección de tu app (la que obtendrás en el paso 4), por ejemplo `https://tu-usuario.github.io/mi-app/`.
3. En **Redirect URLs** añade `https://tu-usuario.github.io/mi-app/**`.
4. En **Authentication → Providers → Email** deja activado el correo con contraseña y la confirmación por correo.
5. Opcional: en **Authentication → Sign In / Providers** puedes limitar la longitud mínima de la contraseña a 8.

## 4. Publicar la app (hosting gratuito)

Opción recomendada: **GitHub Pages**.

1. Crea una cuenta gratuita en **github.com**.
2. Pulsa **New repository**, nómbralo `mi-app` y márcalo como **Public** (necesario para Pages gratis). No se publica ningún dato de pacientes: solo código, y las claves públicas de Supabase.
3. Pulsa **uploading an existing file** y arrastra **todo el contenido** de la carpeta `mi-app` (incluida la carpeta `.github`; si no se ve, usa la opción de subir carpeta o pídeme ayuda). Pulsa **Commit changes**.
4. Ve a **Settings → Pages**. En **Source** elige **Deploy from a branch**, rama `main`, carpeta `/ (root)`. Guarda.
5. En 1–2 minutos aparecerá la dirección `https://tu-usuario.github.io/mi-app/`. Esa es tu app.
6. Vuelve al paso 3 y pon esa dirección.

Alternativa: **Cloudflare Pages** (conectas el repositorio y no hace falta configurar nada).

## 5. Crearte como administradora

1. En Supabase, en **SQL Editor**, ejecuta el código de invitación de arranque que está al final de `schema.sql`:
   `insert into public.invite_codes (code, uses_left) values ('BIENVENIDO1', 5);`
   (Si ya lo ejecutaste, no pasa nada: sigue adelante.)
2. Abre tu app, pulsa **Crear cuenta con código de invitación**, usa el código `BIENVENIDO1`, tu correo y una contraseña. Confirma el correo que te llega.
3. Vuelve a Supabase, **SQL Editor**, y ejecuta (cambiando el correo):
   `update public.profiles set role = 'admin' where email = 'TU_CORREO@ejemplo.com';`
4. Entra en la app. Verás **Panel nutricionista** en el menú.
5. Desde el panel, crea tus códigos de invitación (pestaña **Códigos**) y úsalos para cada paciente. Puedes borrar `BIENVENIDO1` cuando quieras.

## 6. Subir contenido

1. Panel → **Documentos** → **Nueva carpeta** (p. ej. "Plan semanal", "Recetas", "Guías", "Lista de la compra").
2. Dentro de cada carpeta, **+ Añadir documento**. Elige tipo, título y fichero (o un enlace https).
3. Para cada documento o carpeta, pulsa **Acceso** y marca el grupo o los pacientes que lo pueden ver.
4. Para un grupo nuevo: **Grupos** → crea el grupo. Luego, en **Pacientes**, asigna a cada paciente su grupo.

## 7. Probarla en el móvil

1. Abre la dirección de la app en el móvil.
2. **Android (Chrome):** menú ⋮ → **Instalar aplicación** o **Añadir a pantalla de inicio**.
3. **iPhone (Safari):** botón Compartir → **Añadir a pantalla de inicio**. (Importante: hazlo desde Safari; en iPhone solo funciona desde Safari.)
4. Regístrate como paciente de prueba desde otro correo tuyo con un código de invitación y comprueba: que ves solo lo asignado, que el visor abre el PDF, que cerrar sesión funciona y que eliminar la cuenta borra el acceso.

## 8. Ping semanal (evitar la pausa de Supabase)

Supabase pausa los proyectos gratuitos tras una semana sin actividad. El fichero `.github/workflows/ping.yml` lo evita:

1. En GitHub, en tu repositorio: **Settings → Secrets and variables → Actions → New repository secret**.
2. Crea `SUPABASE_URL` (la Project URL) y `SUPABASE_ANON_KEY` (la clave anon).
3. Ve a **Actions**, activa los workflows si GitHub lo pide y pulsa **Run workflow** una vez para probarlo. Debe salir "Ping OK".

Nota: GitHub desactiva los workflows programados de repositorios públicos tras 60 días sin actividad en el repositorio. Si pasa, vuelve a activarlos en la pestaña Actions.

## Límites reales del plan gratuito

| Recurso | Límite gratuito | Cómo evitarlo |
|---|---|---|
| Almacenamiento de ficheros | 1 GB | Comprime los PDF (p. ej. con ilovepdf.com o Adobe Acrobat "Reducir tamaño"); para vídeos, usa enlaces de YouTube en modo "no listado" en vez de subir el fichero |
| Ancho de banda | 5 GB/mes | Pocos pacientes con PDF ligeros no llegan nunca; evita subir vídeos |
| Usuarios activos mensuales | 50.000 | De sobra para una consulta |
| Pausa por inactividad | Tras 7 días sin actividad | Ping semanal (paso 8) |
| Tamaño máximo por fichero | 50 MB (límite de la app) | Comprimir |
| Hosting (GitHub Pages) | 1 GB de repositorio, 100 GB/mes de tráfico (orientativo) | No subir ficheros de pacientes al repositorio |

Si algún día te quedas corta de espacio, el paso natural es pagar 25 $/mes en Supabase Pro. No es obligatorio ahora.

## Privacidad: recomendaciones

- Revisa y firma los textos de `legal.html` con un profesional. Están marcados como plantilla.
- No subas al repositorio ningún fichero de pacientes: todo va a Supabase, que es privado.
- Nunca compartas la clave `service_role` ni la pongas en ningún fichero.
- Si un paciente pide que borres sus datos, elimínalo desde **Pacientes** y el resto lo hace su propia opción "Eliminar mi cuenta".
