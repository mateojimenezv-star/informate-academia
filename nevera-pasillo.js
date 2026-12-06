/* Pasillo de fruta y verdura: el camino hasta la nevera.
   - Puestos de mercado escalonados a los dos lados, con cajas de madera llenas de fruta y verdura, lámparas colgantes
     y suelo de baldosa. Todo en instancias o en mallas fundidas: unas 40 llamadas de dibujo para el pasillo entero.
   - Fruta y verdura: los modelos escaneados de Poly Haven (CC0, en assets/nevera/models, ver manifest.json) se ven cerca
     de la cámara; más lejos, mientras cargan o si faltan, se ven formas ligeras hechas por código (piel pintada en canvas,
     en un atlas). Cada vez que la cámara se mueve, cada pieza se reparte entre «detalle» (las N más cercanas por delante),
     «ligera» (el resto visible) o nada (lo que queda detrás): así el coste no crece con el largo del pasillo.
   - Las cifras (medidas, piezas, presupuesto por calidad) están en «Ajustes». */
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { entrada, cargarGLTF, prepararVariantes, reducirTexturas, cargarTextura } from "./nevera-activos.js";

/* ======================= Ajustes ======================= */
export const PASILLO = {
  z0: 2.85,        /* z del primer puesto (el más cercano a la nevera), en metros */
  z1: 13.9,        /* z donde acaba el último */
  paso: 1.12,      /* media anchura del paso libre */
  pared: 2.4,      /* x de las paredes laterales */
  altoPared: 4.4,
  fondo: -0.675,   /* pared del fondo, la de la nevera */
  puesto: 1.66,    /* largo de un puesto (tres cajas) */
  hueco: 0.26,     /* separación entre puestos */
};
const CAJA = { L: 0.52, W: 0.34, H: 0.15 };
/* niveles del puesto, del pasillo hacia la pared: distancia del centro de la caja al borde del paso y altura de su base */
const NIVELES = [{ x: 0.2, y: 0.6 }, { x: 0.57, y: 0.8 }, { x: 0.94, y: 1.0 }];
const INCLINA = 0.16;                                   /* rad: las cajas miran un poco al pasillo */
const LAMPARAS = { x: 1.3, y: 2.56, z0: 3.7, cada: 1.84 };
/* por calidad: niveles de cajas, piezas con detalle a la vez, radio del detalle (m, para una pieza de 8,5 cm: las grandes
   lo tienen de más lejos y las pequeñas de más cerca), finura de las formas ligeras y tamaño máximo de las texturas de los
   escaneos (px; 0 = sin esa textura) */
const CALIDAD = {
  alta: { niveles: 3, detalle: 300, radio: 4, finura: 1, tex: { map: 1024, normal: 512, rough: 256 }, atlas: 256 },
  media: { niveles: 3, detalle: 160, radio: 3.3, finura: 0.8, tex: { map: 512, normal: 512, rough: 256 }, atlas: 256 },
  baja: { niveles: 2, detalle: 50, radio: 2.4, finura: 0.6, tex: { map: 512, normal: 256, rough: 0 }, atlas: 128 },
};
/* fruta y verdura (la clave es la del manifest). tamano = medida mayor (m); postura: «libre» (gira en cualquier sentido) o
   «tumbado» (eje largo en horizontal; «vuelta» = cuánto puede rodar sobre ese eje); peso = cuántas cajas lleva;
   piel = cómo se pinta la forma ligera: colores de arriba y abajo, manchas, vetas, puntos, rugosidad y relieve */
export const PRODUCTOS = {
  manzana: { tamano: 0.084, postura: "libre", peso: 1.3, piel: { base: ["#b4401d", "#8a2410"], mancha: ["#d8962f", 0.6, 3], veta: ["#741a0c", 0.3, 70, 0], punto: ["#f3cf86", 0.55, 140, 1.3], rug: 0.36, relieve: [0.08, 8] } },
  platano: { tamano: 0.19, postura: "tumbado", vuelta: 0.25, peso: 1, piel: { base: ["#d9bb4f", "#cfae3e"], mancha: ["#a3a443", 0.35, 2], veta: ["#9c7a2a", 0.18, 24, 0], punto: ["#5c3b17", 0.6, 60, 1.1], rug: 0.5, relieve: [0.05, 6] } },
  limon: { tamano: 0.085, postura: "tumbado", vuelta: 3.14, peso: 1.1, piel: { base: ["#dcb72b", "#c99d1d"], mancha: ["#e9cf55", 0.4, 4], punto: ["#a8800f", 0.35, 900, 0.8], rug: 0.46, relieve: [0.35, 30], poros: true } },
  cebolla: { tamano: 0.082, postura: "libre", peso: 0.9, piel: { base: ["#a8622c", "#8b4a1f"], mancha: ["#c98a45", 0.4, 3], veta: ["#5e2f12", 0.35, 60, 0], rug: 0.4, relieve: [0.08, 10] } },
  boniato: { tamano: 0.16, postura: "tumbado", vuelta: 3.14, peso: 0.8, piel: { base: ["#86574a", "#6c4337"], mancha: ["#a07062", 0.4, 4], veta: ["#4f2d25", 0.25, 40, 1], punto: ["#3f241d", 0.4, 90, 1.6], rug: 0.78, relieve: [0.25, 12] } },
  aguacate: { tamano: 0.105, postura: "tumbado", vuelta: 3.14, peso: 1, piel: { base: ["#34372a", "#25261d"], mancha: ["#4c5136", 0.45, 5], punto: ["#191a14", 0.5, 500, 1.6], rug: 0.62, relieve: [0.6, 22], poros: false } },
  kiwi: { tamano: 0.07, postura: "tumbado", vuelta: 3.14, peso: 0.9, piel: { base: ["#8d6741", "#79552f"], mancha: ["#a3804f", 0.4, 5], punto: ["#5f4224", 0.3, 700, 0.7], rug: 0.88, relieve: [0.2, 40] } },
  lima: { tamano: 0.06, postura: "libre", peso: 0.9, piel: { base: ["#7d8c31", "#5f7024"], mancha: ["#a4ad45", 0.35, 4], punto: ["#4d5c1c", 0.3, 800, 0.7], rug: 0.4, relieve: [0.3, 30], poros: true } },
  granada: { tamano: 0.095, postura: "libre", peso: 1, piel: { base: ["#a23527", "#7e2219"], mancha: ["#c9824a", 0.45, 3], veta: ["#5f160f", 0.2, 30, 0], punto: ["#d9a070", 0.25, 80, 1], rug: 0.4, relieve: [0.08, 6] } },
  pera: { tamano: 0.088, postura: "libre", peso: 0.9, piel: { base: ["#b4a14d", "#9c8a3a"], mancha: ["#c8b763", 0.4, 4], punto: ["#e8dca2", 0.55, 260, 1.1], rug: 0.5, relieve: [0.1, 10] } },
  lichi: { tamano: 0.04, postura: "libre", peso: 0.5, piel: { base: ["#b4504a", "#94403b"], mancha: ["#cf7a62", 0.45, 4], punto: ["#6d2a26", 0.5, 420, 1.8], rug: 0.6, relieve: [0.7, 18] } },
  jengibre: { tamano: 0.13, postura: "tumbado", vuelta: 0.3, peso: 0.5, piel: { base: ["#b3a590", "#988a74"], mancha: ["#cbbda4", 0.4, 4], veta: ["#7b6d59", 0.4, 26, 1], rug: 0.72, relieve: [0.2, 14] } },
};
const TIPOS = Object.keys(PRODUCTOS);

/* ======================= utilidades ======================= */
const TAU = Math.PI * 2;
function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function hash3(x, y, z) { let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(z | 0, 1274126177); h = Math.imul(h ^ (h >>> 13), 1103515245); return ((h ^ (h >>> 16)) >>> 0) / 4294967295; }
const sm = t => t * t * (3 - 2 * t), lerp = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => Math.min(b, Math.max(a, v));
/* ruido de valor periódico (px y py celdas): las texturas se repiten sin costura */
function pnoise(x, y, px, py, seed) {
  const xi = Math.floor(x), yi = Math.floor(y), u = sm(x - xi), v = sm(y - yi);
  const h = (i, j) => hash3(((i % px) + px) % px, py ? ((j % py) + py) % py : j, seed);
  return lerp(lerp(h(xi, yi), h(xi + 1, yi), u), lerp(h(xi, yi + 1), h(xi + 1, yi + 1), u), v);
}
function pfbm(x, y, px, py, seed, oct = 3) { let a = 0.5, s = 0, f = 1, n = 0; for (let o = 0; o < oct; o++) { s += a * pnoise(x * f, y * f, px * f, py ? py * f : 0, seed + o * 31); n += a; f *= 2; a *= 0.5; } return s / n; }
function vnoise3(x, y, z) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z), xf = sm(x - xi), yf = sm(y - yi), zf = sm(z - zi), c = (i, j, k) => hash3(xi + i, yi + j, zi + k);
  return lerp(lerp(lerp(c(0, 0, 0), c(1, 0, 0), xf), lerp(c(0, 1, 0), c(1, 1, 0), xf), yf), lerp(lerp(c(0, 0, 1), c(1, 0, 1), xf), lerp(c(0, 1, 1), c(1, 1, 1), xf), yf), zf);
}
function cv(w, h) { const c = document.createElement("canvas"); c.width = w; c.height = h; return [c, c.getContext("2d")]; }
const idle = () => new Promise(r => (window.requestIdleCallback ? requestIdleCallback(() => r(), { timeout: 400 }) : setTimeout(r, 30)));
const hex = s => new THREE.Color(s);

/* ======================= texturas pintadas ======================= */
/* campo de ruido periódico pequeño (n×n) pintado con un color y una opacidad según el valor */
function campo(n, px, py, seed, fn) {
  const [c, x] = cv(n, n), img = x.createImageData(n, n);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const v = pfbm(i / n * px, j / n * (py || px), px, py, seed), o = (j * n + i) * 4, [r, g, b, a] = fn(v, i, j);
    img.data[o] = r; img.data[o + 1] = g; img.data[o + 2] = b; img.data[o + 3] = a;
  }
  x.putImageData(img, 0, 0); return c;
}
/* piel de una forma ligera: color (canvas c) y datos (canvas d: rojo = relieve, verde = rugosidad). Sin costura en horizontal */
function pintarPiel(S, P, seed) {
  const [c, x] = cv(S, S), [d, y] = cv(S, S), r = rng(seed), k = S / 256;
  let g = x.createLinearGradient(0, 0, 0, S); g.addColorStop(0, P.base[0]); g.addColorStop(1, P.base[1]); x.fillStyle = g; x.fillRect(0, 0, S, S);
  x.imageSmoothingEnabled = true;
  if (P.mancha) {
    const [col, op, f] = P.mancha, cc = hex(col), R = cc.r * 255 | 0, G = cc.g * 255 | 0, B = cc.b * 255 | 0;
    x.drawImage(campo(48, f, f, seed + 1, v => [R, G, B, clamp((v - 0.45) * 3.2, 0, 1) * op * 255]), 0, 0, S, S);
  }
  const wrap = (fn, X) => { fn(X); fn(X - S); fn(X + S); };
  if (P.veta) {
    const [col, a, n, dir] = P.veta;
    x.strokeStyle = col; x.lineCap = "round";
    for (let i = 0; i < n; i++) {
      x.globalAlpha = a * (0.4 + r() * 0.6); x.lineWidth = (0.8 + r() * 2.4) * k;
      if (dir === 0) { const X = r() * S, y0 = r() * S * 0.4, len = S * (0.3 + r() * 0.6), b = (r() - 0.5) * 14 * k; wrap(Z => { x.beginPath(); x.moveTo(Z, y0); x.quadraticCurveTo(Z + b, y0 + len / 2, Z + b * 0.4, y0 + len); x.stroke(); }, X); }
      else { const Y = r() * S, X = r() * S, len = S * (0.2 + r() * 0.5); wrap(Z => { x.beginPath(); x.moveTo(Z, Y); x.quadraticCurveTo(Z + len / 2, Y + (r() - 0.5) * 8 * k, Z + len, Y + (r() - 0.5) * 6 * k); x.stroke(); }, X); }
    }
    x.globalAlpha = 1;
  }
  const puntos = [];
  if (P.punto) {
    const [col, a, n, sz] = P.punto; x.fillStyle = col;
    for (let i = 0; i < n; i++) {
      const X = r() * S, Y = r() * S, R0 = (0.5 + r() * 0.9) * sz * k; puntos.push([X, Y, R0]);
      x.globalAlpha = a * (0.4 + r() * 0.6); wrap(Z => { x.beginPath(); x.arc(Z, Y, R0, 0, TAU); x.fill(); }, X);
    }
    x.globalAlpha = 1;
  }
  /* datos: relieve suave + fino, y la rugosidad con algo de variación */
  const [amp, f] = P.relieve || [0.1, 8], rough = Math.round(P.rug * 255);
  y.drawImage(campo(64, Math.max(2, Math.round(f / 3)), Math.max(2, Math.round(f / 3)), seed + 5, v => [128 + (v - 0.5) * 120 * amp, rough + (v - 0.5) * 30, 0, 255]), 0, 0, S, S);
  y.globalCompositeOperation = "lighter";
  y.globalAlpha = 0.5; y.drawImage(campo(128, f, f, seed + 9, v => [(v - 0.5) * 160 * amp + 20, 0, 0, 255]), 0, 0, S, S);
  y.globalCompositeOperation = "source-over"; y.globalAlpha = 1;
  if (puntos.length) {
    y.fillStyle = P.poros ? "rgb(60,0,0)" : "rgb(200,0,0)";
    for (const [X, Y, R0] of puntos) { y.globalAlpha = 0.35; wrap(Z => { y.beginPath(); y.arc(Z, Y, R0 * 0.9, 0, TAU); y.fill(); }, X); }
    y.globalAlpha = 1;
  }
  return [c, d];
}
/* atlas 4×4: cada piel en su celda con un margen que repite su borde (evita que se mezclen al alejarse) */
function atlasPieles(S) {
  const N = 4, A = S * N, g = Math.round(S / 16), s = S - 2 * g;
  const [ac, ax] = cv(A, A), [dc, dx] = cv(A, A), tiles = {};
  dx.fillStyle = "rgb(128,140,0)"; dx.fillRect(0, 0, A, A);
  TIPOS.forEach((id, i) => {
    const cx = (i % N) * S, cy = Math.floor(i / N) * S, [c, d] = pintarPiel(S, PRODUCTOS[id].piel, 100 + i * 13);
    for (const [ctx, src] of [[ax, c], [dx, d]]) {
      ctx.drawImage(src, 0, 0, S, S, cx + g, cy + g, s, s);
      ctx.drawImage(src, S - g * S / s, 0, g * S / s, S, cx, cy + g, g, s);          /* costura izquierda */
      ctx.drawImage(src, 0, 0, g * S / s, S, cx + g + s, cy + g, g, s);              /* costura derecha */
      ctx.drawImage(ctx.canvas, cx, cy + g, S, 1, cx, cy, S, g);                     /* bordes de arriba y abajo */
      ctx.drawImage(ctx.canvas, cx, cy + g + s - 1, S, 1, cx, cy + g + s, S, g);
    }
    tiles[id] = [(cx + g) / A, 1 - (cy + g + s) / A, s / A, s / A];                    /* u0, v0, du, dv (v hacia arriba) */
  });
  return { color: ac, datos: dc, tiles };
}
/* madera clara de las cajas (se oscurece con el color del material para los puestos) */
function maderaTex() {
  const W = 512, H = 256, [c, x] = cv(W, H), r = rng(77);
  x.fillStyle = "#e6cfa5"; x.fillRect(0, 0, W, H);
  x.drawImage(campo(64, 2, 6, 3, v => [196, 160, 112, clamp((v - 0.4) * 2.2, 0, 1) * 120]), 0, 0, W, H);
  for (let i = 0; i < 90; i++) {
    const y0 = r() * H, a = 0.06 + r() * 0.16; x.strokeStyle = `rgba(${120 + r() * 40 | 0},${84 + r() * 30 | 0},${48 + r() * 20 | 0},${a})`; x.lineWidth = 0.6 + r() * 1.8;
    x.beginPath(); x.moveTo(0, y0); for (let X = 0; X <= W; X += 32) x.lineTo(X, y0 + Math.sin(X * 0.012 + i) * 3 + (r() - 0.5) * 1.2); x.stroke();
  }
  for (let i = 0; i < 5; i++) { const X = r() * W, Y = r() * H, R0 = 3 + r() * 5; x.fillStyle = "rgba(110,72,38,0.5)"; x.beginPath(); x.ellipse(X, Y, R0 * 1.8, R0, 0, 0, TAU); x.fill(); }
  return c;
}
/* baldosa de piedra clara (4×4 piezas de 60 cm por textura): casi blanca; el color del suelo lo pone el tema */
function baldosaTex(S) {
  const [c, x] = cv(S, S), [d, y] = cv(S, S), n = 4, t = S / n, r = rng(91);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const v = 236 + (r() - 0.5) * 16 | 0; x.fillStyle = `rgb(${v},${v - 2},${v - 5})`; x.fillRect(i * t, j * t, t, t);
  }
  x.globalAlpha = 0.55; x.drawImage(campo(96, 6, 6, 41, v => [255, 252, 246, clamp((v - 0.5) * 2.4, 0, 1) * 160]), 0, 0, S, S);
  x.drawImage(campo(96, 6, 6, 43, v => [196, 188, 176, clamp((0.5 - v) * 2.4, 0, 1) * 120]), 0, 0, S, S); x.globalAlpha = 1;
  for (let i = 0; i < 1600; i++) { const g = r() < 0.5 ? 205 : 250; x.fillStyle = `rgba(${g},${g - 4},${g - 10},${0.35 + r() * 0.4})`; x.fillRect(r() * S, r() * S, 1 + r() * 2.2, 1 + r() * 2.2); }
  y.fillStyle = "rgb(0,128,0)"; y.fillRect(0, 0, S, S);
  y.globalAlpha = 0.6; y.drawImage(campo(64, 4, 4, 47, v => [0, 110 + v * 60, 0, 255]), 0, 0, S, S); y.globalAlpha = 1;
  /* juntas: más oscuras y más mates */
  const j = Math.max(2, Math.round(S / 340));
  x.fillStyle = "rgb(178,170,158)"; y.fillStyle = "rgb(0,225,0)";
  for (let k = 0; k <= n; k++) { const p = Math.round(k * t) - j / 2; for (const ctx of [x, y]) { ctx.fillRect(p, 0, j, S); ctx.fillRect(0, p, S, j); } }
  return [c, d];
}
function manchaRedonda(alpha, color = "0,0,0") {
  const S = 128, [c, x] = cv(S, S), g = x.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2);
  g.addColorStop(0, `rgba(${color},${alpha})`); g.addColorStop(0.5, `rgba(${color},${alpha * 0.45})`); g.addColorStop(1, `rgba(${color},0)`);
  x.fillStyle = g; x.fillRect(0, 0, S, S); return c;
}
function degradado(alpha) {
  const [c, x] = cv(4, 128), g = x.createLinearGradient(0, 0, 0, 128);
  g.addColorStop(0, `rgba(0,0,0,${alpha})`); g.addColorStop(1, "rgba(0,0,0,0)"); x.fillStyle = g; x.fillRect(0, 0, 4, 128); return c;
}

/* ======================= formas ligeras ======================= */
/* todas con uv (0–1), color de vértice (blanco = sin cambio) y centradas; las tumbadas con el eje largo en x */
function conColor(g, fn) {
  const p = g.attributes.position, col = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) { const [r, gg, b] = fn ? fn(p.getX(i), p.getY(i), p.getZ(i), i) : [1, 1, 1]; col[i * 3] = r; col[i * 3 + 1] = gg; col[i * 3 + 2] = b; }
  g.setAttribute("color", new THREE.BufferAttribute(col, 3)); return g;
}
function latheY(perfil, seg, n) {
  const c = new THREE.SplineCurve(perfil.map(([x, y]) => new THREE.Vector2(x, y)));
  return new THREE.LatheGeometry(c.getPoints(n).map(p => new THREE.Vector2(Math.max(0.0002, p.x), p.y)), seg);
}
function rabito(y, len, rad) { const g = new THREE.CylinderGeometry(rad * 0.7, rad, len, 5, 1, true).translate(0, y + len / 2, 0); g.rotateZ(0.22); return conColor(g, () => [0.3, 0.22, 0.13]); }
function deformar(g, fn) { const p = g.attributes.position, v = new THREE.Vector3(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); fn(v); p.setXYZ(i, v.x, v.y, v.z); } g.computeVertexNormals(); return g; }
function platanoGeo(q) {
  const N = Math.round(22 * q) + 6, M = Math.round(8 * q) + 4, pos = [], uv = [], col = [], idx = [];
  const P = t => new THREE.Vector3(t - 0.5, 0, -0.16 * (1 - (2 * t - 1) ** 2));
  const T = t => new THREE.Vector3(1, 0, 0.64 * (2 * t - 1)).normalize(), up = new THREE.Vector3(0, 1, 0);
  for (let i = 0; i <= N; i++) {
    const t = i / N, c = P(t), tg = T(t), side = new THREE.Vector3().crossVectors(up, tg).normalize();
    const rad = 0.075 * Math.max(0.18, Math.pow(Math.sin(Math.PI * clamp(t * 1.04 - 0.02, 0, 1)), 0.42)) * (t < 0.12 ? 0.55 + t * 3.7 : 1);
    for (let j = 0; j <= M; j++) {
      const a = j / M * TAU, k = rad * (1 + 0.07 * Math.cos(5 * a));
      const p = c.clone().addScaledVector(up, Math.sin(a) * k * 0.92).addScaledVector(side, Math.cos(a) * k);
      pos.push(p.x, p.y, p.z); uv.push(j / M, t);
      const tip = t < 0.05 || t > 0.97, stem = t < 0.16;
      col.push(...(tip ? [0.32, 0.24, 0.12] : stem ? [0.86, 0.94, 0.7] : [1, 1, 1]));
    }
  }
  for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const a = i * (M + 1) + j, b = a + M + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry(); g.setIndex(idx);
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  g.computeVertexNormals(); return g;
}
function formaLigera(id, q) {
  const s = n => Math.max(6, Math.round(n * q)), r = rng(id.length * 97 + 3);
  const esfera = (sx, sy, sz, a = 18, b = 12) => new THREE.SphereGeometry(0.5, s(a), s(b)).scale(sx, sy, sz);
  let g;
  switch (id) {
    case "manzana": g = mergeGeometries([conColor(latheY([[0, 0.008], [0.012, 0.002], [0.028, 0.006], [0.036, 0.022], [0.0372, 0.04], [0.032, 0.058], [0.02, 0.067], [0.009, 0.063], [0, 0.059]], s(18), s(14))), rabito(0.061, 0.012, 0.0022)]); break;
    case "pera": g = mergeGeometries([conColor(latheY([[0, 0.006], [0.014, 0.001], [0.03, 0.006], [0.038, 0.02], [0.04, 0.035], [0.037, 0.05], [0.028, 0.062], [0.012, 0.068], [0, 0.066]], s(18), s(14))), rabito(0.064, 0.014, 0.002)]); break;
    case "cebolla": g = conColor(latheY([[0, 0], [0.007, 0.001], [0.022, 0.008], [0.034, 0.022], [0.038, 0.036], [0.034, 0.05], [0.022, 0.064], [0.01, 0.076], [0.004, 0.086], [0, 0.088]], s(16), s(14)), (x, y) => (y > 0.075 || y < 0.004 ? [0.6, 0.45, 0.3] : [1, 1, 1])); break;
    case "granada": g = mergeGeometries([conColor(latheY([[0, 0.002], [0.022, 0.004], [0.04, 0.018], [0.047, 0.042], [0.043, 0.066], [0.03, 0.08], [0.014, 0.086], [0, 0.087]], s(18), s(12))),
      conColor(latheY([[0.008, 0.084], [0.01, 0.093], [0.014, 0.102], [0.011, 0.104], [0.006, 0.097], [0.0002, 0.095]], 6, 6), () => [0.55, 0.35, 0.25])]); break;
    case "limon": g = conColor(latheY([[0, -0.043], [0.004, -0.041], [0.009, -0.036], [0.02, -0.028], [0.029, -0.014], [0.031, 0], [0.029, 0.014], [0.02, 0.028], [0.009, 0.036], [0.004, 0.041], [0, 0.043]], s(16), s(14))).rotateZ(-Math.PI / 2); break;
    case "aguacate": g = conColor(latheY([[0, -0.052], [0.018, -0.05], [0.03, -0.04], [0.034, -0.022], [0.031, -0.002], [0.025, 0.018], [0.019, 0.036], [0.014, 0.048], [0.006, 0.054], [0, 0.055]], s(16), s(14))).rotateZ(-Math.PI / 2).scale(1, 0.94, 1); break;
    case "kiwi": g = conColor(esfera(1, 0.72, 0.78)); break;
    case "lima": g = conColor(esfera(1, 0.93, 0.93)); break;
    case "lichi": g = conColor(esfera(1, 1.06, 1, 14, 10)); break;
    case "boniato": g = conColor(deformar(esfera(1, 1, 1, 20, 12), v => {
      const t = v.x * 2, n = vnoise3(v.x * 9 + 3, v.y * 9, v.z * 9), taper = Math.pow(Math.max(0, 1 - t * t), 0.55);
      v.set(v.x * (1 + 0.04 * (n - 0.5)), (v.y * 0.4 * taper + 0.05 * (1 - t * t)) * (1 + 0.18 * (n - 0.5)), v.z * 0.44 * taper * (1 + 0.18 * (n - 0.5)));
    })); break;
    case "jengibre": {
      const parte = (sx, sy, sz, x, y, z, ry) => conColor(deformar(esfera(sx, sy, sz, 12, 8), v => { const n = vnoise3(v.x * 30 + x * 10, v.y * 30, v.z * 30); v.multiplyScalar(1 + (n - 0.5) * 0.2); })).rotateY(ry).translate(x, y, z);
      g = mergeGeometries([parte(0.7, 0.24, 0.3, 0, 0, 0, 0), parte(0.34, 0.2, 0.22, 0.12, 0.02, 0.17, -0.9), parte(0.3, 0.18, 0.2, -0.2, 0.01, -0.14, 0.7), parte(0.24, 0.16, 0.18, 0.33, 0, -0.07, 0.4)]);
      break;
    }
    case "platano": g = platanoGeo(q); break;
    default: g = conColor(esfera(1, 1, 1));
  }
  g.computeBoundingBox();
  const c = g.boundingBox.getCenter(new THREE.Vector3()); g.translate(-c.x, -c.y, -c.z);
  g.computeBoundingBox(); const z = g.boundingBox.getSize(new THREE.Vector3()), k = PRODUCTOS[id].tamano / Math.max(z.x, z.y, z.z);
  g.scale(k, k, k); g.computeBoundingBox(); g.computeBoundingSphere();
  /* un toque de sombra en la cara de abajo de las tumbadas (donde se apoyan) */
  if (PRODUCTOS[id].postura === "tumbado") {
    const p = g.attributes.position, col = g.attributes.color, hy = g.boundingBox.max.y;
    for (let i = 0; i < p.count; i++) { const f = 0.78 + 0.22 * sm(clamp((p.getY(i) / hy + 1) / 2, 0, 1)); col.setXYZ(i, col.getX(i) * f, col.getY(i) * f, col.getZ(i) * f); }
  }
  return g;
}
/* lleva las uv de una forma a su celda del atlas */
function aCelda(g, [u0, v0, du, dv]) { const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, u0 + clamp(uv.getX(i), 0, 1) * du, v0 + clamp(uv.getY(i), 0, 1) * dv); return g; }

/* ======================= geometría de madera ======================= */
function cajas(list) {   /* [ancho, alto, fondo, x, y, z] con uv a escala real (1 m = 1 repetición) */
  const gs = list.map(([w, h, d, x, y, z]) => {
    const g = new THREE.BoxGeometry(w, h, d), uv = g.attributes.uv, n = g.attributes.normal;
    for (let i = 0; i < uv.count; i++) {
      const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i));
      const su = ax > 0.5 ? d : w, sv = ay > 0.5 ? d : h;
      uv.setXY(i, uv.getX(i) * su * 1.6 + x * 0.7, uv.getY(i) * sv * 1.6 + y * 0.9 + z * 0.3);
    }
    return g.translate(x, y, z);
  });
  const g = mergeGeometries(gs); gs.forEach(q => q.dispose()); return g;
}
/* caja de fruta: base y laterales de listones con huecos, testeros macizos (origen en el centro de la base) */
function cajaGeo() {
  const { L, W, H } = CAJA, t = 0.009, e = 0.014, list = [];
  for (const x of [-W / 2 + 0.05, 0, W / 2 - 0.05]) list.push([0.085, t, L - 2 * e, x, t / 2, 0]);
  for (const s of [-1, 1]) for (const [y0, h] of [[0.012, 0.055], [0.084, 0.058]]) list.push([t, h, L - 0.004, s * (W / 2 - t / 2), y0 + h / 2, 0]);
  for (const s of [-1, 1]) list.push([W, H, e, 0, H / 2, s * (L / 2 - e / 2)]);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) list.push([0.018, H, 0.018, sx * (W / 2 - 0.012), H / 2, sz * (L / 2 - e - 0.009)]);
  return cajas(list);
}
/* el lecho oscuro dentro de cada caja: «más fruta en sombra» entre las piezas */
function lechoGeo() {
  const g = new THREE.PlaneGeometry(CAJA.W - 0.03, CAJA.L - 0.04, 8, 12).rotateX(-Math.PI / 2), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i) / (CAJA.W / 2), z = p.getZ(i) / (CAJA.L / 2); p.setY(i, 0.03 * (1 - x * x) * (1 - z * z) + 0.008 * vnoise3(x * 6, 0, z * 6)); }
  g.computeVertexNormals(); return g;
}
/* perfil escalonado del puesto (x desde el borde del paso hacia la pared, y hacia arriba), siguiendo la inclinación de las cajas */
function perfilPuesto(niveles) {
  const c = Math.cos(INCLINA) * CAJA.W / 2, s = Math.sin(INCLINA) * CAJA.W / 2, pts = [[0, 0]];
  const N = NIVELES.slice(0, niveles), last = N[N.length - 1];
  pts.push([last.x + c + 0.03, 0], [last.x + c + 0.03, last.y + s - 0.004]);
  for (let k = N.length - 1; k >= 0; k--) {
    const n = N[k], yb = n.y + s - 0.004, yf = n.y - s - 0.004;
    if (k < N.length - 1) pts.push([n.x + c + 0.017, yb]);
    pts.push([n.x - c - 0.002, yf]);
    if (k > 0) pts.push([n.x - c - 0.002, N[k - 1].y + s - 0.004]);
  }
  pts.push([0, N[0].y - s - 0.004]);
  const sh = new THREE.Shape(); pts.forEach(([x, y], i) => (i ? sh.lineTo(x, y) : sh.moveTo(x, y))); sh.closePath();
  return sh;
}

/* ======================= el pasillo ======================= */
export async function crearPasillo({ renderer, escena, calidad = "media", matPared, aniso = 4, avisar = () => {}, registrar = () => {} }) {
  const Q = CALIDAD[calidad] || CALIDAD.media;
  const grupo = new THREE.Group(); grupo.name = "pasillo"; escena.add(grupo);
  const tirar = [];               /* lo que hay que liberar al salir */
  let liberado = false;
  const nextFrame = () => new Promise(r => { let done = false; const go = () => { if (!done) { done = true; r(); } }; requestAnimationFrame(go); setTimeout(go, 120); });
  const tex = (c, { color = true, rep, wrap = true } = {}) => {
    const t = new THREE.CanvasTexture(c); if (color) t.colorSpace = THREE.SRGBColorSpace;
    if (wrap) t.wrapS = t.wrapT = THREE.RepeatWrapping; if (rep) t.repeat.set(rep[0], rep[1]); t.anisotropy = aniso; tirar.push(t); return t;
  };
  const mat = o => { const m = new THREE.MeshStandardMaterial(o); m.userData.env = m.envMapIntensity; registrar(m); tirar.push(m); return m; };
  const malla = (g, m, { sombra = false } = {}) => { const o = new THREE.Mesh(g, m); o.castShadow = false; o.receiveShadow = sombra; o.matrixAutoUpdate = false; o.updateMatrix(); grupo.add(o); tirar.push(g); return o; };

  /* ---------- texturas ---------- */
  const atlas = atlasPieles(Q.atlas);
  const T = {
    pieles: tex(atlas.color, { wrap: false }), datos: tex(atlas.datos, { color: false, wrap: false }),
    madera: tex(maderaTex()),
    halo: tex(manchaRedonda(0.55, "255,214,160"), { wrap: false }), sombra: tex(manchaRedonda(0.5), { wrap: false }), borde: tex(degradado(0.38), { wrap: false }),
  };
  const [bc, bd] = baldosaTex(calidad === "baja" ? 512 : 1024);
  T.baldosa = tex(bc, { rep: [1, 1] }); T.baldosaDatos = tex(bd, { color: false, rep: [1, 1] });
  await nextFrame();

  /* ---------- materiales ---------- */
  const M = {
    suelo: mat({ color: 0xd3cbbe, map: T.baldosa, roughnessMap: T.baldosaDatos, roughness: 1, envMapIntensity: 0.6 }),
    caja: mat({ map: T.madera, roughness: 0.84, envMapIntensity: 0.45 }),
    puesto: mat({ color: 0x5e4231, map: T.madera, roughness: 0.62, envMapIntensity: 0.55 }),
    lecho: mat({ color: 0xffffff, roughness: 0.92, envMapIntensity: 0.25 }),
    ligera: mat({ map: T.pieles, roughnessMap: T.datos, bumpMap: T.datos, bumpScale: 1.2, roughness: 1, vertexColors: true, envMapIntensity: 0.8 }),
    pantalla: mat({ color: 0x2b2f33, metalness: 0.6, roughness: 0.42, side: THREE.DoubleSide, envMapIntensity: 0.8 }),
    cable: mat({ color: 0x16181a, roughness: 0.6 }),
    luz: mat({ color: 0xf6efe4, emissive: 0xffd7a3, emissiveIntensity: 0.4, roughness: 0.5 }),
  };
  const decal = (map, opacity, aditivo = false) => { const m = new THREE.MeshBasicMaterial({ map, color: aditivo ? 0xffffff : 0x000000, transparent: true, opacity, depthWrite: false, blending: aditivo ? THREE.AdditiveBlending : THREE.NormalBlending, toneMapped: !aditivo, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }); tirar.push(m); return m; };
  const D = { halo: decal(T.halo, 0, true), sombra: decal(T.borde, 0.75) };

  /* ---------- sala: suelo (la parte de la nevera recibe su sombra), paredes laterales ---------- */
  const { pared: X, fondo: Z0, altoPared: HP } = PASILLO, Zf = PASILLO.z1 + 4, corte = 1.4;
  const suelo = (z0, z1, sombra) => {
    const g = new THREE.PlaneGeometry(2 * X, z1 - z0).rotateX(-Math.PI / 2).translate(0, 0, (z0 + z1) / 2), uv = g.attributes.uv, p = g.attributes.position;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, p.getX(i) / 2.4, -p.getZ(i) / 2.4);   /* una repetición = 2,4 m (4 baldosas) */
    return malla(g, M.suelo, { sombra });
  };
  const sueloNevera = suelo(Z0, corte, true), sueloPasillo = suelo(corte, Zf, false);
  for (const s of [-1, 1]) {
    const g = new THREE.PlaneGeometry(Zf - Z0, HP).rotateY(-s * Math.PI / 2).translate(s * X, HP / 2, (Z0 + Zf) / 2), uv = g.attributes.uv, p = g.attributes.position;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, p.getZ(i) / 3, p.getY(i) / 2.33);     /* la misma escala que la pared del fondo */
    malla(g, matPared);
    malla(new THREE.BoxGeometry(0.012, 0.07, Zf - Z0).translate(s * (X - 0.006), 0.035, (Z0 + Zf) / 2), matPared);
  }

  /* ---------- puestos y cajas ---------- */
  const r = rng(2024), cajasM = [], tiposCaja = [], puestos = [], sombrasSuelo = [];
  const pesoTotal = TIPOS.reduce((a, id) => a + PRODUCTOS[id].peso, 0);
  const elegir = evita => { for (let k = 0; k < 20; k++) { let x = r() * pesoTotal; for (const id of TIPOS) { x -= PRODUCTOS[id].peso; if (x <= 0) { if (!evita.includes(id)) return id; break; } } } return TIPOS.find(id => !evita.includes(id)); };
  const perfil = perfilPuesto(Q.niveles), m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), e3 = new THREE.Euler(), v3 = new THREE.Vector3(), s3 = new THREE.Vector3();
  for (const s of [-1, 1]) {
    let previo = [];
    for (let z = PASILLO.z0; z + PASILLO.puesto <= PASILLO.z1 + 0.01; z += PASILLO.puesto + PASILLO.hueco) {
      /* bloque escalonado del puesto, de madera oscura */
      const g = new THREE.ExtrudeGeometry(perfil, { depth: PASILLO.puesto, bevelEnabled: false, curveSegments: 1 });
      g.translate(0, 0, -PASILLO.puesto / 2);
      if (s < 0) g.rotateY(Math.PI);
      g.translate(s * PASILLO.paso, 0, z + PASILLO.puesto / 2);
      const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 1.6, uv.getY(i) * 1.6);
      puestos.push(g);
      /* sombra en el suelo al pie del puesto */
      sombrasSuelo.push(new THREE.PlaneGeometry(PASILLO.puesto + 0.1, 0.34).rotateX(-Math.PI / 2).rotateY(s > 0 ? -Math.PI / 2 : Math.PI / 2).translate(s * (PASILLO.paso - 0.17), 0.0015, z + PASILLO.puesto / 2));
      const fila = [];
      for (let k = 0; k < Q.niveles; k++) {
        const n = NIVELES[k];
        for (let c = 0; c < 3; c++) {
          const cz = z + 0.025 + CAJA.L / 2 + c * (CAJA.L + 0.02), cx = s * (PASILLO.paso + n.x);
          const id = elegir([fila[fila.length - 1], previo[fila.length]].filter(Boolean));
          fila.push(id);
          e3.set(0, (r() - 0.5) * 0.04, s * INCLINA); q4.setFromEuler(e3);
          cajasM.push(new THREE.Matrix4().compose(v3.set(cx, n.y, cz), q4, s3.set(1, 1, 1)));
          tiposCaja.push(id);
        }
        previo = fila.slice(-3);
      }
    }
  }
  {
    const g = mergeGeometries(puestos); puestos.forEach(q => q.dispose());
    malla(g, M.puesto);
    const sg = mergeGeometries(sombrasSuelo); sombrasSuelo.forEach(q => q.dispose());
    const so = malla(sg, D.sombra); so.renderOrder = 1;
  }
  await nextFrame();

  /* instancias de cajas y lechos (un color por caja: madera más o menos clara; el lecho, la fruta en sombra) */
  const nC = cajasM.length;
  const cajasIM = new THREE.InstancedMesh(cajaGeo(), M.caja, nC), lechosIM = new THREE.InstancedMesh(lechoGeo(), M.lecho, nC);
  tirar.push(cajasIM.geometry, lechosIM.geometry);
  const tonoCaja = new Float32Array(nC);
  /* medidas de cada forma ligera ya escalada: media altura apoyada y radio de lo que ocupa */
  const GEO = {}, MEDIDA = {};
  for (const id of TIPOS) {
    const g = aCelda(formaLigera(id, Q.finura), atlas.tiles[id]); GEO[id] = g; tirar.push(g);
    const z = g.boundingBox.getSize(new THREE.Vector3()), P = PRODUCTOS[id];
    /* hy = media altura apoyada; a × b = separación mínima entre centros a lo largo y a lo ancho de la caja
       (las tumbadas se colocan casi paralelas, a lo largo de la caja, como en un puesto) */
    MEDIDA[id] = P.postura === "tumbado" ? { hy: z.y / 2, a: z.x * 0.92, b: z.z * 1.04 } : { hy: (z.x + z.y + z.z) / 6, a: Math.max(z.x, z.z) * 0.88, b: Math.max(z.x, z.z) * 0.88 };
  }
  /* ---------- fruta y verdura: posiciones dentro de cada caja ---------- */
  const D2 = {};   /* por tipo: matrices, posiciones, tono, variante */
  for (const id of TIPOS) D2[id] = { M: [], P: [], C: [], V: [] };
  const local = new THREE.Matrix4(), mundo = new THREE.Matrix4();
  for (let ci = 0; ci < nC; ci++) {
    const id = tiposCaja[ci], P = PRODUCTOS[id], { hy, a, b } = MEDIDA[id], hu = Math.max(0.02, CAJA.L / 2 - a * 0.46), hv = Math.max(0.02, CAJA.W / 2 - b * 0.46);
    tonoCaja[ci] = 0.84 + r() * 0.2;
    const pts = [], libre = (u, v, piso) => pts.every(p => p[2] !== piso || ((p[0] - u) / a) ** 2 + ((p[1] - v) / b) ** 2 > 1);
    for (let t = 0; t < 500 && pts.length < 44; t++) { const u = (r() * 2 - 1) * hu, v = (r() * 2 - 1) * hv; if (libre(u, v, 0)) pts.push([u, v, 0]); }
    /* un segundo piso en el centro: el montón */
    const base = pts.length;
    for (let t = 0; t < 200 && pts.length < base + Math.ceil(base * 0.3); t++) { const u = (r() * 2 - 1) * hu * 0.55, v = (r() * 2 - 1) * hv * 0.5; if (libre(u, v, 1)) pts.push([u, v, 1]); }
    const lechoY = CAJA.H - hy * 1.15;
    m4.compose(v3.set(0, lechoY, 0), q4.identity(), s3.set(1, 1, 1));
    lechosIM.setMatrixAt(ci, mundo.multiplyMatrices(cajasM[ci], m4));
    cajasIM.setMatrixAt(ci, cajasM[ci]);
    for (const [u, v, piso] of pts) {
      const dome = (1 - (u / (CAJA.L / 2)) ** 2) * (1 - (v / (CAJA.W / 2)) ** 2);
      const y = CAJA.H - hy * 0.28 + dome * hy * 0.7 + piso * hy * 1.15 + (r() - 0.5) * hy * 0.12, k = 0.9 + r() * 0.2;
      if (P.postura === "libre") { q4.set(r() - 0.5, r() - 0.5, r() - 0.5, r() - 0.5).normalize(); }
      else { e3.set((r() - 0.5) * 2 * (P.vuelta || 0.2), Math.PI / 2 + (r() - 0.5) * 0.6 + (r() < 0.5 ? Math.PI : 0), (r() - 0.5) * 0.25, "YXZ"); q4.setFromEuler(e3); }
      local.compose(v3.set(v, y, u), q4, s3.set(k, k, k));
      mundo.multiplyMatrices(cajasM[ci], local);
      const d = D2[id]; d.M.push(...mundo.elements);
      d.P.push(mundo.elements[12], mundo.elements[13], mundo.elements[14]);
      const b = 0.86 + r() * 0.2; d.C.push(b * (1 + (r() - 0.5) * 0.08), b * (1 + (r() - 0.5) * 0.08), b * (1 + (r() - 0.5) * 0.06));
      d.V.push(r());
    }
  }
  /* tipos: arrays fijos, malla ligera (todas las piezas) y huecos para las de detalle */
  const TP = {};
  let total = 0;
  for (const id of TIPOS) {
    const d = D2[id], n = d.P.length / 3; total += n;
    const im = new THREE.InstancedMesh(GEO[id], M.ligera, Math.max(1, n));
    im.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(Math.max(1, n) * 3), 3);
    im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); im.instanceColor.setUsage(THREE.DynamicDrawUsage);
    im.frustumCulled = false; im.count = 0; grupo.add(im);
    TP[id] = { n, M: new Float32Array(d.M), P: new Float32Array(d.P), base: new Float32Array(d.C), C: new Float32Array(d.C), V: new Float32Array(d.V), vis: new Uint8Array(n), det: new Uint8Array(n), ligera: im, escaneo: null };
  }
  grupo.add(cajasIM, lechosIM);
  for (const o of [cajasIM, lechosIM]) { o.castShadow = o.receiveShadow = false; o.instanceMatrix.needsUpdate = true; o.computeBoundingSphere(); }
  await nextFrame();

  /* ---------- lámparas colgantes y su luz en el suelo ---------- */
  {
    const pant = [], cab = [], disco = [], halo = [], perf = latheY([[0.001, 0.17], [0.03, 0.165], [0.08, 0.142], [0.14, 0.086], [0.19, 0.022], [0.205, 0]], 24, 12);
    for (const s of [-1, 1]) for (let z = LAMPARAS.z0; z <= PASILLO.z1; z += LAMPARAS.cada) {
      const x = s * LAMPARAS.x;
      pant.push(perf.clone().translate(x, LAMPARAS.y, z));
      cab.push(new THREE.CylinderGeometry(0.004, 0.004, 3, 5, 1, true).translate(x, LAMPARAS.y + 0.17 + 1.5, z));
      disco.push(new THREE.CircleGeometry(0.19, 20).rotateX(Math.PI / 2).translate(x, LAMPARAS.y + 0.006, z));
      halo.push(new THREE.PlaneGeometry(1.7, 1.9).rotateX(-Math.PI / 2).translate(s * (LAMPARAS.x - 0.32), 0.002, z));
    }
    perf.dispose();
    const fund = (list, m) => { const g = mergeGeometries(list); list.forEach(q => q.dispose()); return malla(g, m); };
    fund(pant, M.pantalla); fund(cab, M.cable); fund(disco, M.luz);
    const h = fund(halo, D.halo); h.renderOrder = 2;
  }

  /* ======================= reparto por distancia ======================= */
  const cam = new THREE.Vector3(), fwd = new THREE.Vector3(), ultimo = new THREE.Vector3(1e9, 0, 0), ultimaDir = new THREE.Vector3();
  let forzar = true, detalleTotal = 0;
  const cand = [], claves = new Float32Array(Math.max(1, total)), candId = [];
  function copiar(dst, src, i, k, n) { const a = i * n, b = k * n; for (let j = 0; j < n; j++) dst[b + j] = src[a + j]; }
  function rango(attr, n) { if (attr.clearUpdateRanges) { attr.clearUpdateRanges(); attr.addUpdateRange(0, Math.max(1, n)); } attr.needsUpdate = true; }
  /* devuelve true si ha cambiado algo (hay que volver a dibujar) */
  function actualizar(camera) {
    if (liberado) return false;
    camera.getWorldPosition(cam); camera.getWorldDirection(fwd);
    if (!forzar && cam.distanceToSquared(ultimo) < 0.0036 && fwd.dot(ultimaDir) > 0.99995) return false;
    forzar = false; ultimo.copy(cam); ultimaDir.copy(fwd);
    const tanD = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * Math.sqrt(1 + camera.aspect * camera.aspect) * 1.08;
    const R2 = Q.radio * Q.radio;
    cand.length = 0; candId.length = 0;
    let c = 0;
    for (const id of TIPOS) {
      /* el detalle va por tamaño en pantalla, no por metros: un plátano lo merece de más lejos que un lichi */
      const t = TP[id], P = t.P, conEsc = !!t.escaneo, esc = (0.085 / PRODUCTOS[id].tamano) ** 2;
      for (let i = 0; i < t.n; i++) {
        const dx = P[i * 3] - cam.x, dy = P[i * 3 + 1] - cam.y, dz = P[i * 3 + 2] - cam.z, al = dx * fwd.x + dy * fwd.y + dz * fwd.z;
        if (al < -0.25) { t.vis[i] = 0; t.det[i] = 0; continue; }
        const d2 = dx * dx + dy * dy + dz * dz, lim = Math.max(0, al) * tanD + 0.25;
        if (d2 - al * al > lim * lim) { t.vis[i] = 0; t.det[i] = 0; continue; }
        t.vis[i] = 1;
        const key = d2 * esc;
        if (conEsc && key < R2) { claves[c] = key * (t.det[i] ? 0.8 : 1); cand.push(c); candId.push(id, i); c++; }
        t.det[i] = 0;
      }
    }
    cand.sort((a, b) => claves[a] - claves[b]);
    detalleTotal = Math.min(cand.length, Q.detalle);
    for (let k = 0; k < detalleTotal; k++) { const j = cand[k]; TP[candId[j * 2]].det[candId[j * 2 + 1]] = 1; }
    for (const id of TIPOS) {
      const t = TP[id], im = t.ligera, A = im.instanceMatrix.array, CC = im.instanceColor.array;
      let k = 0;
      for (let i = 0; i < t.n; i++) if (t.vis[i] && !t.det[i]) { copiar(A, t.M, i, k, 16); copiar(CC, t.C, i, k, 3); k++; }
      im.count = k; im.visible = k > 0; rango(im.instanceMatrix, k * 16); rango(im.instanceColor, k * 3);
      if (t.escaneo) {
        const nv = t.escaneo.length, cnt = new Array(nv).fill(0);
        for (let i = 0; i < t.n; i++) if (t.det[i]) {
          const v = Math.min(nv - 1, Math.floor(t.V[i] * nv)), e = t.escaneo[v];
          if (cnt[v] >= e.capacidad) continue;
          copiar(e.im.instanceMatrix.array, t.M, i, cnt[v], 16); copiar(e.im.instanceColor.array, t.C, i, cnt[v], 3); cnt[v]++;
        }
        t.escaneo.forEach((e, v) => { e.im.count = cnt[v]; e.im.visible = cnt[v] > 0; rango(e.im.instanceMatrix, cnt[v] * 16); rango(e.im.instanceColor, cnt[v] * 3); });
      }
    }
    return true;
  }

  /* ======================= tema: de día o de noche (las lámparas encendidas) ======================= */
  const lamparas = [];
  for (const s of [-1, 1]) for (let z = LAMPARAS.z0; z <= PASILLO.z1; z += LAMPARAS.cada) lamparas.push([s * LAMPARAS.x, z]);
  const luzEn = (x, y, z) => { let f = 0; for (const [lx, lz] of lamparas) { const d2 = (x - lx) ** 2 + (z - lz) ** 2 * 0.8 + (y - 0.9) ** 2 * 0.3; f += Math.exp(-d2 / 0.55); } return Math.min(1, f); };
  /* de noche: luz de ambiente más la de la lámpara más cercana, cálida (como una bombilla) */
  const CALIDA = [1.06, 0.92, 0.76];
  const deNoche = (out, k) => { for (let j = 0; j < 3; j++) out[j] = 0.4 + 0.72 * k * CALIDA[j]; return out; };
  function tema(oscuro, { suelo: colSuelo } = {}) {
    if (colSuelo) M.suelo.color.set(colSuelo);
    M.luz.emissiveIntensity = oscuro ? 3.2 : 0.45; M.luz.color.set(oscuro ? 0xfff3e2 : 0xf3eee6);
    D.halo.opacity = oscuro ? 0.5 : 0; D.sombra.opacity = oscuro ? 0.9 : 0.7;
    const f = [1, 1, 1];
    for (const id of TIPOS) {
      const t = TP[id];
      for (let i = 0; i < t.n; i++) {
        if (oscuro) deNoche(f, luzEn(t.P[i * 3], t.P[i * 3 + 1], t.P[i * 3 + 2])); else f[0] = f[1] = f[2] = 1;
        for (let j = 0; j < 3; j++) t.C[i * 3 + j] = t.base[i * 3 + j] * f[j];
      }
    }
    const col = new THREE.Color(), lc = new THREE.Color(), p = new THREE.Vector3();
    for (let ci = 0; ci < nC; ci++) {
      p.setFromMatrixPosition(cajasM[ci]);
      if (oscuro) deNoche(f, luzEn(p.x, p.y, p.z)); else f[0] = f[1] = f[2] = 1;
      const b = tonoCaja[ci];
      cajasIM.setColorAt(ci, col.setRGB(b * f[0], b * 0.97 * f[1], b * 0.93 * f[2]));
      lc.set(PIELES_LECHO[tiposCaja[ci]]); lc.setRGB(lc.r * 0.3 * f[0], lc.g * 0.3 * f[1], lc.b * 0.3 * f[2]);
      lechosIM.setColorAt(ci, lc);
    }
    cajasIM.instanceColor.needsUpdate = true; lechosIM.instanceColor.needsUpdate = true;
    forzar = true;
  }
  const PIELES_LECHO = Object.fromEntries(TIPOS.map(id => [id, PRODUCTOS[id].piel.base[1]]));

  /* ======================= escaneos: carga perezosa, de uno en uno ======================= */
  let cargando = false;
  async function cargarEscaneos(camara) {
    if (cargando || liberado) return; cargando = true;
    if (navigator.connection && navigator.connection.saveData) return;
    /* primero lo que se ve al empezar: los tipos con cajas más cerca del principio del pasillo */
    const lejania = id => { const t = TP[id]; let m = Infinity; for (let i = 0; i < t.n; i++) m = Math.min(m, Math.abs(t.P[i * 3 + 2] - PASILLO.z1)); return m; };
    const orden = TIPOS.filter(id => entrada("pasillo", id) && TP[id].n).sort((a, b) => lejania(a) - lejania(b));
    for (const id of orden) {
      if (liberado) break;
      const e = entrada("pasillo", id), P = PRODUCTOS[id];
      try {
        const gltf = await cargarGLTF(e);
        if (liberado) break;
        const vars = prepararVariantes(gltf.scene, { tamano: e.tamano || P.tamano, postura: e.postura || P.postura, excluir: e.excluir || [] });
        gltf.scene.traverse(o => { if (o.isMesh) o.geometry.dispose(); });
        if (!vars.length) continue;
        const cache = new Map(), mats = new Set();
        for (const v of vars) { mats.add(v.mat); }
        for (const m of mats) {
          reducirTexturas(m, Q.tex, P.piel.rug, cache);
          m.side = THREE.FrontSide; m.envMapIntensity = 0.85; m.userData.env = 0.85; registrar(m); tirar.push(m);
        }
        const t = TP[id], cap = Math.max(1, Math.min(t.n, Q.detalle));
        t.escaneo = vars.map(v => {
          const im = new THREE.InstancedMesh(v.geo, v.mat, cap);
          im.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(cap * 3), 3);
          im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); im.instanceColor.setUsage(THREE.DynamicDrawUsage);
          im.frustumCulled = false; im.count = 0; im.visible = false; im.castShadow = im.receiveShadow = false;
          grupo.add(im); tirar.push(v.geo);
          return { im, capacidad: cap };
        });
        /* subir las texturas a la tarjeta gráfica sin esperar al primer dibujo (evita tirones) */
        for (const tx of new Set(cache.values())) { if (liberado) break; renderer.initTexture(tx); tirar.push(tx); await idle(); }
        if (renderer.compileAsync && camara) { t.escaneo.forEach(e => { e.im.visible = true; }); try { await renderer.compileAsync(grupo, camara, escena); } catch (err) {} }
        forzar = true; avisar();
      } catch (err) { console.warn("Pasillo: no se pudo cargar el modelo de", id, err); }
      await idle();
    }
  }

  /* superficies del manifest (si hay): baldosa y pared de verdad */
  async function cargarSuperficies() {
    const s = entrada("superficies", "suelo");
    if (s) try {
      const map = await cargarTextura(s.archivo, true), k = 2.4 / (s.metros || 2.4); map.repeat.set(k, k); map.anisotropy = aniso;
      M.suelo.map = map; if (s.rugosidad) { const rm = await cargarTextura(s.rugosidad, false); rm.repeat.set(k, k); M.suelo.roughnessMap = rm; tirar.push(rm); }
      if (s.normal) { const nm = await cargarTextura(s.normal, false); nm.repeat.set(k, k); M.suelo.normalMap = nm; tirar.push(nm); }
      M.suelo.needsUpdate = true; tirar.push(map); avisar();
    } catch (err) { console.warn("Pasillo: no se pudo cargar el suelo", err); }
  }

  function dispose() {
    if (liberado) return; liberado = true;
    for (const x of tirar) if (x && x.dispose) x.dispose();
    for (const id of TIPOS) { TP[id].ligera.dispose && TP[id].ligera.dispose(); if (TP[id].escaneo) TP[id].escaneo.forEach(e => e.im.dispose && e.im.dispose()); }
    cajasIM.dispose && cajasIM.dispose(); lechosIM.dispose && lechosIM.dispose();
    grupo.removeFromParent();
  }

  return {
    grupo, actualizar, tema, cargarEscaneos, cargarSuperficies, dispose,
    get detalle() { return detalleTotal; }, get piezas() { return total; },
    forzar() { forzar = true; },
  };
}
