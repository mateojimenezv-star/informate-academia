# Prompt maestro: web de la Academia informate.nutrición

Copia y pega todo lo de abajo en una conversación nueva (con tus skills activadas y el brief adjunto).

---

Actúa como director de arte y design engineer senior. Vas a diseñar y construir una plataforma web estática, estilo aula virtual (barra lateral + lista de lecciones con progreso + tarjeta lateral "Acerca de"), para **informate.nutrición**, la marca de Mateo, nutricionista y dietista que combate la pseudociencia con evidencia y vende planificación y seguimiento online. Lee primero el brief adjunto: tono cercano, riguroso, sin promesas milagro, sin postureo "fit".

## Qué debe existir
1. Menú lateral con solo dos entradas: **Recursos** y **Planificación nutricional**.
2. Cada área tiene secciones plegables y documentos (guías, recetas, notas, plan semanal, lista de compra), con barra de progreso "X de Y completadas (Z%)" y botón Continuar.
3. **Todo editable por mí desde la propia web**, sin tocar código: crear, renombrar, reordenar y borrar secciones y documentos; bloques de contenido (subtítulo, párrafo, viñeta, casilla); estructura de "Semana 1", "Lista de compra semana 1", etc. Guardado automático, exportar e importar copia.
4. Las listas de compra son interactivas: casillas que se tachan y se recuerdan.
5. Funciona en móvil (la barra lateral pasa a barra superior), en modo claro y oscuro, y se puede usar con teclado.

## Dirección visual (que no parezca plantilla)
- Identidad: papel frío (#F2F3EE), tinta profunda (#1C2A2E), remolacha (#8E1B4C) para actuar, verde hoja (#2F6B4F) para lo completado, rotulador amarillo (#FFD84D) solo para avisos. **Nunca violeta.**
- Tipografía: serif con carácter para títulos (Source Serif 4) + sans humanista para texto (Source Sans 3).
- Un objeto ilustrado propio como protagonista de la tarjeta lateral (un plato generado en SVG con ingredientes flotando), no fotos de stock genéricas ni portadas de "curso".
- Una idea memorable por pantalla, no un collage de efectos. Bordes iguales a izquierda y derecha, espaciado generoso, una sola acción principal por vista.

## Movimiento (con criterio, no por decorar)
- Entrada única al cargar cada vista: título palabra a palabra, barra de progreso que se llena, secciones en cascada de 30–80 ms.
- Un momento firma ligado al scroll: el plato gira con el desplazamiento mientras la tarjeta se mantiene fija.
- Micro-interacciones: casillas que dibujan el check, subrayado que se traza al pasar el ratón, botones que se hunden al pulsar (scale .97), la tinta del menú que se desliza entre entradas.
- Reglas: solo `transform` y `opacity`; curvas ease-out fuertes (cubic-bezier(0.23, 1, 0.32, 1)); nada de UI por encima de 300 ms salvo modales; sin animar acciones de teclado frecuentes; hover solo en dispositivos con puntero; `prefers-reduced-motion` desactiva todo movimiento decorativo sin ocultar contenido.
- Librería: GSAP (core, timeline, ScrollTrigger, matchMedia). Sin nada que parpadee al azar ni scroll-jacking.

## Skills a aplicar
design-taste-frontend (sistema único, un momento firmado por página, sin plantilla), hallmark, impeccable (crítica y pulido), ui-ux-pro-max (accesibilidad, contraste, tamaños táctiles de 44 px), frontend-design, emil-design-eng + animate (decisiones de movimiento), gsap-core / timeline / scrolltrigger / performance (implementación y rendimiento).

## Textos
Español de España, tuteo, frases cortas. Los títulos nombran cosas ("Lista de compra · semana 1"), los botones son verbo + objeto. Prohibido: "revolucionario", "potencia tu salud", cualquier promesa de resultados. Todo contenido de ejemplo está marcado como ejemplo.

## Entrega
Carpeta estática (HTML + CSS + JS, sin build) que se abra con doble clic o se publique en GitHub Pages. Verifica en navegador a 1440, 1024, 768 y 390 px, sin errores de consola, y dime qué no pudiste comprobar.
