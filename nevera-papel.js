/* Lo que está pegado por fuera de la nevera: un calendario de pared (la planificación de la semana) en la puerta izquierda
   y una lista de la compra con imán en la derecha. El papel se pinta en canvas: el calendario con su rejilla impresa y
   anotaciones a mano sin texto legible (no es contenido real), y la lista con letra a mano de verdad (Caveat), que se
   vuelve a escribir al cambiar de semana o al marcar algo en el panel.
   Las medidas (m) y las posiciones en la puerta están en «PAPEL». */
import * as THREE from "three";

export const PAPEL = {
  calendario: { ancho: 0.3, alto: 0.42, x: -0.228, y: 1.255 },   /* A3 vertical, centrado en la puerta izquierda */
  lista: { ancho: 0.14, alto: 0.245, x: 0.212, y: 1.31, giro: -0.045 },
};
const TINTA = "#1f2f66", VERDE = "#1E7A4C", REMOLACHA = "#8E1B4C", TINTA_IMPRESA = "#1B2528";
const DIAS = ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado", "Domingo"];
const TITULO_CAL = "Planificación nutricional", TITULO_LISTA = "Lista de la compra", SEMANA = "Semana";

const TAU = Math.PI * 2;
function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function cv(w, h) { const c = document.createElement("canvas"); c.width = w; c.height = h; return [c, c.getContext("2d")]; }
const MANO = '"Caveat", "Segoe Print", "Bradley Hand", cursive';
const SERIF = '"Newsreader", "Iowan Old Style", Georgia, serif';
const SANS = '"Hanken Grotesk", "Segoe UI", system-ui, sans-serif';

/* espera a las letras (sin bloquear más de 2,5 s: si no llegan, se usa la de respaldo) */
async function fuentes() {
  if (!document.fonts || !document.fonts.load) return;
  const todo = Promise.all(['600 48px "Caveat"', '600 60px "Newsreader"', '600 28px "Hanken Grotesk"', '500 28px "Hanken Grotesk"'].map(f => document.fonts.load(f).catch(() => null)));
  await Promise.race([todo, new Promise(r => setTimeout(r, 2500))]);
}

/* papel: blanco roto con fibras muy suaves */
function papel(x, W, H, base, seed) {
  const r = rng(seed); x.fillStyle = base; x.fillRect(0, 0, W, H);
  for (let i = 0; i < W * H / 900; i++) { x.fillStyle = r() < 0.5 ? "rgba(120,104,80,0.05)" : "rgba(255,255,255,0.35)"; x.fillRect(r() * W, r() * H, 1 + r() * 3, 1); }
  const g = x.createRadialGradient(W * 0.5, H * 0.45, Math.min(W, H) * 0.2, W * 0.5, H * 0.5, Math.max(W, H) * 0.75);
  g.addColorStop(0, "rgba(0,0,0,0)"); g.addColorStop(1, "rgba(80,64,40,0.07)"); x.fillStyle = g; x.fillRect(0, 0, W, H);
}
/* anotación a mano sin letras reales: trazos de cursiva (montes, bucles y bajadas), palabra a palabra */
function garabato(x, X, Y, ancho, alto, r) {
  let cx = X;
  x.save(); x.lineJoin = "round"; x.lineCap = "round";
  while (cx < X + ancho - alto * 2) {
    const fin = Math.min(X + ancho, cx + alto * (3 + r() * 6));
    x.beginPath(); x.moveTo(cx, Y);
    while (cx < fin) {
      const t = r(), w = alto * (0.55 + r() * 0.4), y0 = Y + (r() - 0.5) * alto * 0.12;
      if (t < 0.5) { x.bezierCurveTo(cx + w * 0.1, y0 - alto, cx + w * 0.62, y0 - alto, cx + w * 0.72, y0); cx += w * 0.72; }
      else if (t < 0.7) { x.bezierCurveTo(cx + w * 0.62, y0 - alto * 0.7, cx + w * 0.66, y0 - alto * 2.1, cx + w * 0.34, y0 - alto * 2); x.bezierCurveTo(cx + w * 0.08, y0 - alto * 1.9, cx + w * 0.2, y0 - alto * 0.3, cx + w * 0.6, y0); cx += w * 0.6; }
      else if (t < 0.82) { x.bezierCurveTo(cx + w * 0.5, y0 - alto * 0.9, cx + w * 0.8, y0 - alto * 0.4, cx + w * 0.5, y0 + alto * 1.1); x.bezierCurveTo(cx + w * 0.3, y0 + alto * 1.6, cx + w * 0.2, y0 + alto * 0.6, cx + w * 0.75, y0); cx += w * 0.75; }
      else { x.bezierCurveTo(cx + w * 0.55, y0 - alto * 0.18, cx + w * 0.55, y0 - alto * 0.85, cx + w * 0.28, y0 - alto * 0.78); x.bezierCurveTo(cx + w * 0.02, y0 - alto * 0.6, cx + w * 0.08, y0, cx + w * 0.62, y0); cx += w * 0.62; }
    }
    x.stroke();
    cx += alto * (1.1 + r() * 0.9);
  }
  x.restore();
}
function visto(x, X, Y, s, color) {     /* marca de hecho, a mano */
  x.save(); x.strokeStyle = color; x.lineWidth = s * 0.16; x.lineCap = "round"; x.lineJoin = "round";
  x.beginPath(); x.moveTo(X, Y); x.quadraticCurveTo(X + s * 0.2, Y + s * 0.22, X + s * 0.34, Y + s * 0.42); x.quadraticCurveTo(X + s * 0.6, Y - s * 0.1, X + s, Y - s * 0.55); x.stroke(); x.restore();
}
/* texto a mano: letra a letra, con su pequeño baile de tamaño, giro y línea */
function aMano(x, texto, X, Y, size, r) {
  let cx = X;
  x.font = `600 ${size}px ${MANO}`;
  for (const ch of texto) {
    const w = x.measureText(ch).width;
    x.save(); x.translate(cx, Y + Math.sin(cx * 0.02) * size * 0.03 + (r() - 0.5) * size * 0.05); x.rotate((r() - 0.5) * 0.07);
    x.scale(1 + (r() - 0.5) * 0.06, 1 + (r() - 0.5) * 0.08); x.globalAlpha = 0.84 + r() * 0.14; x.fillText(ch, 0, 0); x.restore();
    cx += w * (0.97 + r() * 0.05);
  }
  return cx - X;
}

/* ---------- calendario: rejilla semanal impresa y anotaciones a mano ---------- */
function dibujarCalendario(W) {
  const H = Math.round(W * 1.4), [c, x] = cv(W, H), k = W / 1024, r = rng(17);
  papel(x, W, H, "#fbfaf6", 3);
  /* agujeros de la espiral */
  x.fillStyle = "#3a3d40";
  for (let i = 0; i < 26; i++) { const X = 52 * k + i * (W - 104 * k) / 25; x.beginPath(); x.roundRect ? x.roundRect(X - 7 * k, 18 * k, 14 * k, 20 * k, 4 * k) : x.rect(X - 7 * k, 18 * k, 14 * k, 20 * k); x.fill(); }
  /* cabecera en remolacha */
  const top = 66 * k, bh = 188 * k;
  x.fillStyle = REMOLACHA; x.fillRect(0, top, W, bh);
  x.fillStyle = "#fbf4f0"; x.textBaseline = "alphabetic"; x.font = `600 ${66 * k}px ${SERIF}`;
  x.fillText(TITULO_CAL, 62 * k, top + 118 * k);
  x.globalAlpha = 0.5; x.fillRect(64 * k, top + 146 * k, 120 * k, 3 * k); x.globalAlpha = 1;
  /* «Semana» con el número a mano */
  const sy = top + bh + 74 * k;
  x.fillStyle = TINTA_IMPRESA; x.globalAlpha = 0.72; x.font = `600 ${30 * k}px ${SANS}`; x.fillText(SEMANA, 64 * k, sy);
  const sw = x.measureText(SEMANA).width; x.globalAlpha = 0.35; x.fillRect(64 * k + sw + 16 * k, sy + 8 * k, 150 * k, 2 * k); x.globalAlpha = 1;
  x.fillStyle = TINTA; aMano(x, "1", 64 * k + sw + 70 * k, sy + 4 * k, 58 * k, r);
  /* días */
  const y0 = sy + 46 * k, rh = (H - y0 - 54 * k) / 7, col = 236 * k;
  x.strokeStyle = "#d9d2c5"; x.lineWidth = 2 * k;
  x.beginPath(); x.moveTo(col - 24 * k, y0); x.lineTo(col - 24 * k, y0 + rh * 7); x.stroke();
  DIAS.forEach((d, i) => {
    const yy = y0 + i * rh;
    x.strokeStyle = "#d9d2c5"; x.lineWidth = 2 * k; x.beginPath(); x.moveTo(52 * k, yy + rh); x.lineTo(W - 52 * k, yy + rh); x.stroke();
    x.fillStyle = TINTA_IMPRESA; x.globalAlpha = 0.78; x.font = `600 ${28 * k}px ${SANS}`; x.fillText(d, 64 * k, yy + 52 * k); x.globalAlpha = 1;
    x.strokeStyle = TINTA; x.lineWidth = 3 * k; x.globalAlpha = 0.88;
    const lines = i === 6 ? 1 : 2;
    for (let l = 0; l < lines; l++) garabato(x, col, yy + 52 * k + l * 50 * k, (W - col - 150 * k) * (0.55 + r() * 0.42), 15 * k, r);
    x.globalAlpha = 1;
    if (i < 3) visto(x, W - 128 * k, yy + 62 * k, 58 * k, VERDE);
  });
  return c;
}

/* ---------- lista de la compra: bloc rayado, cabecera impresa y la lista a mano ---------- */
function dibujarLista(c, items, marcadas, seed) {
  const x = c.getContext("2d"), W = c.width, H = c.height, k = W / 512, r = rng(seed);
  papel(x, W, H, "#fdfcf8", 9);
  /* tira de cola del bloc */
  x.fillStyle = "#ebe5d8"; x.fillRect(0, 0, W, 20 * k); x.fillStyle = "rgba(0,0,0,0.08)"; x.fillRect(0, 20 * k, W, 2 * k);
  x.fillStyle = TINTA_IMPRESA; x.font = `600 ${40 * k}px ${SERIF}`; x.textBaseline = "alphabetic";
  x.fillText(TITULO_LISTA, 40 * k, 112 * k);
  x.fillStyle = REMOLACHA; x.fillRect(42 * k, 132 * k, 64 * k, 4 * k);
  const top = 196 * k, n = Math.max(8, items.length), lh = Math.min(66 * k, (H - top - 40 * k) / n);
  x.strokeStyle = "#c7d5e6"; x.lineWidth = 2 * k;
  for (let i = 0; i < n + 1; i++) { const y = top + i * lh; x.beginPath(); x.moveTo(0, y); x.lineTo(W, y); x.stroke(); }
  x.strokeStyle = "#e7b1ad"; x.beginPath(); x.moveTo(62 * k, 140 * k); x.lineTo(62 * k, H); x.stroke();
  x.fillStyle = TINTA; x.strokeStyle = TINTA;
  items.forEach((it, i) => {
    const y = top + i * lh - 12 * k, size = Math.min(46 * k, lh * 0.78);
    const w = aMano(x, it.texto, 80 * k, y, size, r);
    if (marcadas.has(it.id)) {
      x.save(); x.globalAlpha = 0.9; x.lineWidth = 3.2 * k; x.lineCap = "round";
      const yy = y - size * 0.3; x.beginPath(); x.moveTo(74 * k, yy + (r() - 0.5) * 4 * k);
      x.bezierCurveTo(80 * k + w * 0.3, yy - 4 * k, 80 * k + w * 0.6, yy + 5 * k, 86 * k + w, yy + (r() - 0.5) * 6 * k); x.stroke(); x.restore();
    }
  });
}

/* sombra suave de un rectángulo (papel apoyado en la puerta) */
function sombraTex(W, H, inset, blur, alpha) {
  const [c, x] = cv(W, H); x.shadowColor = `rgba(0,0,0,${alpha})`; x.shadowBlur = blur; x.shadowOffsetX = 4096;
  x.fillStyle = "#000"; x.fillRect(inset - 4096, inset, W - inset * 2, H - inset * 2); return c;
}
/* hoja con un poco de curva abajo (el papel nunca está del todo plano) */
function hoja(w, h, curva) {
  const g = new THREE.PlaneGeometry(w, h, 6, 14), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const t = (h / 2 - p.getY(i)) / h, u = p.getX(i) / (w / 2); p.setZ(i, curva * t * t * t + curva * 0.15 * u * u * t); }
  g.computeVertexNormals(); return g;
}

export async function crearPapeles({ puertaIzq, puertaDer, W, frente, aniso = 4, calidad = "media", registrar = () => {} }) {
  await fuentes();
  const tirar = [], tex = (c, color = true) => { const t = new THREE.CanvasTexture(c); if (color) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = aniso; tirar.push(t); return t; };
  const mat = o => { const m = new THREE.MeshStandardMaterial(o); m.userData.env = m.envMapIntensity; registrar(m); tirar.push(m); return m; };
  const add = (g, m, parent, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = false; o.receiveShadow = false; parent.add(o); tirar.push(g); return o; };
  const sombra = new THREE.MeshBasicMaterial({ map: tex(sombraTex(256, 256, 34, 22, 0.75), false), color: 0x000000, transparent: true, opacity: 0.55, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  tirar.push(sombra);
  const lowQ = calidad === "baja";

  /* ======================= calendario ======================= */
  const C = PAPEL.calendario, cal = new THREE.Group();
  cal.position.set(C.x + W / 2, C.y, frente);                       /* coordenadas de la puerta izquierda (bisagra en x = 0) */
  puertaIzq.add(cal);
  const calTex = tex(dibujarCalendario(lowQ ? 768 : 1024));
  const calPag = mat({ map: calTex, roughness: 0.9, envMapIntensity: 0.35, emissive: 0xffffff, emissiveIntensity: 0 });
  const carton = mat({ color: 0xcfc6b5, roughness: 0.95, envMapIntensity: 0.3 });
  const metal = mat({ color: 0xcfd3d6, metalness: 1, roughness: 0.3, envMapIntensity: 0.9 });
  const iman = mat({ color: 0x2a2d30, metalness: 0.4, roughness: 0.35, envMapIntensity: 0.7 });
  const sc = add(new THREE.PlaneGeometry(C.ancho + 0.03, C.alto + 0.03), sombra, cal, 0.004, -0.008, 0.0004); sc.renderOrder = 1;
  add(new THREE.BoxGeometry(C.ancho + 0.004, C.alto + 0.004, 0.0024), carton, cal, 0, 0, 0.0014);
  const pagCal = add(hoja(C.ancho, C.alto, 0.008), calPag, cal, 0, 0, 0.0034);
  /* espiral: anillas de alambre a lo largo del borde de arriba */
  {
    const n = 26, anilla = new THREE.TorusGeometry(0.0042, 0.0007, 5, 12, Math.PI * 1.35).rotateY(Math.PI / 2).rotateX(-0.4);
    const im = new THREE.InstancedMesh(anilla, metal, n), m4 = new THREE.Matrix4();
    for (let i = 0; i < n; i++) im.setMatrixAt(i, m4.makeTranslation(-C.ancho / 2 + 0.015 + i * (C.ancho - 0.03) / (n - 1), C.alto / 2 - 0.006, 0.004));
    im.castShadow = false; cal.add(im); tirar.push(anilla);
    /* colgador en V hasta el imán */
    const hy = C.alto / 2 + 0.03, alambre = (x0, y0, x1, y1) => { const len = Math.hypot(x1 - x0, y1 - y0), g = new THREE.CylinderGeometry(0.0006, 0.0006, len, 4); const o = add(g, metal, cal, (x0 + x1) / 2, (y0 + y1) / 2, 0.0046); o.rotation.z = Math.atan2(x0 - x1, y1 - y0); };
    alambre(-0.035, C.alto / 2 - 0.004, 0, hy); alambre(0.035, C.alto / 2 - 0.004, 0, hy);
    add(new THREE.CylinderGeometry(0.012, 0.012, 0.007, 24).rotateX(Math.PI / 2), iman, cal, 0, hy + 0.004, 0.0035);
    add(new THREE.TorusGeometry(0.0035, 0.0011, 6, 12, Math.PI).rotateZ(Math.PI), metal, cal, 0, hy + 0.001, 0.0075);
  }

  /* ======================= lista de la compra ======================= */
  const L = PAPEL.lista, lista = new THREE.Group();
  lista.position.set(L.x - W / 2, L.y, frente); lista.rotation.z = L.giro;   /* coordenadas de la puerta derecha (bisagra en x = 0) */
  puertaDer.add(lista);
  const [lc] = cv(lowQ ? 384 : 512, lowQ ? 672 : 896);
  const listaTex = tex(lc);
  const listaPag = mat({ map: listaTex, roughness: 0.88, envMapIntensity: 0.35, emissive: 0xffffff, emissiveIntensity: 0 });
  const blanco = mat({ color: 0xf1eee6, roughness: 0.9, envMapIntensity: 0.3 });
  const imanRojo = new THREE.MeshPhysicalMaterial({ color: 0x8e1b4c, roughness: 0.28, clearcoat: 1, clearcoatRoughness: 0.12, envMapIntensity: 0.9 });
  imanRojo.userData.env = 0.9; registrar(imanRojo); tirar.push(imanRojo);
  const sl = add(new THREE.PlaneGeometry(L.ancho + 0.026, L.alto + 0.026), sombra, lista, 0.003, -0.007, 0.0004); sl.renderOrder = 1;
  add(new THREE.BoxGeometry(L.ancho, L.alto, 0.006), blanco, lista, 0, 0, 0.0032);
  const pagLista = add(hoja(L.ancho, L.alto, 0.006), listaPag, lista, 0, 0, 0.0063);
  /* el imán sujeta el bloc por el borde de arriba (sin tapar el título) */
  add(new THREE.CylinderGeometry(0.014, 0.014, 0.009, 32).rotateX(Math.PI / 2), imanRojo, lista, 0.012, L.alto / 2 - 0.001, 0.011);

  let semilla = 1;
  function escribirLista(items, marcadas) { semilla = 1; dibujarLista(lc, items || [], marcadas || new Set(), 31 + semilla); listaTex.needsUpdate = true; }

  const caja = o => { o.geometry.computeBoundingBox(); return o.geometry.boundingBox.clone().translate(o.position); };
  return {
    calendario: { obj: cal, pagina: pagCal, mat: calPag, caja: caja(pagCal) },
    lista: { obj: lista, pagina: pagLista, mat: listaPag, caja: caja(pagLista), escribir: escribirLista },
    dispose() { tirar.forEach(t => t.dispose && t.dispose()); cal.removeFromParent(); lista.removeFromParent(); },
  };
}
