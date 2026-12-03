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
- **Plato de Harvard (3D):** vive en **Planificación nutricional** (lo ven todos los pacientes). Si ya tenías contenido y no aparece, entra como administradora y pulsa **Añadir el plato de Harvard 3D** (solo aparece mientras no exista). Si lo creaste en Recursos en una versión anterior, al entrar como administradora se mueve solo a Planificación, con sus textos. Para cambiar los textos: abre el documento → *Editar contenido* → en el bloque «Plato de Harvard (3D)» despliega cada zona (verduras, proteína, cereales, aceite, agua) y edita nombre, proporción, título, explicación, ejemplos y consejo; se guarda solo. «Restaurar textos de ejemplo» recupera los originales. El paciente gira el plato, hace zoom (rueda con el visor enfocado, o pellizco en el móvil) y pulsa un alimento o uno de los botones de abajo para ver el cuadro. No necesita cambios en la base de datos. Si el navegador no admite WebGL o no hay conexión, se muestra el mismo contenido como texto.
- **Guía del etiquetado nutricional:** vive en **Recursos** (4 diapositivas interactivas: caja de cereales que se inclina y se gira, ingredientes de mayor a menor con sus porcentajes, valor nutricional con una calculadora de raciones, y la pregunta del monigote con el puente entre entender la etiqueta y decidir mejor). Si ya tenías contenido y no aparece, entra como administradora y pulsa **Añadir la guía del etiquetado**. Para cambiar los textos: abre el documento → *Editar contenido* → en el bloque «Guía del etiquetado» despliega cada diapositiva y edita título y texto; se guarda solo. Las imágenes están en `assets/etiquetado/`. También se puede ver suelta, con los textos por defecto, en `etiquetado.html`.
- **Apartado Nutri-Score:** vive en **Recursos** como el documento «Nutri-Score»: subtítulo «¿Debería fijarme en él?», un texto de introducción y 7 diapositivas interactivas en este orden: objetivo animado; balanza de nutrientes que mueve la nota; escanear productos de una estantería; adivinar la nota de los cereales, difuminada hasta responder, con lupa; atajo visual frente a criterio único; «Tú decides» (yogur entero frente a yogur de soja y filete frente a lentejas, sin Nutri-Score); y «Tener criterio», con el resumen de esas dos parejas. Los rótulos de las visualizaciones (nombres de productos, ejemplos y las explicaciones de «Tú decides») están en `nutriscore.js`. Si ya tenías contenido y no aparece, entra como administradora y pulsa **Añadir el apartado Nutri-Score**. Para cambiar los textos: abre el documento → *Editar contenido* → el subtítulo y el párrafo son bloques normales; en el bloque «Guía del Nutri-Score» despliega cada diapositiva y edita título y texto (la 5 también la pregunta del monigote); se guarda solo. Las imágenes están en `assets/nutriscore/`. También se puede ver suelta, con los textos por defecto, en `nutriscore.html`.
- **Tamaño y color de letra:** en *Editar contenido*, cada diapositiva de las dos guías (etiquetado y Nutri-Score) tiene, al desplegarla, un control de **tamaño** (60–200 %) y de **color** para el título y otro para el texto. Los subtítulos, párrafos y viñetas de cualquier documento tienen el suyo debajo del campo de texto. «Restablecer letra» vuelve al estilo original. El color elegido es fijo: si lo pones muy claro u oscuro, revísalo también en el modo contrario (claro/oscuro).
- **Borrar:** papelera → vuelve a pulsarla (*¿Eliminar?*). Se borra de la base de datos con todo lo que contiene.

## Probar sin base de datos
`index.html?demo` desde un servidor local: datos solo en ese navegador.

## Pendiente de rellenar
`legal.html` es una plantilla: completa tus datos entre corchetes y revísala antes de recibir pacientes (incluye datos de salud).
