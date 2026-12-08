# DESIGN.md · portada de informate.nutrición

**Idea:** como la referencia: una foto real a toda pantalla (cocina con nevera de acero de dos puertas, tiradores simétricos) y la letra encima, abajo a la izquierda, con la franja de datos debajo.
**Premisas:** nutrición basada en la evidencia científica y mejores decisiones en salud (el texto visible no repite esta frase).

## Color (verde de la referencia; editable, modo oscuro y claro por separado)
| Papel | Oscuro | Claro |
|---|---|---|
| Fondo | #0A1A12 | #F3F7EF |
| Tarjetas | #12261B | #FFFFFF |
| Letra | #F3F7F1 | #10211A |
| Acento (titular, datos, botón) | #9BD94A lima | #2E6B2A |
| Letra del botón | #0A1A12 | #FFFFFF |

Sin remolacha ni violeta en la portada.

## Letra
Títulos: **Bricolage Grotesque** (cambiable en el editor). Texto: **Hanken Grotesk**.

## Composición
Barra fija (marca · Entrar · modo) → primera pantalla (titular, texto, botón, franja de cuatro datos; de fondo la cocina) → pie con aviso sanitario. El acceso vive en un diálogo.

## La foto
Imagen aportada por Mateo (`assets/portada/nevera-original.webp`). `assets/portada/cocina.svg` la compone en horizontal: prolonga los lados con tramos reflejados, difumina todo y deja nítida solo la nevera, a la derecha del centro.

## Movimiento
Entrada única: el texto sube con desenfoque. Botones: escala 0,97 al pulsar. Con «reducir movimiento», todo quieto.

## Honestidad
Las cifras de la franja son hechos de la plataforma (5 recursos interactivos). Sin fotos de personas en la primera pantalla.
