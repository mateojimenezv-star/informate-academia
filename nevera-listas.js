/* Listas de la compra de la nevera.
   FASE 1 (ahora): obtenerListasCompra() devuelve datos de DEMOSTRACIÓN, ficticios. No son recomendaciones de nadie:
   solo sirven para ver cómo se comporta la lista. En pantalla se marcan como «Ejemplo».
   FASE 2: sustituir el cuerpo de obtenerListasCompra() por la consulta a Supabase de las listas del paciente
   (misma forma de datos) y guardar las casillas allí en vez de en este navegador. Nada más depende de dónde salgan. */

/* forma de los datos: [{ id, nombre, items: [{ id, texto }] }], en orden de semana */
const DEMO = true;
const LISTAS_DEMO = [
  { id: "s1", nombre: "Semana 1", items: ["Tomates", "Espinacas", "Garbanzos cocidos", "Yogur natural", "Pan integral", "Manzanas", "Huevos", "Aceite de oliva"] },
  { id: "s2", nombre: "Semana 2", items: ["Lentejas", "Calabacín", "Pimientos", "Plátanos", "Arroz integral", "Queso fresco", "Nueces"] },
  { id: "s3", nombre: "Semana 3", items: ["Brócoli", "Zanahorias", "Alubias cocidas", "Naranjas", "Copos de avena", "Kéfir", "Tofu"] },
  { id: "s4", nombre: "Semana 4", items: ["Cebollas", "Lechuga", "Sardinas en lata", "Peras", "Pasta integral", "Hummus", "Leche"] },
];

export async function obtenerListasCompra() {
  return LISTAS_DEMO.map(s => ({ id: s.id, nombre: s.nombre, demo: DEMO, items: s.items.map((texto, i) => ({ id: `${s.id}-${i}`, texto })) }));
}

/* casillas marcadas: en la FASE 1 se recuerdan solo en este navegador (las de la demostración) */
const CLAVE = "nevera-compra-demo";
export function leerMarcadas() {
  try { return new Set(JSON.parse(localStorage.getItem(CLAVE) || "[]")); } catch (e) { return new Set(); }
}
export function guardarMarcadas(set) {
  try { localStorage.setItem(CLAVE, JSON.stringify([...set])); } catch (e) {}
}
