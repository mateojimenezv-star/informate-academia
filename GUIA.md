# Infórmate Academia: puesta en marcha

Una sola web (esta carpeta) + tu proyecto de Supabase. Cada persona crea su cuenta con correo y contraseña y ve solo lo suyo.

## 1. Base de datos (una vez)
1. Supabase → **SQL Editor → New query**.
2. Si es un proyecto nuevo, pega y ejecuta primero `supabase/schema.sql` (crea perfiles y permisos).
3. Pega y ejecuta `supabase/academia.sql` (crea el contenido por semanas y abre el registro por enlace). Se puede ejecutar más de una vez.
3b. Pega y ejecuta `supabase/academia-archivos.sql` (crea el depósito privado para PDF y Word, de hasta 20 MB).
4. En **Authentication → URL Configuration** pon como *Site URL* la dirección de la web y añade `https://TU-USUARIO.github.io/informate-academia/**` en *Redirect URLs*.
5. Hazte administradora, con tu correo (después de crear tu cuenta en la web):
   `update public.profiles set role = 'admin' where email = 'TU_CORREO';`

## 2. Publicación
GitHub Pages: repositorio → **Settings → Pages → Deploy from a branch → main / (root)**. La dirección será `https://TU-USUARIO.github.io/informate-academia/`.

## 3. Uso
- **Enlace para pacientes:** entra como administradora → *Editar contenido* → **Copiar enlace de registro**. Quien lo abra ve «Crear cuenta»; con su correo y contraseña ya puede entrar. Debe confirmar el correo si lo tienes activado en Supabase.
- **Primera vez:** en cada página, *Editar contenido* → **Crear contenido inicial**.
- **Preparar la planificación de un paciente:** menú **Pacientes** (solo lo ves tú) → pulsa su nombre (hay buscador por nombre o correo) → **Añadir semana** (queda en *Borrador*) → *Editar contenido* y rellénala → pulsa **Borrador** para pasarla a **Publicada**. El paciente la ve al volver a entrar con su cuenta. En su ficha ves también cuántos documentos ha completado.
- **Contenido para todos:** la bienvenida (en *Planificación nutricional*) y los *Recursos* son iguales para todos los pacientes. Lo de cada persona va solo en su ficha de *Pacientes*.
- **Subir un PDF o Word:** entra en un documento (Recursos o Planificación) → *Editar contenido* → **Archivo (PDF o Word)** → **Subir PDF o Word**. El paciente lo ve como una tarjeta que se abre o descarga. Para cambiarlo, vuelve a subir otro; el anterior se borra.
- **Borrar:** papelera → vuelve a pulsarla (*¿Eliminar?*). Se borra de la base de datos con todo lo que contiene.

## Probar sin base de datos
`index.html?demo` desde un servidor local: datos solo en ese navegador.

## Pendiente de rellenar
`legal.html` es una plantilla: completa tus datos entre corchetes y revísala antes de recibir pacientes (incluye datos de salud).
