/* Activos de la nevera (fotos, modelos, entorno): lee assets/nevera/manifest.json y carga, sin prisa y de uno en uno,
   solo lo que esté marcado como «listo». Lo que falta o falla se queda con su versión dibujada por código: la escena
   nunca espera a nada de esto. Formatos:
   - .gltf / .glb: modelo glTF 2.0. Se centra, se tumba si hace falta y se escala a «tamano» (su medida mayor, en metros).
   - .png: foto recortada con fondo transparente. .jpg: textura. .hdr: entorno equirectangular 2:1. */
import * as THREE from "three";

export const BASE = "assets/nevera/";
let manifest = null;

export async function leerManifest() {
  if (manifest) return manifest;
  try {
    const r = await fetch(BASE + "manifest.json", { cache: "no-cache" });
    manifest = r.ok ? await r.json() : {};
  } catch (e) { manifest = {}; }
  return manifest;
}
/* la entrada de un elemento si está lista para usarse; si no, null (se usa la versión hecha por código) */
export function entrada(grupo, id) {
  const e = manifest && manifest[grupo] && manifest[grupo][id];
  return e && e.listo && e.archivo ? e : null;
}

/* ---------- cargadores (se importan la primera vez que hacen falta) ---------- */
let gltfLoader = null;
async function cargadorGLTF(draco) {
  if (!gltfLoader) {
    const { GLTFLoader } = await import("three/addons/loaders/GLTFLoader.js");
    gltfLoader = new GLTFLoader();
  }
  if (draco && !gltfLoader.dracoLoader) {
    const { DRACOLoader } = await import("three/addons/loaders/DRACOLoader.js");
    const d = new DRACOLoader(); d.setDecoderPath("https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/libs/draco/gltf/");
    gltfLoader.setDRACOLoader(d);
  }
  return gltfLoader;
}
export async function cargarGLTF(e) {
  const l = await cargadorGLTF(!!e.draco);
  return l.loadAsync(BASE + e.archivo);
}
export async function cargarHDR(renderer, e) {
  const { RGBELoader } = await import("three/addons/loaders/RGBELoader.js");
  const t = await new RGBELoader().loadAsync(BASE + e.archivo);
  t.mapping = THREE.EquirectangularReflectionMapping;
  const pm = new THREE.PMREMGenerator(renderer), rt = pm.fromEquirectangular(t);
  pm.dispose(); t.dispose();
  return rt;
}
export async function cargarTextura(ruta, color) {
  const t = await new THREE.TextureLoader().loadAsync(BASE + ruta);
  if (color) t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

/* ---------- preparar un modelo para instanciarlo muchas veces ---------- */
const _box = new THREE.Box3(), _v = new THREE.Vector3(), _m = new THREE.Matrix4();
/* gira la geometría para que su eje más corto quede vertical y el más largo a lo largo de x (una pieza tumbada) */
function tumbar(g) {
  g.computeBoundingBox(); const s = g.boundingBox.getSize(_v), e = [s.x, s.y, s.z];
  const orden = [0, 1, 2].sort((a, b) => e[b] - e[a]);          /* de mayor a menor */
  const L = orden[0], M = orden[1], S = orden[2], fila = i => [0, 1, 2].map(k => (k === i ? 1 : 0));
  const rx = fila(L), ry = fila(S), rz = fila(M);
  /* que sea un giro y no un espejo (si no, las caras se verían del revés) */
  const det = rx[0] * (ry[1] * rz[2] - ry[2] * rz[1]) - rx[1] * (ry[0] * rz[2] - ry[2] * rz[0]) + rx[2] * (ry[0] * rz[1] - ry[1] * rz[0]);
  if (det < 0) rz.forEach((v, i) => { rz[i] = -v; });
  g.applyMatrix4(_m.set(...rx, 0, ...ry, 0, ...rz, 0, 0, 0, 0, 1));
}
/* devuelve las variantes de un modelo (una por malla) centradas, con la postura pedida y todas a la misma escala */
export function prepararVariantes(scene, { tamano, postura = "libre", excluir = [] }) {
  const out = [];
  scene.updateMatrixWorld(true);
  scene.traverse(o => {
    if (!o.isMesh || excluir.includes(o.name)) return;
    const g = o.geometry.clone();
    for (const k of Object.keys(g.attributes)) if (!["position", "normal", "uv"].includes(k)) g.deleteAttribute(k);
    g.morphAttributes = {};
    if (!g.attributes.normal) g.computeVertexNormals();
    if (postura === "tumbado") tumbar(g);
    g.computeBoundingBox(); g.boundingBox.getCenter(_v); g.translate(-_v.x, -_v.y, -_v.z);
    g.computeBoundingBox();
    const s = g.boundingBox.getSize(_v);
    out.push({ geo: g, mat: o.material, mayor: Math.max(s.x, s.y, s.z) });
  });
  if (!out.length) return out;
  /* una sola escala para todas (así conservan sus diferencias de tamaño): la de la variante mediana */
  const med = out.map(x => x.mayor).sort((a, b) => a - b)[Math.floor(out.length / 2)], k = tamano / med;
  for (const x of out) { x.geo.scale(k, k, k); x.geo.computeBoundingBox(); x.geo.computeBoundingSphere(); }
  return out;
}

/* texturas a la medida de la calidad: una copia más pequeña en canvas (menos memoria en la tarjeta gráfica).
   Si una calidad prescinde de la rugosidad (límite 0), el material pasa a una rugosidad fija («rug»). */
export function reducirTexturas(mat, limites, rug = 0.55, cache = new Map()) {
  const slots = { map: limites.map, normalMap: limites.normal, roughnessMap: limites.rough, metalnessMap: limites.rough, aoMap: limites.rough };
  for (const [slot, max] of Object.entries(slots)) {
    const t = mat[slot]; if (!t) continue;
    if (!max) { mat[slot] = null; if (slot === "roughnessMap") mat.roughness = rug; continue; }
    if (cache.has(t)) { mat[slot] = cache.get(t); continue; }
    const img = t.image, w = img && (img.width || img.videoWidth);
    if (!w || w <= max) { cache.set(t, t); continue; }
    const c = document.createElement("canvas"); c.width = c.height = max;
    c.getContext("2d").drawImage(img, 0, 0, max, max);
    const n = new THREE.CanvasTexture(c);
    for (const k of ["flipY", "colorSpace", "wrapS", "wrapT", "channel", "anisotropy"]) n[k] = t[k];
    n.needsUpdate = true;
    cache.set(t, n); mat[slot] = n;
    if (img.close) try { img.close(); } catch (e) {}
    t.dispose();
  }
  mat.needsUpdate = true;
  return mat;
}
