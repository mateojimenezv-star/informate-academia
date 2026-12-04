# Agencia de Infórmate Academia

Este espacio funciona como una agencia: Mateo encarga y varios agentes especializados trabajan. Cada agente es un archivo en `.claude/agents/`.

| Agente | Rol | Toca código |
|---|---|---|
| `director-pedagogico` | Brainstorming y opinión sincera sobre cada recurso: si enseña bien, si puede malinterpretarse, si es demasiado complejo. | No |
| `disenador-web` | Convierte las ideas en recursos interactivos reales y crea la identidad visual (logo, iconos, ilustraciones). | Sí |

## Flujo habitual
1. Mateo sube o describe un recurso → `director-pedagogico` lo evalúa y propone mejoras (con un brief para el diseñador si procede).
2. Mateo decide qué se hace → `disenador-web` lo construye, lo verifica en el navegador y actualiza `GUIA.md`.

## Normas comunes
- Español de España, tuteo, frases cortas. Sin promesas de resultados ni postureo «fit».
- Marca: remolacha como acento, verde para lo completado, nunca violeta; modo claro y oscuro.
- Rigor: ningún dato científico sin fuente verificable.
- Para añadir otro agente, crea otro `.md` en `.claude/agents/` con el mismo formato.
