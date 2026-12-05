/* Nevera 3D de Infórmate Academia (muestra).
   Nevera francesa de dos puertas con dos cajones de congelador, hecha solo con código: geometría, materiales físicos
   (acero grafito cepillado con anisotropía, cristal con transmisión), texturas pintadas en canvas y luz de estudio.
   Dentro, cuatro alimentos abren los recursos; el resto es relleno sin rótulo para que parezca una nevera de verdad.
   - Three.js se carga como en el plato de Harvard: importmap de nevera.html, versión fija 0.160.0. Sin modelos ni
     imágenes de internet: solo reutiliza dos imágenes del proyecto (la tabla nutricional del etiquetado y el logotipo
     del Nutri-Score) para los envases.
   - Accesibilidad: el lienzo es decorativo (aria-hidden). La puerta se maneja con un botón real y cada alimento con un
     enlace real colocado encima; la lista de debajo («Ver en lista») es la versión equivalente en texto.
   - Rendimiento: pocos sombreadores distintos (compilar es lo más caro en Windows), una sola luz con sombra, dibujo solo
     cuando algo se mueve. Calidad alta, media o baja según el equipo (se puede forzar con ?calidad=alta|media|baja).
     Sin WebGL, o si algo falla: la nevera dibujada y la lista.
   - Las cifras (medidas, física, cámara y luces) están en «Ajustes». Los títulos y los enlaces de los recursos salen
     de la lista de nevera.html: se cambian allí, en un solo sitio. */

const $ = (s, el = document) => el.querySelector(s);
const stage = $("#nevera"), sceneBox = $(".nv-scene", stage), spotsBox = $("#nv-spots"), statusEl = $("#nv-status");
const doorBtn = $("#nv-door"), doorTxt = $(".nv-door-t", doorBtn);
const calm = () => (window.academiaMotion ? window.academiaMotion.calm() : matchMedia("(prefers-reduced-motion: reduce)").matches);

/* ======================= Ajustes ======================= */
/* textos de la interfaz de la nevera (los títulos de los recursos vienen de la lista de nevera.html) */
const TXT = { abrir: "Abrir la nevera", cerrar: "Cerrar la nevera", cargando: "Cargando la nevera…" };

/* medidas en metros: una francesa actual de 91 cm de ancho y 178 cm de alto */
const NEV = {
  W: 0.912, H: 1.778, D: 0.64, DT: 0.066, GAP: 0.004, R: 0.006,
  KICK: 0.08, CAJON_BAJO: [0.084, 0.414], CAJON_MEDIO: [0.418, 0.686], PUERTA: [0.69, 1.778],
  ASA: [1.0, 1.42], ASA_FONDO: 0.02, ASA_CAJON: 0.44,  /* asa integrada: rebaje en el canto de las puertas y arriba en los cajones */
  HUECO: { x: 0.405, y0: 0.742, y1: 1.728, fondo: -0.585, boca: -0.03 },
  BALDAS: [1.01, 1.215, 1.425], BALDA_Z: [-0.565, -0.115],
  PARED_Z: -0.675,
};
/* puerta: muelle (k, zeta), roce, tope de la bisagra, junta magnética y rebote al cerrar */
const FISICA = { abierta: 1.92, k: 21, zeta: 0.7, zetaCierre: 0.92, cierre: -0.24, tope: 0.03, topeK: 650, topeC: 24, rebote: 0.36, iman: 110, roce: 0.4, junta: 0.3, desfase: 0.07 };
/* cámara: campo de visión, suavizado (s), paralaje con el puntero y límites del giro (rad), avance del alimento (m) */
const CAMARA = { fov: 28, suave: 0.45, paralaje: [0.055, 0.03], giro: [0.42, 0.11], adelanto: 0.04 };
/* luz: sala de día y de noche (ventana con sombra + entorno); interior LED: dos focos que no salen de la carcasa,
   «derrame» = intensidad de la mancha de luz en el suelo al abrir, «led» = brillo de las tiras, «realce» = brillo del alimento bajo el cursor */
const LUZ = {
  claro: { clave: 2.7, claveColor: 0xfff1e0, entorno: 1.0, exposicion: 1.0 },
  oscuro: { clave: 1.8, claveColor: 0xb4c2ff, entorno: 1.0, exposicion: 1.2 },
  interior: { arriba: 0.34, abajo: 0.26, derrame: 0.3, led: 6, realce: 0.16 },
};
/* calidad: resolución máxima (px reales), posprocesado con resplandor, sombra y cristal con transmisión (refracción real).
   Medido en una gráfica integrada (Radeon de un Ryzen, 1,2 Mpx): el cristal con transmisión cuesta unos 23 ms por fotograma
   y el resplandor unos 7 ms; por eso solo van en gráficas dedicadas. En las demás el cristal es translúcido. */
const QUALITY = {
  alta: { dpr: 2, px: 2.6e6, post: true, bloom: true, shadow: 2048, glass: true },
  media: { dpr: 1.5, px: 1.1e6, post: false, bloom: false, shadow: 2048, glass: false },
  baja: { dpr: 1, px: 0.7e6, post: false, bloom: false, shadow: 1024, glass: false },
};

/* ======================= utilidades ======================= */
const TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
function rng(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
function hash3(x, y, z) { let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(z | 0, 1274126177); h = Math.imul(h ^ (h >>> 13), 1103515245); return ((h ^ (h >>> 16)) >>> 0) / 4294967295; }
const sm = t => t * t * (3 - 2 * t), lerp = (a, b, t) => a + (b - a) * t;
function vnoise(x, y, z) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z), xf = sm(x - xi), yf = sm(y - yi), zf = sm(z - zi), c = (i, j, k) => hash3(xi + i, yi + j, zi + k);
  return lerp(lerp(lerp(c(0, 0, 0), c(1, 0, 0), xf), lerp(c(0, 1, 0), c(1, 1, 0), xf), yf), lerp(lerp(c(0, 0, 1), c(1, 0, 1), xf), lerp(c(0, 1, 1), c(1, 1, 1), xf), yf), zf);
}
function fbm(x, y, z, o = 3) { let a = 0.5, s = 0, f = 1; for (let i = 0; i < o; i++) { s += a * vnoise(x * f, y * f, z * f); f *= 2; a *= 0.5; } return s / 0.875; }

/* amortiguación crítica: sigue un objetivo con inercia, sin pasarse y sin saltos; se puede interrumpir en cualquier momento */
function damp(o, k, goal, time, dt) {
  const vel = o._v || (o._v = {});
  if (time <= 0) { o[k] = goal; vel[k] = 0; return false; }
  const w = 2 / time, x = w * dt, e = 1 / (1 + x + 0.48 * x * x + 0.235 * x * x * x);
  const ch = o[k] - goal, tmp = ((vel[k] || 0) + w * ch) * dt;
  vel[k] = ((vel[k] || 0) - w * tmp) * e;
  let out = goal + (ch + tmp) * e;
  if ((goal - o[k] > 0) === (out > goal)) { out = goal; vel[k] = 0; }
  o[k] = out;
  return Math.abs(out - goal) > 1e-4 || Math.abs(vel[k]) > 1e-4;
}
function cv(w, h) { const c = document.createElement("canvas"); c.width = w; c.height = h; return [c, c.getContext("2d")]; }
function rrect(x, X, Y, W, H, R) {
  x.beginPath();
  if (x.roundRect) { x.roundRect(X, Y, W, H, R); return; }
  x.moveTo(X + R, Y); x.arcTo(X + W, Y, X + W, Y + H, R); x.arcTo(X + W, Y + H, X, Y + H, R); x.arcTo(X, Y + H, X, Y, R); x.arcTo(X, Y, X + W, Y, R); x.closePath();
}
const nextFrame = () => new Promise(r => requestAnimationFrame(() => r()));
function loadImg(src) { return new Promise(res => { const i = new Image(); i.decoding = "async"; i.onload = () => res(i); i.onerror = () => res(null); i.src = src; }); }

/* ======================= arranque ======================= */
let THREE, RoundedBoxGeometry, BGU, EffectComposer, RenderPass, UnrealBloomPass, OutputPass;
let app = null, booting = false;

function setStatus(t) { statusEl.textContent = t; }
function fallback() {
  stage.dataset.state = "fallback"; doorBtn.hidden = true; spotsBox.textContent = ""; setStatus("");
}

/* nivel de calidad según el equipo; «null» = sin WebGL */
function detectTier() {
  let gl = null, gpu = "", gl2 = false;
  try {
    const c = document.createElement("canvas");
    gl = c.getContext("webgl2"); gl2 = !!gl;
    if (!gl) gl = c.getContext("webgl");
    if (gl) {
      const d = gl.getExtension("WEBGL_debug_renderer_info");
      if (d) gpu = String(gl.getParameter(d.UNMASKED_RENDERER_WEBGL) || "");
      const lose = gl.getExtension("WEBGL_lose_context"); if (lose) lose.loseContext();
    }
  } catch (e) { gl = null; }
  if (!gl) return null;
  const mem = navigator.deviceMemory || 8, cores = navigator.hardwareConcurrency || 8;
  const coarse = matchMedia("(pointer: coarse)").matches, small = Math.min(screen.width, screen.height) < 520;
  if (/swiftshader|llvmpipe|softpipe|software|basic render/i.test(gpu)) return "baja";
  if (!gl2 || mem <= 2 || cores <= 2) return "baja";
  if ((coarse || small) && (mem <= 4 || cores <= 4)) return "baja";
  if (coarse || small) return "media";
  /* gráfica dedicada (o Apple M): calidad alta; integradas (Intel, Radeon de procesador) y desconocidas: media */
  const dedicated = /nvidia|geforce|rtx|gtx|quadro|radeon\s*(rx|pro)|apple m\d/i.test(gpu) && !/intel/i.test(gpu);
  return dedicated ? "alta" : "media";
}

async function loadThree(withPost) {
  THREE = await import("three");
  const [rb, bgu] = await Promise.all([
    import("three/addons/geometries/RoundedBoxGeometry.js"),
    import("three/addons/utils/BufferGeometryUtils.js"),
  ]);
  RoundedBoxGeometry = rb.RoundedBoxGeometry; BGU = bgu;
  if (withPost) {
    const [ec, rp, ub, op] = await Promise.all([
      import("three/addons/postprocessing/EffectComposer.js"),
      import("three/addons/postprocessing/RenderPass.js"),
      import("three/addons/postprocessing/UnrealBloomPass.js"),
      import("three/addons/postprocessing/OutputPass.js"),
    ]);
    EffectComposer = ec.EffectComposer; RenderPass = rp.RenderPass; UnrealBloomPass = ub.UnrealBloomPass; OutputPass = op.OutputPass;
  }
}

async function main() {
  if (booting || app) return;
  booting = true;
  const forced = new URLSearchParams(location.search).get("calidad");
  const tier = ["alta", "media", "baja"].includes(forced) ? forced : detectTier();
  if (!tier) { booting = false; return fallback(); }
  if (stage.dataset.state !== "slow") stage.dataset.state = "loading";
  setStatus(TXT.cargando);
  let imgs;
  try {
    [, imgs] = await Promise.all([
      loadThree(QUALITY[tier].post),
      Promise.all([loadImg("assets/etiquetado/tabla.png"), loadImg("assets/nutriscore/logo.png")]),
    ]);
  } catch (e) { console.warn("Nevera: no se pudo cargar Three.js", e); booting = false; return fallback(); }
  try { app = await createApp(tier, { tabla: imgs[0], nutri: imgs[1] }); }
  catch (e) { console.error("Nevera: no se pudo montar la escena", e); if (app) app.dispose(); app = null; fallback(); }
  booting = false;
}

/* ======================= texturas pintadas en canvas ======================= */
/* acero cepillado: vetas finas y rayas largas, con poco contraste (rugosidad) */
function brushed(vertical, seed) {
  const S = 512, [c, x] = cv(S, S), r = rng(seed);
  for (let i = 0; i < S; i++) {
    const v = (150 + (r() - 0.5) * 30) | 0; x.fillStyle = `rgb(${v},${v},${v})`;
    if (vertical) x.fillRect(i, 0, 1, S); else x.fillRect(0, i, S, 1);
  }
  for (let k = 0; k < 1200; k++) {
    const v = (r() < 0.5 ? 118 + r() * 20 : 172 + r() * 24) | 0, a = r() * S, b = r() * S, len = 24 + r() * 380;
    x.globalAlpha = 0.14 + r() * 0.2; x.fillStyle = `rgb(${v},${v},${v})`;
    if (vertical) x.fillRect(a, b, 1, len); else x.fillRect(b, a, len, 1);
  }
  x.globalAlpha = 1; return c;
}
/* ruido suave por capas (ampliando una rejilla pequeña): manchas del suelo, yeso de la pared */
function smoothNoise(size, cells, seed, lo, hi, oct = 3) {
  const [c, x] = cv(size, size), r = rng(seed);
  x.fillStyle = `rgb(${hi},${hi},${hi})`; x.fillRect(0, 0, size, size); x.imageSmoothingEnabled = true;
  let n = cells;
  for (let o = 0; o < oct; o++) {
    const [s, sx] = cv(n, n), img = sx.createImageData(n, n);
    for (let i = 0; i < n * n; i++) { const v = lo + (hi - lo) * r(); img.data[i * 4] = img.data[i * 4 + 1] = img.data[i * 4 + 2] = v; img.data[i * 4 + 3] = 255; }
    sx.putImageData(img, 0, 0); x.globalAlpha = o === 0 ? 1 : 0.5 / o; x.drawImage(s, 0, 0, size, size); n *= 2;
  }
  x.globalAlpha = 1; return c;
}
/* oclusión ambiental falsa: bordes y esquinas algo más oscuros */
function aoPanel(k = 0.24, f = 0.22) {
  const S = 256, [c, x] = cv(S, S);
  x.fillStyle = "#fff"; x.fillRect(0, 0, S, S);
  const e = (x0, y0, x1, y1) => { const g = x.createLinearGradient(x0, y0, x1, y1); g.addColorStop(0, `rgba(0,0,0,${k})`); g.addColorStop(1, "rgba(0,0,0,0)"); x.fillStyle = g; x.fillRect(0, 0, S, S); };
  e(0, 0, S * f, 0); e(S, 0, S - S * f, 0); e(0, 0, 0, S * f); e(0, S, 0, S - S * f);
  return c;
}
/* sombra difusa de un rectángulo (contacto con el suelo y la pared) */
function softRect(W, H, inset, blur, alpha, radius) {
  const [c, x] = cv(W, H);
  x.shadowColor = `rgba(0,0,0,${alpha})`; x.shadowBlur = blur; x.shadowOffsetX = 4096;
  x.fillStyle = "#000"; rrect(x, inset - 4096, inset, W - inset * 2, H - inset * 2, radius); x.fill();
  return c;
}
function radialShadow(alpha) {
  const S = 128, [c, x] = cv(S, S), g = x.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2);
  g.addColorStop(0, `rgba(0,0,0,${alpha})`); g.addColorStop(0.55, `rgba(0,0,0,${alpha * 0.55})`); g.addColorStop(1, "rgba(0,0,0,0)");
  x.fillStyle = g; x.fillRect(0, 0, S, S); return c;
}
function gradientStrip(alpha) {
  const [c, x] = cv(4, 128), g = x.createLinearGradient(0, 0, 0, 128);
  g.addColorStop(0, `rgba(0,0,0,${alpha})`); g.addColorStop(1, "rgba(0,0,0,0)"); x.fillStyle = g; x.fillRect(0, 0, 4, 128); return c;
}
/* luz de la nevera abierta derramada sobre el suelo (mancha suave, aditiva) */
function lightPool() {
  /* un cono suave que sale de la puerta y se apaga antes de llegar a los bordes del plano */
  const S = 256, [c, x] = cv(S, S);
  x.shadowColor = "#fff"; x.shadowBlur = 34; x.shadowOffsetX = 4096; x.fillStyle = "#fff";
  x.beginPath(); x.moveTo(S * 0.3 - 4096, 10); x.lineTo(S * 0.7 - 4096, 10); x.lineTo(S * 0.86 - 4096, S * 0.78); x.lineTo(S * 0.14 - 4096, S * 0.78); x.closePath(); x.fill();
  x.shadowColor = "transparent"; x.globalCompositeOperation = "destination-in";
  const g = x.createLinearGradient(0, 0, 0, S); g.addColorStop(0, "rgba(0,0,0,1)"); g.addColorStop(0.2, "rgba(0,0,0,0.85)"); g.addColorStop(1, "rgba(0,0,0,0)");
  x.fillStyle = g; x.fillRect(0, 0, S, S); return c;
}
function slots(W, H, n, horizontal, base, hole) {
  const [c, x] = cv(W, H); x.fillStyle = base; x.fillRect(0, 0, W, H); x.fillStyle = hole;
  for (let i = 0; i < n; i++) {
    if (horizontal) { const h = H / n; rrect(x, W * 0.03, i * h + h * 0.28, W * 0.94, h * 0.44, h * 0.2); }
    else { const w = W / n; rrect(x, i * w + w * 0.3, H * 0.2, w * 0.4, H * 0.6, w * 0.18); }
    x.fill();
  }
  return c;
}
function wheat(x, X, Y, rot, s, col) {
  x.save(); x.translate(X, Y); x.rotate(rot); x.scale(s, s); x.strokeStyle = col; x.fillStyle = col; x.lineWidth = 3; x.lineCap = "round";
  x.beginPath(); x.moveTo(0, 60); x.quadraticCurveTo(2, 0, 0, -70); x.stroke();
  for (let i = 0; i < 6; i++) for (const d of [-1, 1]) { x.beginPath(); x.ellipse(d * 7, -60 + i * 15, 5.5, 11, d * 0.5, 0, TAU); x.fill(); }
  x.restore();
}
function cerealFront() {
  const W = 512, H = 728, [c, x] = cv(W, H), r = rng(31);
  let g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, "#7d4328"); g.addColorStop(0.55, "#5d301c"); g.addColorStop(1, "#3e1e12");
  x.fillStyle = g; x.fillRect(0, 0, W, H);
  g = x.createRadialGradient(W * 0.5, H * 0.64, 20, W * 0.5, H * 0.64, W * 0.66); g.addColorStop(0, "rgba(255,190,110,0.42)"); g.addColorStop(1, "rgba(255,190,110,0)");
  x.fillStyle = g; x.fillRect(0, 0, W, H);
  /* franja superior: el espacio de la marca, sin texto */
  x.fillStyle = "#f2e2c0"; x.beginPath(); x.moveTo(0, 0); x.lineTo(W, 0); x.lineTo(W, 128); x.bezierCurveTo(W * 0.72, 178, W * 0.32, 96, 0, 156); x.closePath(); x.fill();
  x.fillStyle = "#e0772b"; x.beginPath(); x.arc(92, 74, 48, 0, TAU); x.fill();
  x.strokeStyle = "#fff1d6"; x.lineWidth = 5; x.beginPath(); x.arc(92, 74, 38, 0, TAU); x.stroke();
  wheat(x, 92, 80, 0, 0.42, "#fff1d6");
  x.fillStyle = "#5d301c"; rrect(x, 172, 46, 252, 28, 14); x.fill(); x.globalAlpha = 0.5; rrect(x, 172, 86, 168, 14, 7); x.fill(); x.globalAlpha = 1;
  wheat(x, 54, 600, -0.22, 1.25, "#e8b45a"); wheat(x, W - 54, 600, 0.22, 1.25, "#e8b45a");
  /* cuenco con leche y cereales de cacao */
  const cx = W * 0.5, cy = H * 0.68;
  x.fillStyle = "rgba(0,0,0,0.28)"; x.beginPath(); x.ellipse(cx, cy + 128, 170, 22, 0, 0, TAU); x.fill();
  g = x.createLinearGradient(cx - 170, 0, cx + 170, 0); g.addColorStop(0, "#d9d4cc"); g.addColorStop(0.35, "#ffffff"); g.addColorStop(1, "#c9c3b9");
  x.fillStyle = g; x.beginPath(); x.moveTo(cx - 176, cy); x.bezierCurveTo(cx - 170, cy + 120, cx - 90, cy + 140, cx, cy + 140); x.bezierCurveTo(cx + 90, cy + 140, cx + 170, cy + 120, cx + 176, cy); x.closePath(); x.fill();
  x.fillStyle = "#f6efe2"; x.beginPath(); x.ellipse(cx, cy, 176, 44, 0, 0, TAU); x.fill();
  x.fillStyle = "#fbf7ef"; x.beginPath(); x.ellipse(cx, cy + 4, 162, 36, 0, 0, TAU); x.fill();
  for (let i = 0; i < 70; i++) {
    const a = r() * TAU, d = Math.sqrt(r()), px = cx + Math.cos(a) * d * 150, py = cy - 6 + Math.sin(a) * d * 30 - (1 - d) * 52 * r();
    const rr = 11 + r() * 9, tone = ["#4a2314", "#5c2c18", "#3a1b0f", "#6b3720"][(r() * 4) | 0];
    x.fillStyle = tone; x.beginPath(); x.ellipse(px, py, rr * 1.1, rr * 0.8, r() * TAU, 0, TAU); x.fill();
    x.fillStyle = "rgba(255,220,180,0.28)"; x.beginPath(); x.ellipse(px - rr * 0.3, py - rr * 0.3, rr * 0.4, rr * 0.22, -0.6, 0, TAU); x.fill();
  }
  for (let i = 0; i < 9; i++) { x.fillStyle = "#fbf7ef"; x.beginPath(); x.arc(cx - 150 + r() * 300, cy - 52 - r() * 40, 3 + r() * 6, 0, TAU); x.fill(); }
  /* pegatina verde de «completado» (solo demostración visual, sin texto): verde hoja de la marca (--leaf en claro) */
  x.save(); x.shadowColor = "rgba(0,0,0,0.35)"; x.shadowBlur = 8; x.shadowOffsetY = 3;
  x.fillStyle = "#1E7A4C"; x.beginPath(); x.arc(W - 80, 236, 50, 0, TAU); x.fill(); x.restore();
  x.strokeStyle = "#ffffff"; x.lineWidth = 11; x.lineCap = "round"; x.lineJoin = "round";
  x.beginPath(); x.moveTo(W - 101, 237); x.lineTo(W - 86, 253); x.lineTo(W - 57, 219); x.stroke();
  return c;
}
function cerealSide(img) {
  const W = 200, H = 794, [c, x] = cv(W, H);
  const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, "#6e3a22"); g.addColorStop(1, "#3e1e12"); x.fillStyle = g; x.fillRect(0, 0, W, H);
  x.fillStyle = "#f2e2c0"; x.fillRect(0, 0, W, 64);
  if (img) { const w = W - 18, h = w * img.height / img.width; x.drawImage(img, 9, (H - h) / 2 + 30, w, h); }
  return c;
}
function cerealPlain(top) {
  const W = 256, H = 256, [c, x] = cv(W, H);
  x.fillStyle = top ? "#6a3820" : "#4d2717"; x.fillRect(0, 0, W, H);
  if (top) { x.strokeStyle = "rgba(0,0,0,0.25)"; x.lineWidth = 3; x.beginPath(); x.moveTo(0, H / 2); x.lineTo(W, H / 2); x.stroke(); }
  else { x.fillStyle = "#f2e2c0"; x.fillRect(0, 0, W, 22); }
  return c;
}
function yogurtLabel(logo) {
  const W = 1024, H = 256, [c, x] = cv(W, H);
  x.fillStyle = "#fbfaf6"; x.fillRect(0, 0, W, H);
  const g = x.createLinearGradient(0, H * 0.55, 0, H); g.addColorStop(0, "#63acd9"); g.addColorStop(1, "#1d5a97");
  x.fillStyle = g; x.beginPath(); x.moveTo(0, H * 0.66);
  for (let i = 0; i <= 32; i++) x.lineTo(i / 32 * W, H * 0.66 + Math.sin(i / 32 * TAU * 3) * 9);
  x.lineTo(W, H); x.lineTo(0, H); x.closePath(); x.fill();
  x.fillStyle = "#e7f1f8"; for (let i = 0; i < 3; i++) { x.beginPath(); x.ellipse(W * (0.18 + i * 0.32), H * 0.33, 58, 26, 0, 0, TAU); x.fill(); }
  x.fillStyle = "#1d5a97"; rrect(x, W * 0.5 - 92, 26, 184, 22, 11); x.fill();
  if (logo) { const lh = 74, lw = lh * logo.width / logo.height; x.fillStyle = "#fbfaf6"; rrect(x, W * 0.5 - lw / 2 - 8, H * 0.62 - lh - 18, lw + 16, lh + 12, 10); x.fill(); x.drawImage(logo, W * 0.5 - lw / 2, H * 0.62 - lh - 12, lw, lh); }
  return c;
}
function foilLid() {
  const S = 256, [c, x] = cv(S, S);
  x.fillStyle = "#e9edf0"; x.fillRect(0, 0, S, S);
  x.strokeStyle = "#2a6fae"; x.lineWidth = 16; x.beginPath(); x.arc(S / 2, S / 2, S * 0.36, 0, TAU); x.stroke();
  x.fillStyle = "#2a6fae"; x.beginPath(); x.arc(S / 2, S / 2, S * 0.12, 0, TAU); x.fill();
  return c;
}
function canLabel() {
  const W = 512, H = 256, [c, x] = cv(W, H), r = rng(41);
  const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, "#d4141e"); g.addColorStop(1, "#8f0c13"); x.fillStyle = g; x.fillRect(0, 0, W, H);
  x.fillStyle = "#fff4ea"; x.beginPath(); x.moveTo(0, H * 0.62);
  x.bezierCurveTo(W * 0.22, H * 0.4, W * 0.48, H * 0.82, W * 0.74, H * 0.56); x.bezierCurveTo(W * 0.86, H * 0.46, W, H * 0.6, W, H * 0.6);
  x.lineTo(W, H * 0.7); x.bezierCurveTo(W * 0.82, H * 0.62, W * 0.55, H * 0.96, W * 0.26, H * 0.64); x.bezierCurveTo(W * 0.12, H * 0.52, 0, H * 0.72, 0, H * 0.72); x.closePath(); x.fill();
  for (let i = 0; i < 46; i++) { x.globalAlpha = 0.25 + r() * 0.4; x.strokeStyle = "#ffe6e6"; x.lineWidth = 2; x.beginPath(); x.arc(r() * W, r() * H * 0.46, 3 + r() * 9, 0, TAU); x.stroke(); }
  x.globalAlpha = 1; x.fillStyle = "#fff4ea"; rrect(x, W * 0.5 - 60, H * 0.2, 120, 20, 10); x.fill();
  return c;
}
function chickpeaArt(x, X, Y, R) {
  const g = x.createRadialGradient(X - R * 0.35, Y - R * 0.35, R * 0.1, X, Y, R); g.addColorStop(0, "#f1d9a6"); g.addColorStop(1, "#c79a55");
  x.fillStyle = g; x.beginPath(); x.arc(X, Y, R, 0, TAU); x.fill();
  x.strokeStyle = "rgba(120,80,30,0.5)"; x.lineWidth = 2; x.beginPath(); x.arc(X + R * 0.35, Y - R * 0.2, R * 0.5, -1.2, 0.6); x.stroke();
}
function jarLabel() {
  const W = 512, H = 200, [c, x] = cv(W, H), r = rng(51);
  x.fillStyle = "#cfae7f"; x.fillRect(0, 0, W, H);
  for (let i = 0; i < 1100; i++) { x.globalAlpha = 0.09; x.fillStyle = r() < 0.5 ? "#8a6a3f" : "#f1e3c6"; x.fillRect(r() * W, r() * H, 1 + r() * 7, 1); }
  x.globalAlpha = 1; x.fillStyle = "#2f5d3a"; x.fillRect(0, 0, W, 16); x.fillRect(0, H - 16, W, 16);
  x.fillStyle = "#f5ecd9"; x.beginPath(); x.ellipse(W / 2, H / 2, 122, 62, 0, 0, TAU); x.fill();
  for (const [dx, dy] of [[-44, 10], [-10, -14], [24, 10], [-22, 28], [12, 30], [48, -8], [-50, -16]]) chickpeaArt(x, W / 2 + dx, H / 2 + dy, 17);
  x.fillStyle = "#3f7a3d"; x.beginPath(); x.ellipse(W / 2 + 78, H / 2 - 30, 20, 8, -0.6, 0, TAU); x.fill();
  return c;
}
function steakTop() {
  const S = 512, [c, x] = cv(S, S), r = rng(61);
  let g = x.createRadialGradient(S * 0.46, S * 0.52, 30, S * 0.5, S * 0.5, S * 0.64); g.addColorStop(0, "#a8343a"); g.addColorStop(0.7, "#8c262d"); g.addColorStop(1, "#6e1a20");
  x.fillStyle = g; x.fillRect(0, 0, S, S); x.lineCap = "round";
  for (let i = 0; i < 70; i++) {
    x.strokeStyle = `rgba(246,228,220,${0.35 + r() * 0.45})`; x.lineWidth = 1.5 + r() * 5;
    const x0 = r() * S, y0 = S * 0.18 + r() * S * 0.82, a = r() * TAU, l = 30 + r() * 130, j = () => (r() - 0.5) * 44;
    x.beginPath(); x.moveTo(x0, y0); x.bezierCurveTo(x0 + Math.cos(a) * l * 0.4 + j(), y0 + Math.sin(a) * l * 0.4 + j(), x0 + Math.cos(a) * l * 0.7 + j(), y0 + Math.sin(a) * l * 0.7 + j(), x0 + Math.cos(a) * l, y0 + Math.sin(a) * l); x.stroke();
  }
  for (let i = 0; i < 700; i++) { x.strokeStyle = `rgba(70,0,8,${0.05 + r() * 0.08})`; x.lineWidth = 1; const y = r() * S, x0 = r() * S; x.beginPath(); x.moveTo(x0, y); x.lineTo(x0 + 10 + r() * 30, y + (r() - 0.5) * 4); x.stroke(); }
  g = x.createLinearGradient(0, 0, 0, S * 0.17); g.addColorStop(0, "#f4e8d2"); g.addColorStop(0.72, "#ead6b6"); g.addColorStop(1, "rgba(234,214,182,0)");
  x.fillStyle = g; x.fillRect(0, 0, S, S * 0.17);
  return c;
}
function juiceCarton() {
  const W = 256, H = 512, [c, x] = cv(W, H);
  const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, "#ffb02e"); g.addColorStop(1, "#f07c12"); x.fillStyle = g; x.fillRect(0, 0, W, H);
  x.fillStyle = "#fff7ea"; x.fillRect(0, H * 0.12, W, H * 0.1);
  const cx = W * 0.5, cy = H * 0.6, R = 82;
  x.fillStyle = "#fff3dc"; x.beginPath(); x.arc(cx, cy, R, 0, TAU); x.fill();
  x.fillStyle = "#ff9a1f"; x.beginPath(); x.arc(cx, cy, R * 0.86, 0, TAU); x.fill();
  x.strokeStyle = "#fff3dc"; x.lineWidth = 5; for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; x.beginPath(); x.moveTo(cx, cy); x.lineTo(cx + Math.cos(a) * R * 0.86, cy + Math.sin(a) * R * 0.86); x.stroke(); }
  x.fillStyle = "#3f8a3a"; x.beginPath(); x.ellipse(cx + 54, cy - 86, 30, 12, -0.5, 0, TAU); x.fill();
  return c;
}
function appleSkin(base, streak, seed) {
  const W = 256, H = 128, [c, x] = cv(W, H), r = rng(seed);
  x.fillStyle = base; x.fillRect(0, 0, W, H);
  for (let i = 0; i < 140; i++) { x.globalAlpha = 0.12 + r() * 0.2; x.strokeStyle = streak; x.lineWidth = 1 + r() * 3; const px = r() * W; x.beginPath(); x.moveTo(px, 0); x.quadraticCurveTo(px + (r() - 0.5) * 20, H / 2, px + (r() - 0.5) * 10, H); x.stroke(); }
  x.globalAlpha = 1; return c;
}
/* piel con poros (naranja, limón): manchas finas sobre el color base */
function peel(base, dark, light, seed) {
  const S = 256, [c, x] = cv(S, S), r = rng(seed);
  x.fillStyle = base; x.fillRect(0, 0, S, S);
  for (let i = 0; i < 2600; i++) { x.globalAlpha = 0.18; x.fillStyle = r() < 0.5 ? dark : light; x.beginPath(); x.arc(r() * S, r() * S, 0.6 + r() * 1.4, 0, TAU); x.fill(); }
  x.globalAlpha = 1; return c;
}
/* masa del donut: tostada, con la franja clara del ecuador (por donde flotó en el aceite) */
function doughBand() {
  const [c, x] = cv(8, 256), g = x.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0, "#ecc995"); g.addColorStop(0.08, "#c98a45"); g.addColorStop(0.2, "#a8642a"); g.addColorStop(0.5, "#b8783a"); g.addColorStop(0.8, "#a8642a"); g.addColorStop(0.92, "#c98a45"); g.addColorStop(1, "#ecc995");
  x.fillStyle = g; x.fillRect(0, 0, 8, 256); return c;
}
function gingham() {
  const S = 128, [c, x] = cv(S, S); x.fillStyle = "#fbf6f0"; x.fillRect(0, 0, S, S); x.fillStyle = "rgba(190,24,36,0.55)";
  for (let i = 0; i < 8; i += 2) { x.fillRect(i * 16, 0, 16, S); x.fillRect(0, i * 16, S, 16); }
  return c;
}

/* ======================= la escena ======================= */
async function createApp(tierName, imgs) {
  const Q = { ...QUALITY[tierName] };
  const ac = new AbortController(), on = (t, ev, fn, opt) => t.addEventListener(ev, fn, { ...(opt || {}), signal: ac.signal });
  const post = Q.post && !!EffectComposer;
  const canvas = document.createElement("canvas");
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !post, alpha: false, stencil: false, powerPreference: tierName === "alta" ? "high-performance" : "default" });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.shadowMap.autoUpdate = false;
  sceneBox.appendChild(canvas);
  const aniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(CAMARA.fov, 1, 0.05, 40);
  let disposed = false;

  const tex = (c, { color = true, rep, wrap = true } = {}) => {
    const t = new THREE.CanvasTexture(c);
    if (color) t.colorSpace = THREE.SRGBColorSpace;
    if (wrap) t.wrapS = t.wrapT = THREE.RepeatWrapping;
    if (rep) t.repeat.set(rep[0], rep[1]);
    t.anisotropy = aniso; return t;
  };
  const T = {
    brushV: tex(brushed(true, 11), { color: false, rep: [2.6, 1] }),
    brushH: tex(brushed(false, 12), { color: false, rep: [1, 2.6] }),
    floor: tex(smoothNoise(512, 6, 21, 214, 255, 4), { rep: [4, 4] }),
    plaster: tex(smoothNoise(256, 16, 23, 236, 255, 3), { rep: [6, 3] }),
    ao: tex(aoPanel(), { wrap: false }),
    contact: tex(softRect(256, 256, 30, 24, 0.82, 10), { wrap: false }),
    wallAO: tex(softRect(256, 256, 36, 34, 0.5, 14), { wrap: false }),
    blob: tex(radialShadow(0.55), { wrap: false }),
    corner: tex(gradientStrip(0.3), { wrap: false }),
    pool: tex(lightPool(), { wrap: false }),
    grille: tex(slots(512, 64, 44, false, "#2b2d2f", "#060707"), { wrap: false }),
    vent: tex(slots(256, 64, 5, true, "#dfe2e4", "#30353a"), { wrap: false }),
    cerealFront: tex(cerealFront(), { wrap: false }),
    cerealSide: tex(cerealSide(imgs.tabla), { wrap: false }),
    cerealBack: tex(cerealPlain(false), { wrap: false }),
    cerealTop: tex(cerealPlain(true), { wrap: false }),
    yogurt: tex(yogurtLabel(imgs.nutri)),
    foil: tex(foilLid(), { wrap: false }),
    can: tex(canLabel()),
    jar: tex(jarLabel(), { wrap: false }),
    steak: tex(steakTop(), { wrap: false }),
    juice: tex(juiceCarton(), { wrap: false }),
    appleRed: tex(appleSkin("#b8212b", "#f3c24a", 3)),
    appleGreen: tex(appleSkin("#9cc23f", "#e9e36a", 4)),
    orange: tex(peel("#ef8a1c", "#c96a0e", "#ffb24d", 5), { rep: [2, 2] }),
    lemon: tex(peel("#f2cf2a", "#d6ab12", "#fff08a", 6), { rep: [2, 2] }),
    dough: tex(doughBand(), { wrap: false }),
    gingham: tex(gingham(), { rep: [3, 3] }),
  };
  T.yogurt.offset.x = 0.5; T.can.offset.x = 0.5;   /* el dibujo centrado mira al frente */
  await nextFrame();

  /* ---------- materiales: pocos tipos distintos (cada combinación es un sombreador que compilar) ---------- */
  const mats = new Set(), studioMats = new Set();
  const reg = m => { if (m.envMapIntensity !== undefined) { m.userData.env = m.envMapIntensity; mats.add(m); } return m; };
  const S = o => reg(new THREE.MeshStandardMaterial(o));
  /* cristal: con transmisión (refracta lo de detrás) en calidad alta; translúcido en las demás. Si la escena va lenta,
     el regulador lo pasa a translúcido sobre la marcha (glassToFake). */
  const glass = ({ rough = 0.035, tint = 0xe6f2ec, thick = 0.004, att = 0.35, env = 0.6, opacity = 0.18 } = {}) => {
    const m = Q.glass
      ? reg(new THREE.MeshPhysicalMaterial({ color: 0xffffff, metalness: 0, roughness: rough, transmission: 1, thickness: thick, ior: 1.5, attenuationColor: new THREE.Color(tint), attenuationDistance: att, envMapIntensity: env }))
      : S({ color: tint, metalness: 0, roughness: rough, transparent: true, opacity, envMapIntensity: env, depthWrite: false });
    m.userData.fake = { tint, opacity }; return m;
  };
  const glassToFake = () => {
    for (const m of mats) if (m.transmission > 0) { m.transmission = 0; m.color.set(m.userData.fake.tint); m.transparent = true; m.opacity = m.userData.fake.opacity; m.depthWrite = false; m.needsUpdate = true; }
  };
  /* acero grafito cepillado con capa protectora (el único material físico opaco) */
  /* (el mapa multiplica la rugosidad: 0.48 × ~0.59 ≈ 0.28 de media, con vetas finas) */
  const steel = map => { const m = reg(new THREE.MeshPhysicalMaterial({ color: 0x7b8088, metalness: 1, roughness: 0.48, roughnessMap: map, anisotropy: 0.35, clearcoat: 0.35, clearcoatRoughness: 0.2, envMapIntensity: 1 })); studioMats.add(m); return m; };
  const M = {
    steelV: steel(T.brushV), steelH: steel(T.brushH),
    paint: S({ color: 0x4d5258, metalness: 0.5, roughness: 0.4, envMapIntensity: 1 }),
    pocket: S({ color: 0x141517, metalness: 0.3, roughness: 0.6 }),
    gap: S({ color: 0x0a0b0c, roughness: 0.92 }),
    gasket: S({ color: 0x4a4e52, roughness: 0.9, envMapIntensity: 0.4 }),
    grille: S({ color: 0xffffff, map: T.grille, roughness: 0.66, metalness: 0.15 }),
    liner: S({ color: 0xf3f4f1, map: T.ao, roughness: 0.28, envMapIntensity: 0.32 }),
    linerDoor: S({ color: 0xf1f2ef, roughness: 0.3, envMapIntensity: 0.36 }),
    alu: S({ color: 0xc8ccce, metalness: 0.75, roughness: 0.48, envMapIntensity: 0.42 }),
    vent: S({ color: 0xffffff, map: T.vent, roughness: 0.5, metalness: 0.5, envMapIntensity: 0.4 }),
    trim: S({ color: 0xd6d9dc, metalness: 1, roughness: 0.24, envMapIntensity: 0.7 }),
    white: S({ color: 0xf4f4f1, roughness: 0.32, envMapIntensity: 0.4 }),
    glass: glass({}),
    crisper: glass({ rough: 0.24, tint: 0xf1f7fa, thick: 0.003, att: 1.2, opacity: 0.3 }),
    bin: glass({ rough: 0.06, tint: 0xeaf5f8, thick: 0.002, att: 1, opacity: 0.16 }),
    led: S({ color: 0xffffff, emissive: 0xf0f6ff, emissiveIntensity: 0, roughness: 0.4, envMapIntensity: 0.3 }),
    floor: S({ color: 0xd3cbbe, map: T.floor, roughness: 0.62, envMapIntensity: 0.55 }),
    wall: S({ color: 0xe8e3da, map: T.plaster, roughness: 0.95, envMapIntensity: 0.5 }),
  };
  studioMats.add(M.paint); studioMats.add(M.pocket);
  const decal = (map, opacity = 1, additive = false) => new THREE.MeshBasicMaterial({ map, color: additive ? 0xffffff : 0x000000, transparent: true, opacity, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending, toneMapped: !additive });
  /* envases y alimentos-recurso (se iluminan al pasar el cursor) */
  const F = {
    cerealFront: S({ map: T.cerealFront, roughness: 0.42, envMapIntensity: 0.5 }),
    cerealSide: S({ map: T.cerealSide, roughness: 0.45, envMapIntensity: 0.5 }),
    cerealBack: S({ map: T.cerealBack, roughness: 0.48, envMapIntensity: 0.5 }),
    cerealTop: S({ map: T.cerealTop, roughness: 0.48, envMapIntensity: 0.5 }),
    yogurt: S({ map: T.yogurt, roughness: 0.3, envMapIntensity: 0.55 }),
    pp: S({ color: 0xf7f6f2, roughness: 0.28, envMapIntensity: 0.5 }),
    foil: S({ color: 0xffffff, map: T.foil, metalness: 0.85, roughness: 0.3, envMapIntensity: 0.7 }),
    tray: S({ color: 0x1c1c1e, roughness: 0.25, envMapIntensity: 0.6 }),
    pad: S({ color: 0xf0eee8, roughness: 0.95 }),
    steak: S({ map: T.steak, roughness: 0.3, envMapIntensity: 0.5 }),
    steakSide: S({ color: 0x7c2026, roughness: 0.34, envMapIntensity: 0.45 }),
    fat: S({ color: 0xeedfc5, roughness: 0.38, envMapIntensity: 0.45 }),
    film: S({ color: 0xffffff, roughness: 0.06, transparent: true, opacity: 0.14, depthWrite: false, envMapIntensity: 1 }),
    jarGlass: glass({ rough: 0.02, tint: 0xf2f7f2, thick: 0.006, att: 0.8, env: 0.7, opacity: 0.14 }),
    chickpea: S({ color: 0xffffff, roughness: 0.5, envMapIntensity: 0.45 }),
    brine: S({ color: 0xe9d7a2, roughness: 0.12, transparent: true, opacity: 0.3, depthWrite: false, envMapIntensity: 0.4 }),
    lid: S({ color: 0xc9a24d, metalness: 1, roughness: 0.3, envMapIntensity: 0.75 }),
    jarLabel: S({ map: T.jar, roughness: 0.85, envMapIntensity: 0.3 }),
    dough: S({ map: T.dough, roughness: 0.78, envMapIntensity: 0.4 }),
    glaze: S({ color: 0x3b1d12, roughness: 0.16, envMapIntensity: 0.7 }),
    sprinkle: S({ color: 0xffffff, roughness: 0.45, envMapIntensity: 0.4 }),
    can: S({ map: T.can, metalness: 0.7, roughness: 0.22, envMapIntensity: 0.85 }),
    alu: S({ color: 0xd7dadc, metalness: 1, roughness: 0.22, envMapIntensity: 0.85 }),
  };
  /* relleno sin rótulo */
  const R = {
    egg: S({ color: 0xefe5d6, roughness: 0.6, envMapIntensity: 0.4 }),
    pulp: S({ color: 0xc3bbad, roughness: 1, envMapIntensity: 0.3 }),
    ceramic: S({ color: 0xf6f4ef, roughness: 0.14, envMapIntensity: 0.6 }),
    orange: S({ map: T.orange, roughness: 0.5, envMapIntensity: 0.45 }),
    lemon: S({ map: T.lemon, roughness: 0.46, envMapIntensity: 0.45 }),
    appleRed: S({ map: T.appleRed, roughness: 0.3, envMapIntensity: 0.55 }),
    appleGreen: S({ map: T.appleGreen, roughness: 0.32, envMapIntensity: 0.55 }),
    stem: S({ color: 0x5a3b22, roughness: 0.8 }),
    lettuce: S({ color: 0x8cc256, roughness: 0.55, envMapIntensity: 0.4 }),
    pepperRed: S({ color: 0xc4121b, roughness: 0.18, envMapIntensity: 0.65 }),
    pepperYellow: S({ color: 0xf0b40a, roughness: 0.18, envMapIntensity: 0.65 }),
    greenStem: S({ color: 0x3f7f2e, roughness: 0.6 }),
    carrot: S({ color: 0xe8701c, roughness: 0.5, envMapIntensity: 0.4 }),
    broccoli: S({ color: 0xffffff, roughness: 0.85, envMapIntensity: 0.3 }),
    tomato: S({ color: 0xd8301e, roughness: 0.16, envMapIntensity: 0.65 }),
    milk: S({ color: 0xfbfaf5, roughness: 0.35, envMapIntensity: 0.4 }),
    capBlue: S({ color: 0x2c6ccc, roughness: 0.3, envMapIntensity: 0.5 }),
    capWhite: S({ color: 0xf5f5f2, roughness: 0.3, envMapIntensity: 0.5 }),
    juice: S({ map: T.juice, roughness: 0.38, envMapIntensity: 0.5 }),
    juiceTop: S({ color: 0xffa424, roughness: 0.42, envMapIntensity: 0.5 }),
    ketchup: S({ color: 0xb3141a, roughness: 0.18, envMapIntensity: 0.65 }),
    mustard: S({ color: 0xe2b21c, roughness: 0.2, envMapIntensity: 0.65 }),
    jam: S({ color: 0x5c0d18, roughness: 0.14, envMapIntensity: 0.65 }),
    gingham: S({ map: T.gingham, roughness: 0.8 }),
    olives: S({ color: 0x6f7d2c, roughness: 0.3, envMapIntensity: 0.6 }),
    lidGreen: S({ color: 0x2f5d3a, metalness: 0.6, roughness: 0.35, envMapIntensity: 0.6 }),
    stew: S({ color: 0x8f5226, roughness: 0.5, envMapIntensity: 0.4 }),
    lidGrey: S({ color: 0x7f8b94, roughness: 0.38, envMapIntensity: 0.5 }),
    butter: S({ color: 0xe9c25c, metalness: 0.55, roughness: 0.34, envMapIntensity: 0.6 }),
    water: glass({ rough: 0.03, tint: 0xb9d8ef, thick: 0.03, att: 0.9, env: 0.8, opacity: 0.26 }),
    bottleGlass: glass({ rough: 0.02, tint: 0xf3f8f4, thick: 0.004, att: 1, env: 0.7, opacity: 0.14 }),
  };
  const heroGlow = new THREE.Color(0xfff2e2);
  for (const m of Object.values(F)) if (!m.transmission && !m.transparent) { m.emissive = heroGlow.clone(); m.emissiveIntensity = 0; }

  /* ---------- geometría ---------- */
  const rbox = (w, h, d, r = 0.004, seg = 2) => new RoundedBoxGeometry(w, h, d, seg, r);
  /* solo la sala recibe la sombra de la ventana (el resto no paga el filtro de sombra en cada píxel) */
  const mesh = (geo, mat, x = 0, y = 0, z = 0, parent = null, { cast = true, receive = false } = {}) => {
    const o = new THREE.Mesh(geo, mat); o.position.set(x, y, z); o.castShadow = cast; o.receiveShadow = receive;
    if (parent) parent.add(o); return o;
  };
  const merge = list => { const gs = list.map(([w, h, d, x, y, z, r = 0.0015]) => rbox(w, h, d, r, 2).translate(x, y, z)); const g = BGU.mergeGeometries(gs); gs.forEach(q => q.dispose()); return g; };
  const lathe = (pts, segs = 40, n = 32) => {
    const c = new THREE.SplineCurve(pts.map(([x, y]) => new THREE.Vector2(x, y)));
    return new THREE.LatheGeometry(c.getPoints(n).map(p => new THREE.Vector2(Math.max(0, p.x), p.y)), segs);
  };
  /* polígono con esquinas redondeadas (silueta frontal de puertas y cajones) */
  function roundedPoly(pts, rc) {
    const s = new THREE.Shape(), n = pts.length;
    for (let i = 0; i < n; i++) {
      const p0 = pts[(i - 1 + n) % n], p1 = pts[i], p2 = pts[(i + 1) % n];
      const d0 = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]), d2 = Math.hypot(p2[0] - p1[0], p2[1] - p1[1]), k = Math.min(rc, d0 / 2.2, d2 / 2.2);
      const a = [p1[0] + (p0[0] - p1[0]) / d0 * k, p1[1] + (p0[1] - p1[1]) / d0 * k], b = [p1[0] + (p2[0] - p1[0]) / d2 * k, p1[1] + (p2[1] - p1[1]) / d2 * k];
      if (i === 0) s.moveTo(a[0], a[1]); else s.lineTo(a[0], a[1]);
      s.quadraticCurveTo(p1[0], p1[1], b[0], b[1]);
    }
    s.closePath(); return s;
  }
  /* frente de puerta o cajón en una sola pieza: canto redondeado y el rebaje del asa, sin juntas a la vista.
     (x de 0 a w, y de 0 a h, z de 0 a d; el bisel crece r hacia fuera, por eso la silueta se dibuja r hacia dentro) */
  function frontGeo(w, h, d, notch) {
    const r = NEV.R, nd = NEV.ASA_FONDO;
    let pts;
    if (notch.side === "x") { const [a, b] = notch.range; pts = [[r, r], [w - r, r], [w - r, a - r], [w - nd - r, a - r], [w - nd - r, b + r], [w - r, b + r], [w - r, h - r], [r, h - r]]; }
    else { const [a, b] = notch.range; pts = [[r, r], [w - r, r], [w - r, h - r], [b + r, h - r], [b + r, h - nd - r], [a - r, h - nd - r], [a - r, h - r], [r, h - r]]; }
    const g = new THREE.ExtrudeGeometry(roundedPoly(pts, 0.005), { depth: d - 2 * r, bevelEnabled: true, bevelThickness: r, bevelSize: r, bevelSegments: 5, curveSegments: 4 });
    g.translate(0, 0, r);
    /* bisel suave, pero las caras planas con su normal exacta: en un metal, cualquier desviación se ve como un reflejo torcido */
    BGU.toCreasedNormals(g, 0.7);
    const lid = g.groups.find(q => q.materialIndex === 0), n = g.attributes.normal, p = g.attributes.position;
    if (lid) for (let i = lid.start; i < lid.start + lid.count; i++) n.setXYZ(i, 0, 0, p.getZ(i) > d / 2 ? 1 : -1);
    return g;
  }
  function blob(amp, freq, seed, detail, shape) {
    let g = new THREE.IcosahedronGeometry(1, detail);
    g.deleteAttribute("uv"); g.deleteAttribute("normal"); g = BGU.mergeVertices(g);
    const p = g.attributes.position, v = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i); v.multiplyScalar(1 + amp * (fbm(v.x * freq + seed, v.y * freq + seed * 1.7, v.z * freq + seed * 0.3) - 0.5) * 2);
      if (shape) shape(v); p.setXYZ(i, v.x, v.y, v.z);
    }
    g.computeVertexNormals(); return g;
  }
  const G = {
    sph: new THREE.SphereGeometry(1, 22, 16),
    egg: lathe([[0, 0], [0.012, 0.0015], [0.0195, 0.008], [0.022, 0.02], [0.0205, 0.034], [0.015, 0.047], [0.008, 0.054], [0, 0.0565]], 28, 24),
    apple: lathe([[0, 0.008], [0.012, 0.002], [0.028, 0.006], [0.036, 0.022], [0.0372, 0.04], [0.032, 0.058], [0.02, 0.067], [0.009, 0.063], [0, 0.059]], 36, 28),
    chick: blob(0.1, 3.2, 2, 1, v => { if (v.x > 0.55) { v.y *= 1 - (v.x - 0.55) * 0.9; v.z *= 1 - (v.x - 0.55) * 0.9; } }),
  };
  await nextFrame();

  /* ======================= sala ======================= */
  const room = new THREE.Group(); scene.add(room);
  let pool;
  {
    mesh(new THREE.PlaneGeometry(18, 14), M.floor, 0, 0, 0, room, { cast: false, receive: true }).rotation.x = -Math.PI / 2;
    mesh(new THREE.PlaneGeometry(18, 7), M.wall, 0, 3.5, NEV.PARED_Z, room, { cast: false, receive: true });
    mesh(new THREE.BoxGeometry(18, 0.07, 0.012), M.wall, 0, 0.035, NEV.PARED_Z + 0.006, room, { cast: false, receive: true });
    /* sombras de contacto: bajo la nevera, en la pared de detrás y en la esquina suelo-pared */
    const plane = (w, h, mat) => { const o = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat); room.add(o); return o; };
    const cs = plane(NEV.W + 0.2, NEV.D + NEV.DT + 0.2, decal(T.contact, 0.9)); cs.rotation.x = -Math.PI / 2; cs.position.set(0, 0.0012, (NEV.DT - NEV.D) / 2 - 0.01);
    const wa = plane(NEV.W + 0.36, NEV.H + 0.24, decal(T.wallAO, 0.5)); wa.position.set(0, NEV.H / 2, NEV.PARED_Z + 0.002);
    const cf = plane(18, 0.36, decal(T.corner, 1)); cf.rotation.x = -Math.PI / 2; cf.position.set(0, 0.0008, NEV.PARED_Z + 0.18);   /* oscuro junto a la pared */
    const cw = plane(18, 0.36, decal(T.corner, 0.8)); cw.position.set(0, 0.18, NEV.PARED_Z + 0.0015); cw.geometry.rotateZ(Math.PI);  /* oscuro junto al suelo */
    /* la luz de la nevera abierta sobre el suelo (se suma con la del foco que sale por la puerta) */
    pool = plane(1.7, 1.5, decal(T.pool, 0, true)); pool.rotation.x = -Math.PI / 2; pool.position.set(0, 0.0016, NEV.DT + 0.7);
  }

  /* ======================= nevera ======================= */
  const { W, H, D, DT, GAP } = NEV, I = NEV.HUECO;
  const fridge = new THREE.Group(); scene.add(fridge);
  const exterior = [];        /* lo que se puede pulsar con la nevera cerrada */
  const interior = new THREE.Group(); fridge.add(interior);   /* se oculta con la puerta cerrada (ahorra trabajo) */
  {
    /* carcasa: laterales pintados, techo y trasera */
    for (const s of [-1, 1]) exterior.push(mesh(rbox(0.026, H - 0.014, D, 0.005), M.paint, s * (W / 2 - 0.013), 0.014 + (H - 0.014) / 2, -D / 2, fridge));
    exterior.push(mesh(rbox(W - 0.05, 0.022, D - 0.012, 0.004), M.paint, 0, H - 0.011, -D / 2 - 0.004, fridge));
    mesh(new THREE.BoxGeometry(W - 0.03, H - 0.05, 0.012), M.gap, 0, H / 2, -D + 0.006, fridge);
    const fd = D - 0.02;
    mesh(new THREE.BoxGeometry(W - 0.052, NEV.PUERTA[0] - NEV.KICK, fd), M.gap, 0, (NEV.PUERTA[0] + NEV.KICK) / 2, -0.004 - fd / 2, fridge);
    /* marco alrededor del hueco (lo pisa la junta de la puerta) */
    const sw = W / 2 - 0.024 - I.x;
    for (const s of [-1, 1]) mesh(rbox(sw + 0.004, NEV.PUERTA[1] - NEV.PUERTA[0] - 0.026, 0.03, 0.004), M.paint, s * (I.x + sw / 2), (NEV.PUERTA[0] + NEV.PUERTA[1] - 0.026) / 2, -0.017, fridge);
    mesh(rbox(I.x * 2 + 0.01, H - 0.024 - I.y1, 0.03, 0.004), M.paint, 0, (I.y1 + H - 0.024) / 2, -0.017, fridge);
    mesh(rbox(I.x * 2 + 0.01, I.y0 - NEV.PUERTA[0], 0.03, 0.004), M.paint, 0, (I.y0 + NEV.PUERTA[0]) / 2, -0.017, fridge);
    /* zócalo con rejilla de ventilación */
    mesh(rbox(W - 0.06, NEV.KICK - 0.014, 0.012, 0.003), M.grille, 0, 0.014 + (NEV.KICK - 0.014) / 2, -0.05, fridge);

    /* cajones del congelador: frente cepillado en horizontal y el asa rebajada en el canto superior */
    const drawer = (y0, y1) => {
      const h = y1 - y0, dd = DT - 0.006, w = W - 0.004, pw = NEV.ASA_CAJON;
      const f = mesh(frontGeo(w, h, dd, { side: "y", range: [(w - pw) / 2, (w + pw) / 2] }), M.steelH, -w / 2, y0, 0.006, fridge);
      exterior.push(f);
      exterior.push(mesh(rbox(pw - 0.002, NEV.ASA_FONDO + 0.004, dd - 0.02, 0.003), M.pocket, 0, y1 - NEV.ASA_FONDO / 2 - 0.002, 0.006 + (dd - 0.02) / 2, fridge));
    };
    drawer(...NEV.CAJON_BAJO); drawer(...NEV.CAJON_MEDIO);

    /* interior: paredes blancas con sombra en las esquinas, panel trasero de aluminio, rejilla, guías */
    const iw = I.x * 2, ih = I.y1 - I.y0, idp = I.boca - I.fondo, iyc = (I.y0 + I.y1) / 2, izc = (I.boca + I.fondo) / 2;
    mesh(new THREE.BoxGeometry(iw, ih, 0.01), M.liner, 0, iyc, I.fondo - 0.005, interior, { cast: false });
    for (const s of [-1, 1]) mesh(new THREE.BoxGeometry(0.01, ih, idp), M.liner, s * (I.x + 0.005), iyc, izc, interior, { cast: false });
    mesh(new THREE.BoxGeometry(iw, 0.01, idp), M.liner, 0, I.y1 + 0.005, izc, interior, { cast: false });
    mesh(new THREE.BoxGeometry(iw, 0.01, idp), M.liner, 0, I.y0 - 0.005, izc, interior, { cast: false });
    mesh(rbox(iw - 0.05, ih - 0.07, 0.008, 0.003), M.alu, 0, iyc - 0.01, I.fondo + 0.005, interior, { cast: false });
    mesh(rbox(0.44, 0.034, 0.004, 0.002), M.vent, 0, I.y1 - 0.06, I.fondo + 0.0105, interior, { cast: false });
    const [bz0, bz1] = NEV.BALDA_Z, sd = bz1 - bz0, szc = (bz0 + bz1) / 2;
    for (const y of NEV.BALDAS) {
      for (const s of [-1, 1]) mesh(rbox(0.014, 0.01, sd, 0.003, 2), M.white, s * (I.x - 0.007), y - 0.012, szc, interior, { cast: false });
      mesh(new THREE.BoxGeometry(iw - 0.006, 0.005, sd - 0.01), M.glass, 0, y - 0.0025, szc - 0.002, interior, { cast: false });
      mesh(rbox(iw - 0.002, 0.017, 0.012, 0.004), M.trim, 0, y - 0.0065, bz1 + 0.003, interior, { cast: false });
      mesh(rbox(iw - 0.008, 0.012, 0.012, 0.004, 2), M.white, 0, y - 0.004, bz0 + 0.004, interior, { cast: false });
    }
    /* luz LED: barra en el techo y dos columnas en los laterales (solo se ven; la luz la dan los focos) */
    mesh(rbox(0.52, 0.007, 0.03, 0.003), M.led, 0, I.y1 - 0.004, I.boca - 0.055, interior, { cast: false });
    for (const s of [-1, 1]) mesh(rbox(0.007, 0.78, 0.022, 0.003), M.led, s * (I.x - 0.0035), iyc + 0.02, I.boca - 0.06, interior, { cast: false });
  }

  /* ---------- puertas (bisagra en el canto exterior) ---------- */
  const doors = [];
  const doorHit = [];
  function buildDoor(s) {               /* s = 1: puerta izquierda (crece hacia +x); s = −1: derecha (simétrica) */
    const pivot = new THREE.Group(); pivot.position.set(-s * W / 2, 0, 0); fridge.add(pivot);
    const wd = (W - GAP) / 2, [y0, y1] = NEV.PUERTA, DH = y1 - y0, yc = (y0 + y1) / 2, T0 = 0.014, dd = DT - T0, [g0, g1] = NEV.ASA, nd = NEV.ASA_FONDO, parts = [];
    const front = mesh(frontGeo(wd, DH, dd, { side: "x", range: [g0 - y0, g1 - y0] }), M.steelV, 0, y0, T0, pivot);
    front.scale.x = s; parts.push(front);
    /* fondo del rebaje del asa (2 cm hacia dentro) */
    parts.push(mesh(rbox(nd + 0.002, g1 - g0 + 0.006, dd - 0.022, 0.003), M.pocket, s * (wd - nd / 2 - 0.001), (g0 + g1) / 2, T0 + (dd - 0.022) / 2, pivot));
    /* travesaño abatible de la francesa (en la izquierda): se ve oscuro por la junta central */
    if (s > 0) mesh(rbox(0.044, DH - 0.12, 0.03, 0.004), M.pocket, wd - 0.026, yc, -0.017, pivot);
    /* cara interior: contrapuerta, junta y cestos */
    const inside = new THREE.Group(); pivot.add(inside);
    parts.push(mesh(rbox(wd - 0.022, DH - 0.022, T0, 0.004), M.linerDoor, s * wd / 2, yc, T0 / 2, inside));
    const gk = 0.017, gz = -0.002;
    mesh(merge([
      [wd - 0.03, gk, 0.012, s * wd / 2, y1 - 0.022, gz, 0.005], [wd - 0.03, gk, 0.012, s * wd / 2, y0 + 0.022, gz, 0.005],
      [gk, DH - 0.06, 0.012, s * 0.022, yc, gz, 0.005], [gk, DH - 0.06, 0.012, s * (wd - 0.022), yc, gz, 0.005],
    ]), M.gasket, 0, 0, 0, inside);
    parts.push(mesh(rbox(wd - 0.09, DH - 0.13, 0.012, 0.004), M.linerDoor, s * (wd / 2 + 0.004), yc, -0.005, inside));
    /* cestos transparentes con perfil plateado */
    const bins = [];
    for (const [by, bh] of [[0.79, 0.11], [1.1, 0.09], [1.42, 0.08]]) {
      const bw = wd - 0.11, bx = s * (0.045 + bw / 2), dep = 0.086;
      mesh(merge([
        [bw, bh, 0.004, bx, by + bh / 2, -dep], [0.004, bh, dep, bx - bw / 2, by + bh / 2, -dep / 2],
        [0.004, bh, dep, bx + bw / 2, by + bh / 2, -dep / 2], [bw, 0.004, dep, bx, by + 0.002, -dep / 2],
      ]), M.bin, 0, 0, 0, inside, { cast: false });
      mesh(rbox(bw + 0.008, 0.013, 0.009, 0.003), M.trim, bx, by + bh - 0.006, -dep - 0.002, inside, { cast: false });
      bins.push({ x: bx, y: by + 0.004, z: -dep / 2, w: bw });
    }
    parts.forEach(p => doorHit.push(p));
    exterior.push(parts[0], parts[1]);
    const d = { pivot, inside, s, bins, a: 0, v: 0, mode: "rest", contact: true, wait: 0, k: FISICA.k * (s > 0 ? 0.94 : 1) };
    doors.push(d); return d;
  }
  const doorL = buildDoor(1), doorR = buildDoor(-1);

  /* ======================= alimentos ======================= */
  const blobMat = decal(T.blob, 0.8);
  const shelfBlob = (parent, w, d, x, z) => { const b = new THREE.Mesh(new THREE.PlaneGeometry(w, d), blobMat); b.rotation.x = -Math.PI / 2; b.position.set(x, 0.0008, z); b.userData.decal = true; parent.add(b); return b; };
  const place = (o, x, y, z, ry = 0, parent = interior) => { o.position.set(x, y, z); o.rotation.y = ry; parent.add(o); return o; };
  const instanced = (geo, mat, n, fill) => {
    const im = new THREE.InstancedMesh(geo, mat, n), mt = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), sc = new THREE.Vector3(), col = new THREE.Color();
    for (let i = 0; i < n; i++) { fill(i, p, e, sc, col); q.setFromEuler(e); im.setMatrixAt(i, mt.compose(p, q, sc)); im.setColorAt(i, col); }
    im.castShadow = false; im.receiveShadow = false; return im;
  };

  /* 1. caja de cereales (etiquetado) */
  function cerealBox() {
    const g = new THREE.Group(), w = 0.19, h = 0.27, d = 0.068;
    mesh(new RoundedBoxGeometry(w, h, d, 2, 0.0022), [F.cerealSide, F.cerealBack, F.cerealTop, F.cerealBack, F.cerealFront, F.cerealBack], 0, h / 2, 0, g);
    shelfBlob(g, w * 1.35, d * 2.2, 0, 0.004);
    return g;
  }
  /* 2. pack de cuatro yogures (Nutri-Score) */
  function yogurtPack() {
    const g = new THREE.Group(), h = 0.066, rt = 0.0322, rb = 0.0272, sp = 0.0672;
    const wall = new THREE.CylinderGeometry(rt, rb, h, 48, 1, true), bottom = new THREE.CircleGeometry(rb, 32).rotateX(Math.PI / 2), lid = new THREE.CircleGeometry(rt + 0.0012, 48).rotateX(-Math.PI / 2);
    for (const [i, j] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
      const x = i * sp / 2, z = j * sp / 2;
      mesh(wall, F.yogurt, x, h / 2, z, g); mesh(bottom, F.pp, x, 0.0004, z, g, { cast: false });
      mesh(lid, F.foil, x, h + 0.0034, z, g, { cast: false }).rotation.y = i * 0.3;
    }
    mesh(rbox(sp * 2 + 0.003, 0.0032, sp * 2 + 0.003, 0.0012, 2), F.pp, 0, h + 0.0016, 0, g);
    shelfBlob(g, sp * 2.9, sp * 2.9, 0, 0);
    return g;
  }
  /* 3a. filete en bandeja con film */
  function steakTray() {
    const g = new THREE.Group();
    mesh(rbox(0.2, 0.016, 0.142, 0.006), F.tray, 0, 0.008, 0, g);
    mesh(rbox(0.158, 0.003, 0.1, 0.0014, 2), F.pad, 0, 0.0165, -0.003, g, { cast: false });
    const s = new THREE.Shape();
    s.moveTo(-0.07, -0.042); s.bezierCurveTo(-0.02, -0.05, 0.03, -0.05, 0.068, -0.04); s.bezierCurveTo(0.086, -0.03, 0.08, 0.0, 0.072, 0.02);
    s.bezierCurveTo(0.06, 0.045, 0.03, 0.052, 0.0, 0.048); s.bezierCurveTo(-0.035, 0.046, -0.06, 0.05, -0.074, 0.03); s.bezierCurveTo(-0.088, 0.008, -0.086, -0.03, -0.07, -0.042);
    const geo = new THREE.ExtrudeGeometry(s, { depth: 0.011, bevelEnabled: true, bevelThickness: 0.005, bevelSize: 0.006, bevelSegments: 4, curveSegments: 24 });
    geo.rotateX(-Math.PI / 2); geo.computeBoundingBox();
    { const bb = geo.boundingBox, p = geo.attributes.position, uv = geo.attributes.uv;
      for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) - bb.min.x) / (bb.max.x - bb.min.x), (p.getZ(i) - bb.min.z) / (bb.max.z - bb.min.z)); }
    mesh(BGU.toCreasedNormals(geo, 0.6), [F.steak, F.steakSide], 0, 0.0235, -0.004, g);
    mesh(rbox(0.128, 0.019, 0.011, 0.005), F.fat, -0.002, 0.0275, 0.04, g).rotation.y = 0.04;
    /* film transparente que abomba sobre la carne */
    const film = new THREE.PlaneGeometry(0.2, 0.142, 20, 14).rotateX(-Math.PI / 2), fp = film.attributes.position;
    for (let i = 0; i < fp.count; i++) {
      const x = fp.getX(i), z = fp.getZ(i), edge = Math.min(0.1 - Math.abs(x), 0.071 - Math.abs(z)), e = sm(clamp(edge / 0.014, 0, 1));
      const dome = 0.034 * Math.exp(-((x / 0.085) ** 2 + ((z + 0.004) / 0.06) ** 2) * 1.4) + 0.0012 * Math.sin(x * 140) * Math.cos(z * 120);
      fp.setY(i, 0.0162 + e * (0.012 + dome * 0.55));
    }
    film.computeVertexNormals();
    mesh(film, F.film, 0, 0, 0, g, { cast: false });
    shelfBlob(g, 0.27, 0.2, 0, 0);
    return g;
  }
  /* 3b. bote de garbanzos */
  function chickpeaJar() {
    const g = new THREE.Group(), r = rng(71);
    mesh(lathe([[0, 0], [0.034, 0], [0.039, 0.003], [0.0405, 0.012], [0.0405, 0.088], [0.0385, 0.097], [0.0345, 0.101], [0.0345, 0.108], [0, 0.108]], 48, 30), F.jarGlass, 0, 0, 0, g, { cast: false });
    g.add(instanced(G.chick, F.chickpea, 70, (i, p, e, sc, col) => {
      const a = r() * TAU, d = Math.sqrt(r()) * 0.029, k = 0.0082 + r() * 0.0014;
      p.set(Math.cos(a) * d, 0.011 + r() * 0.074, Math.sin(a) * d); e.set(r() * TAU, r() * TAU, r() * TAU); sc.set(k, k * 0.92, k * 0.95);
      col.set([0xdcb677, 0xd2a862, 0xe5c58a, 0xc99d58][(r() * 4) | 0]);
    }));
    mesh(new THREE.CylinderGeometry(0.0375, 0.0375, 0.08, 40), F.brine, 0, 0.044, 0, g, { cast: false });
    mesh(new THREE.CylinderGeometry(0.0368, 0.0368, 0.016, 48), F.lid, 0, 0.114, 0, g);
    mesh(new THREE.CylinderGeometry(0.0409, 0.0409, 0.046, 48, 1, true, -1.25, 2.5), F.jarLabel, 0, 0.05, 0, g, { cast: false });
    shelfBlob(g, 0.12, 0.12, 0, 0);
    return g;
  }
  /* 4a. donut glaseado con virutas */
  function donut() {
    const g = new THREE.Group(), R0 = 0.034, r0 = 0.0165, rr = rng(81), v = new THREE.Vector3(), nrm = new THREE.Vector3();
    const shapeAt = w => { const n = fbm(w.x * 70 + 3, w.y * 70, w.z * 70 + 7); w.x *= 1 + (n - 0.5) * 0.07; w.z *= 1 + (n - 0.5) * 0.07; w.y = (w.y < 0 ? w.y * 0.62 : w.y) * (1 + (n - 0.5) * 0.08); };
    const dough = new THREE.TorusGeometry(R0, r0, 22, 52).rotateX(Math.PI / 2), dp = dough.attributes.position;
    for (let i = 0; i < dp.count; i++) { v.fromBufferAttribute(dp, i); shapeAt(v); dp.setXYZ(i, v.x, v.y, v.z); }
    dough.computeVertexNormals();
    mesh(dough, F.dough, 0, r0 * 0.62, 0, g);
    const glaze = new THREE.TorusGeometry(R0, r0, 22, 52).rotateX(Math.PI / 2), gp = glaze.attributes.position;
    for (let i = 0; i < gp.count; i++) {
      v.fromBufferAttribute(gp, i); const th = Math.atan2(v.z, v.x), ring = Math.hypot(v.x, v.z);
      nrm.set((ring - R0) * Math.cos(th), v.y, (ring - R0) * Math.sin(th)).normalize();
      const lim = r0 * (-0.2 + 0.32 * fbm(th * 2.2 + 5, 1, 1)), k = sm(clamp((v.y - lim) / 0.003 + 0.5, 0, 1));
      v.addScaledVector(nrm, lerp(-0.004, 0.0021, k)); shapeAt(v); gp.setXYZ(i, v.x, v.y, v.z);
    }
    glaze.computeVertexNormals();
    mesh(glaze, F.glaze, 0, r0 * 0.62, 0, g);
    g.add(instanced(new THREE.CapsuleGeometry(0.0011, 0.0052, 2, 6), F.sprinkle, 95, (i, p, e, sc, col) => {
      const th = rr() * TAU, ph = 0.35 + rr() * (Math.PI - 0.7), cx = Math.cos(th), cz = Math.sin(th), rad = r0 + 0.0024;
      p.set(cx * (R0 + Math.cos(ph) * rad), Math.sin(ph) * rad + r0 * 0.62 + 0.001, cz * (R0 + Math.cos(ph) * rad));
      e.set((rr() - 0.5) * 0.6 + Math.PI / 2, rr() * TAU, (rr() - 0.5) * 0.6); sc.set(1, 1, 1);
      col.set([0xf4c6cf, 0xfff3cf, 0x7cc0e6, 0xf49a4a, 0x98d184, 0xffffff][(rr() * 6) | 0]);
    }));
    shelfBlob(g, 0.13, 0.13, 0, 0);
    return g;
  }
  /* 4b. lata de refresco */
  function sodaCan() {
    const g = new THREE.Group();
    mesh(new THREE.CylinderGeometry(0.033, 0.033, 0.0915, 56, 1, true), F.can, 0, 0.0125 + 0.04575, 0, g);
    mesh(lathe([[0, 0.004], [0.02, 0.0], [0.029, 0.002], [0.0328, 0.009], [0.033, 0.0128]], 56, 12), F.alu, 0, 0, 0, g);
    mesh(lathe([[0.033, 0.1035], [0.0328, 0.1055], [0.029, 0.1135], [0.0271, 0.1168], [0.0274, 0.1186], [0.0262, 0.1194], [0.0246, 0.1172], [0.0001, 0.1166]], 56, 16), F.alu, 0, 0, 0, g);
    mesh(rbox(0.019, 0.0012, 0.0105, 0.0005, 2), F.alu, 0.003, 0.1178, 0.006, g);
    shelfBlob(g, 0.1, 0.1, 0, 0);
    return g;
  }
  /* relleno */
  function eggCarton() {
    const g = new THREE.Group(), r = rng(91);
    mesh(rbox(0.17, 0.032, 0.112, 0.008), R.pulp, 0, 0.016, 0, g);
    for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) { const e = mesh(G.egg, R.egg, (i - 1) * 0.052, 0.012, (j - 0.5) * 0.052, g); e.rotation.set((r() - 0.5) * 0.2, r() * TAU, (r() - 0.5) * 0.2); }
    const hinge = new THREE.Group(); hinge.position.set(0, 0.032, -0.056); hinge.rotation.x = -1.92; g.add(hinge);
    mesh(rbox(0.17, 0.03, 0.112, 0.008), R.pulp, 0, 0.012, 0.056, hinge);
    shelfBlob(g, 0.24, 0.16, 0, 0);
    return g;
  }
  const orange = (k = 1) => { const o = mesh(G.sph, R.orange); o.scale.set(0.036 * k, 0.034 * k, 0.036 * k); return o; };
  const lemon = () => { const o = mesh(G.sph, R.lemon); o.scale.set(0.034, 0.027, 0.027); return o; };
  function apple(green) {
    const g = new THREE.Group();
    mesh(G.apple, green ? R.appleGreen : R.appleRed, 0, 0, 0, g);
    mesh(new THREE.CylinderGeometry(0.0016, 0.0022, 0.018, 6), R.stem, 0.001, 0.068, 0, g).rotation.z = 0.25;
    return g;
  }
  function fruitBowl() {
    const g = new THREE.Group();
    mesh(lathe([[0, 0.003], [0.045, 0.0], [0.062, 0.005], [0.096, 0.036], [0.113, 0.068], [0.109, 0.07], [0.091, 0.041], [0.056, 0.013], [0, 0.01]], 64, 40), R.ceramic, 0, 0, 0, g);
    const o1 = orange(); o1.position.set(-0.036, 0.058, 0.02); g.add(o1);
    const o2 = orange(0.95); o2.position.set(0.038, 0.058, -0.02); g.add(o2);
    place(apple(false), 0.03, 0.036, 0.045, 0.4, g).rotation.set(0.15, 0.4, -0.2);
    const l1 = lemon(); l1.position.set(-0.004, 0.092, -0.012); l1.rotation.set(0.3, 0.8, 0.2); g.add(l1);
    place(apple(true), -0.048, 0.04, -0.04, 1, g).rotation.set(-0.15, 1, 0.25);
    shelfBlob(g, 0.26, 0.26, 0, 0);
    return g;
  }
  function pepper(mat, k) {
    const g = new THREE.Group();
    const geo = blob(0.06, 2.4, 7 + k * 3, 3, v => { const a = Math.atan2(v.z, v.x), lobe = 1 + 0.1 * Math.cos(4 * a); v.x *= lobe; v.z *= lobe; if (v.y > 0.55) v.y = 0.55 + (v.y - 0.55) * 0.4; v.y *= 0.95; });
    mesh(geo, mat, 0, 0.038, 0, g).scale.setScalar(0.04);
    mesh(new THREE.CylinderGeometry(0.004, 0.006, 0.02, 8), R.greenStem, 0, 0.068, 0, g);
    return g;
  }
  function carrot(r) {
    const g = new THREE.Group();
    mesh(lathe([[0, 0], [0.004, 0.006], [0.009, 0.05], [0.0125, 0.11], [0.0138, 0.15], [0.011, 0.158], [0, 0.16]], 16, 20), R.carrot, 0, 0, 0, g).rotation.z = Math.PI / 2;
    for (let i = 0; i < 4; i++) { const t = mesh(new THREE.CylinderGeometry(0.0012, 0.002, 0.06, 5), R.greenStem, -0.185, 0.004 * i, (r() - 0.5) * 0.02, g); t.rotation.z = Math.PI / 2 + (r() - 0.5) * 0.5; t.rotation.x = (r() - 0.5) * 0.6; }
    return g;
  }
  function broccoli() {
    const g = new THREE.Group(), r = rng(97);
    mesh(new THREE.CylinderGeometry(0.012, 0.016, 0.06, 10), R.greenStem, 0, 0.03, 0, g);
    g.add(instanced(G.sph, R.broccoli, 34, (i, p, e, sc, col) => { const a = r() * TAU, d = Math.sqrt(r()) * 0.042, k = 0.012 + r() * 0.008; p.set(Math.cos(a) * d, 0.07 + (0.042 - d) * 0.7, Math.sin(a) * d); e.set(0, 0, 0); sc.set(k, k * 0.9, k); col.set([0x35662a, 0x2f5c25, 0x3d7030][(r() * 3) | 0]); }));
    return g;
  }
  function lettuce() { const g = new THREE.Group(); mesh(blob(0.2, 2.2, 11, 3), R.lettuce, 0, 0.055, 0, g).scale.set(0.072, 0.06, 0.07); return g; }
  function milkBottle() {
    const g = new THREE.Group();
    mesh(lathe([[0, 0], [0.036, 0], [0.038, 0.006], [0.038, 0.15], [0.032, 0.185], [0.021, 0.212], [0.019, 0.232], [0, 0.232]], 40, 30), R.bottleGlass, 0, 0, 0, g, { cast: false });
    mesh(lathe([[0, 0.004], [0.0345, 0.004], [0.0352, 0.01], [0.0352, 0.148], [0.0296, 0.18], [0, 0.18]], 40, 20), R.milk, 0, 0, 0, g);
    mesh(new THREE.CylinderGeometry(0.0205, 0.0205, 0.016, 28), R.capBlue, 0, 0.238, 0, g);
    return g;
  }
  function juice() {
    const g = new THREE.Group();
    mesh(rbox(0.068, 0.2, 0.068, 0.003), R.juice, 0, 0.1, 0, g);
    const s = new THREE.Shape(); s.moveTo(-0.034, 0); s.lineTo(0.034, 0); s.lineTo(0, 0.026); s.closePath();
    const top = new THREE.ExtrudeGeometry(s, { depth: 0.068, bevelEnabled: false }); top.translate(0, 0, -0.034);
    mesh(top, R.juiceTop, 0, 0.2, 0, g);
    mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.008, 16), R.capWhite, 0.012, 0.215, 0.012, g).rotation.z = -0.65;
    return g;
  }
  function squeeze(mat, h) {
    const g = new THREE.Group();
    mesh(lathe([[0, 0], [0.026, 0], [0.028, 0.012], [0.028, h * 0.72], [0.024, h * 0.84], [0.016, h * 0.9], [0, h * 0.9]], 28, 20), mat, 0, 0, 0, g);
    mesh(new THREE.CylinderGeometry(0.014, 0.017, h * 0.16, 20), R.capWhite, 0, h * 0.97, 0, g);
    return g;
  }
  function jamJar(content = R.jam, lid = R.gingham, k = 1) {
    const g = new THREE.Group();
    mesh(lathe([[0, 0], [0.032, 0], [0.034, 0.006], [0.034, 0.07], [0.031, 0.078], [0.031, 0.086], [0, 0.086]], 36, 20), R.bottleGlass, 0, 0, 0, g, { cast: false });
    mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.066, 28), content, 0, 0.037, 0, g);
    mesh(new THREE.CylinderGeometry(0.033, 0.033, 0.014, 32), lid, 0, 0.092, 0, g);
    g.scale.setScalar(k); return g;
  }
  /* táper de cristal con lentejas guisadas (relleno, sin rótulo) */
  function tupper() {
    const g = new THREE.Group();
    mesh(rbox(0.148, 0.034, 0.098, 0.012), R.stew, 0, 0.02, 0, g);
    mesh(rbox(0.16, 0.06, 0.11, 0.01), R.bottleGlass, 0, 0.03, 0, g, { cast: false });
    mesh(rbox(0.164, 0.012, 0.114, 0.005), R.lidGrey, 0, 0.066, 0, g);
    shelfBlob(g, 0.22, 0.16, 0, 0);
    return g;
  }
  function waterBottle() {
    const g = new THREE.Group(), pts = [[0, 0], [0.034, 0], [0.037, 0.008]];
    for (let i = 0; i <= 10; i++) pts.push([0.037 - (i % 2) * 0.0018, 0.02 + i * 0.016]);
    pts.push([0.034, 0.2], [0.02, 0.235], [0.014, 0.25], [0.0135, 0.262], [0, 0.262]);
    mesh(lathe(pts, 40, 60), R.water, 0, 0, 0, g, { cast: false });
    mesh(new THREE.CylinderGeometry(0.0155, 0.0155, 0.016, 24), R.capBlue, 0, 0.268, 0, g);
    return g;
  }
  function butter() { const g = new THREE.Group(); mesh(rbox(0.105, 0.034, 0.062, 0.006), R.butter, 0, 0.017, 0, g); return g; }
  function tomato(r) {
    const g = new THREE.Group(); mesh(G.sph, R.tomato, 0, 0.026, 0, g).scale.set(0.031, 0.026, 0.031);
    for (let i = 0; i < 5; i++) { const a = i / 5 * TAU + r(), l = mesh(new THREE.ConeGeometry(1, 1, 4), R.greenStem, Math.cos(a) * 0.006, 0.052, Math.sin(a) * 0.006, g, { cast: false }); l.scale.set(0.002, 0.012, 0.001); l.rotation.set(Math.sin(a) * 1.3, -a, -Math.cos(a) * 1.3); }
    return g;
  }

  /* colocación (sección C: arriba · B: centro · A: abajo · cajones de verdura) */
  const [yA, yB, yC] = NEV.BALDAS;
  const heroes = {
    etiquetado: place(cerealBox(), -0.205, yC, -0.33, -0.32),
    nutriscore: place(yogurtPack(), -0.2, yB, -0.29, 0.16),
    decisiones: (() => { const g = new THREE.Group(); place(steakTray(), -0.075, 0, 0.012, 0.1, g); place(chickpeaJar(), 0.088, 0, -0.022, 0.2, g); return place(g, -0.165, yA, -0.3); })(),
    ultraprocesados: (() => { const g = new THREE.Group(); place(donut(), -0.045, 0, 0.02, 0.5, g); place(sodaCan(), 0.075, 0, -0.022, -0.35, g); return place(g, 0.2, yA, -0.29); })(),
  };
  place(fruitBowl(), 0.175, yC, -0.31, 0.4);
  place(jamJar(R.olives, R.lidGreen, 1.15), 0.01, yC, -0.47);
  place(eggCarton(), 0.18, yB, -0.31, -0.06);
  place(tupper(), 0.0, yB, -0.45, 0.08);
  {
    /* cajones de verdura transparentes, con su contenido */
    const cy0 = I.y0 + 0.008, ch = yA - 0.012 - cy0, cz0 = NEV.BALDA_Z[0] + 0.012, cz1 = NEV.BALDA_Z[1] - 0.004, cdep = cz1 - cz0, czc = (cz0 + cz1) / 2;
    for (const s of [-1, 1]) {
      const cw = I.x - 0.014, cx = s * (I.x / 2 + 0.001);
      mesh(merge([
        [cw, ch, 0.004, cx, cy0 + ch / 2, cz1], [cw, ch, 0.004, cx, cy0 + ch / 2, cz0],
        [0.004, ch, cdep, cx - cw / 2, cy0 + ch / 2, czc], [0.004, ch, cdep, cx + cw / 2, cy0 + ch / 2, czc], [cw, 0.004, cdep, cx, cy0 + 0.002, czc],
      ]), M.crisper, 0, 0, 0, interior, { cast: false });
      mesh(rbox(cw, 0.016, 0.012, 0.004), M.white, cx, cy0 + ch - 0.008, cz1 + 0.004, interior, { cast: false });
    }
    const r = rng(101), fy = cy0 + 0.004;
    place(lettuce(), -0.29, fy, -0.36); place(pepper(R.pepperRed, 1), -0.17, fy, -0.24, 0.4); place(pepper(R.pepperYellow, 2), -0.095, fy, -0.36, 1.2);
    place(carrot(r), -0.2, fy + 0.012, -0.43, 0.15); place(carrot(r), -0.22, fy + 0.026, -0.415, 0.05); place(broccoli(), -0.08, fy, -0.47);
    place(tomato(r), -0.31, fy, -0.21); place(tomato(r), -0.26, fy, -0.18);
    for (const [x, z, gr] of [[0.08, -0.24, false], [0.15, -0.21, true], [0.12, -0.34, false], [0.3, -0.22, true], [0.24, -0.41, false]]) place(apple(gr), x, fy, z, r() * TAU);
    for (const [x, z] of [[0.21, -0.3], [0.33, -0.33]]) { const o = orange(); o.position.set(x, fy + 0.034, z); interior.add(o); }
    for (const [x, z] of [[0.07, -0.44], [0.1, -0.47]]) { const l = lemon(); l.position.set(x, fy + 0.026, z); l.rotation.y = r() * 3; interior.add(l); }
  }
  /* cestos de las puertas */
  {
    const inBin = (d, i, o, dx = 0, ry = 0) => { const b = d.bins[i]; o.position.set(b.x + d.s * dx, b.y, b.z); o.rotation.y = ry; d.inside.add(o); };
    inBin(doorL, 0, milkBottle(), -0.08); inBin(doorL, 0, juice(), 0.03, 0.2); inBin(doorL, 0, milkBottle(), 0.12);
    inBin(doorL, 1, squeeze(R.ketchup, 0.17), -0.09); inBin(doorL, 1, squeeze(R.mustard, 0.15), -0.03); inBin(doorL, 1, jamJar(), 0.07);
    inBin(doorL, 2, butter(), -0.05, 0.1);
    inBin(doorR, 0, waterBottle(), -0.1); inBin(doorR, 0, waterBottle(), -0.02); inBin(doorR, 0, waterBottle(), 0.06);
    inBin(doorR, 1, jamJar(), -0.08); inBin(doorR, 1, squeeze(R.mustard, 0.13), 0.02);
    inBin(doorR, 2, butter(), 0.04, -0.1);
  }

  /* lo de dentro no proyecta sombra hacia la sala (la de la ventana): menos trabajo al mover la puerta */
  interior.traverse(o => { o.castShadow = false; });
  doors.forEach(d => d.inside.traverse(o => { o.castShadow = false; }));
  /* lo que no se mueve por separado se funde en una malla por material: menos llamadas de dibujo (en Windows cada una cuesta) */
  const heroSet = new Set(Object.values(heroes)), hitSet = new Set(doorHit);
  function mergeStatic(root) {
    root.updateMatrixWorld(true);
    const inv = root.matrixWorld.clone().invert(), byMat = new Map(), m4 = new THREE.Matrix4();
    root.traverse(o => {
      if (!o.isMesh || o.isInstancedMesh || Array.isArray(o.material) || hitSet.has(o)) return;
      for (let p = o.parent; p && p !== root; p = p.parent) if (heroSet.has(p)) return;
      const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
      for (const k of Object.keys(g.attributes)) if (k !== "position" && k !== "normal" && k !== "uv") g.deleteAttribute(k);
      if (!g.attributes.uv) g.setAttribute("uv", new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
      g.clearGroups(); g.applyMatrix4(m4.multiplyMatrices(inv, o.matrixWorld));
      if (!byMat.has(o.material)) byMat.set(o.material, []);
      byMat.get(o.material).push({ g, o });
    });
    for (const [mat, list] of byMat) {
      if (list.length < 2) { list[0].g.dispose(); continue; }
      const merged = BGU.mergeGeometries(list.map(x => x.g));
      list.forEach(x => { x.o.removeFromParent(); x.g.dispose(); });
      const m = new THREE.Mesh(merged, mat); m.castShadow = false; m.receiveShadow = false; m.userData.decal = !!list[0].o.userData.decal; root.add(m);
    }
  }
  mergeStatic(interior); doors.forEach(d => mergeStatic(d.inside));

  /* datos de los cuatro alimentos-recurso: caja local (para el enlace encima) y materiales (para el realce) */
  const foods = [];
  const links = [...document.querySelectorAll("#lista a[data-food]")];
  scene.updateMatrixWorld(true);
  for (const a of links) {
    const id = a.dataset.food, obj = heroes[id]; if (!obj) continue;
    const inv = obj.matrixWorld.clone().invert(), box = new THREE.Box3(), b = new THREE.Box3(), m4 = new THREE.Matrix4(), fm = new Set();
    obj.traverse(o => {
      if (!o.isMesh || o.userData.decal) return;
      (Array.isArray(o.material) ? o.material : [o.material]).forEach(mm => { if (mm.emissive && !mm.transmission && !mm.transparent) fm.add(mm); });
      if (o.isInstancedMesh) return;
      if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
      b.copy(o.geometry.boundingBox).applyMatrix4(m4.multiplyMatrices(inv, o.matrixWorld)); box.union(b);
    });
    const c = new THREE.Vector3(); box.getCenter(c);
    foods.push({ id, href: a.getAttribute("href"), title: a.querySelector(".nv-item-t").textContent.trim(), obj, box, center: c, z0: obj.position.z, lift: 0, mats: [...fm], el: null, tag: null, tw: 0, rect: [0, 0, 0, 0] });
  }
  await nextFrame();

  /* ======================= luz ======================= */
  /* sala: una sola luz con sombra (ventana delante a la izquierda) */
  const key = new THREE.DirectionalLight(0xfff1e0, 2.7);
  key.position.set(-2.4, 3.7, 3.1); key.target.position.set(0.15, 0.8, -0.3);
  key.castShadow = true; key.shadow.mapSize.set(Q.shadow, Q.shadow); key.shadow.radius = 5; key.shadow.bias = -0.0004; key.shadow.normalBias = 0.015;
  Object.assign(key.shadow.camera, { left: -1.9, right: 1.9, top: 2.0, bottom: -1.5, near: 0.5, far: 9 }); key.shadow.camera.updateProjectionMatrix();
  scene.add(key, key.target);
  /* interior: dos focos sin sombra que no llegan más allá de la carcasa (distancia de corte). La luz que sale por la
     puerta al suelo es una mancha suave (casi gratis) en vez de otra luz que todos los píxeles tendrían que calcular */
  const inTop = new THREE.SpotLight(0xf4f8ff, 0, 0.82, 1.3, 1, 2); inTop.position.set(0, I.y1 - 0.015, I.boca - 0.03); inTop.target.position.set(0, I.y0, -0.22);
  const inLow = new THREE.SpotLight(0xf4f8ff, 0, 0.74, 1.3, 1, 2); inLow.position.set(0, 1.17, I.boca - 0.01); inLow.target.position.set(0, 0.74, -0.24);
  fridge.add(inTop, inTop.target, inLow, inLow.target);

  /* entornos para los reflejos: la sala (para todo) y un estudio con cajas de luz (solo para el acero y la pintura) */
  let envRoom = null, envStudio = null, envDark = null;
  function buildEnv(kind, dark) {
    const s = new THREE.Scene(), k = dark ? 0.32 : 1, kill = [];
    const add = (geo, hex, mult, x, y, z, side = THREE.DoubleSide) => { const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: new THREE.Color(hex).multiplyScalar(mult), side })); m.position.set(x, y, z); if (side === THREE.DoubleSide) m.lookAt(0, 0, 0); s.add(m); kill.push(m); return m; };
    if (kind === "sala") {
      add(new THREE.BoxGeometry(14, 8, 14), dark ? 0x262d33 : 0xcfc9bf, 1, 0, 3, 0, THREE.BackSide);
      add(new THREE.PlaneGeometry(14, 14), dark ? 0x14181b : 0xa19b91, 1, 0, -0.99, 0, THREE.FrontSide).rotation.x = -Math.PI / 2;
      add(new THREE.PlaneGeometry(2.4, 3.6), 0xfff2e2, 9 * k, -3.4, 1.4, 4.4);
      add(new THREE.PlaneGeometry(1.1, 3.0), 0xeef3ff, 3 * k, 4.6, 1.0, 3.2);
      add(new THREE.PlaneGeometry(5, 3), 0xffffff, 2 * k, 0, 6.9, 0.5);
    } else {
      add(new THREE.BoxGeometry(14, 8, 14), dark ? 0x2c3238 : 0x98938b, 1, 0, 3, 0, THREE.BackSide);
      add(new THREE.PlaneGeometry(14, 14), dark ? 0x15181b : 0x67625b, 1, 0, -0.99, 0, THREE.FrontSide).rotation.x = -Math.PI / 2;
      add(new THREE.PlaneGeometry(4.6, 2.2), 0xfff4e8, 2.6 * k, -2.2, 1.15, 5.3);  /* caja grande delante a la izquierda, justo sobre el horizonte: aclara la mitad alta de las puertas */
      add(new THREE.PlaneGeometry(0.6, 4.2), 0xffffff, 3.4 * k, -2.54, 0.42, 5.44); /* tira estrecha en la dirección del reflejo: una franja que se mueve con el puntero */
      add(new THREE.PlaneGeometry(0.9, 4.2), 0xffffff, 3.5 * k, -4.4, 0.6, 4.0);   /* tira vertical a la izquierda */
      add(new THREE.PlaneGeometry(0.9, 4.2), 0xeef3ff, 2.2 * k, 5.8, 0.5, 1.6);    /* tira a la derecha: brillo rasante en el lateral */
      add(new THREE.PlaneGeometry(5, 5), 0xffffff, 1.4 * k, 0, 6.5, 0);            /* techo */
    }
    const pm = new THREE.PMREMGenerator(renderer), rt = pm.fromScene(s, kind === "sala" ? 0.04 : 0.02);
    pm.dispose(); kill.forEach(m => { m.geometry.dispose(); m.material.dispose(); });
    return rt;
  }
  function setEnv(dark) {
    if (envRoom && envDark === dark) return;
    const old = [envRoom, envStudio]; envRoom = buildEnv("sala", dark); envStudio = buildEnv("estudio", dark); envDark = dark;
    scene.environment = envRoom.texture;
    for (const m of studioMats) m.envMap = envStudio.texture;
    old.forEach(t => t && t.dispose());
  }

  /* ---------- tema claro u oscuro (lee los tokens de nevera.css) ---------- */
  let themeDark = false;
  function applyTheme() {
    const cs = getComputedStyle(document.documentElement), tok = n => cs.getPropertyValue(n).trim();
    themeDark = tok("--nv-dark") === "1";
    const L = themeDark ? LUZ.oscuro : LUZ.claro;
    try { M.wall.color.set(tok("--nv-wall") || "#e8e3da"); M.floor.color.set(tok("--nv-floor") || "#d3cbbe"); } catch (e) {}
    key.intensity = L.clave; key.color.set(L.claveColor);
    renderer.toneMappingExposure = L.exposicion;
    setEnv(themeDark);
    for (const m of mats) m.envMapIntensity = m.userData.env * (studioMats.has(m) ? 1 : L.entorno);   /* el estudio ya se oscurece de noche */
    shadowsDirty = true; wake();
  }

  /* ---------- posprocesado: antialias y un ligero resplandor de los LED ---------- */
  let composer = null, bloom = null;
  if (post) {
    const rt = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 });
    composer = new EffectComposer(renderer, rt);
    composer.addPass(new RenderPass(scene, camera));
    if (Q.bloom) { bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.3, 0.55, 1.6); composer.addPass(bloom); }
    composer.addPass(new OutputPass());
  }
  const render = () => { if (composer) composer.render(); else renderer.render(scene, camera); };

  /* ======================= estado e interacción ======================= */
  let isOpen = false, hover = null, shadowsDirty = true, raf = 0, last = 0, inView = true, entering = !calm(), ready = false, peeked = false, peekTimer = 0;
  let Wpx = 1, Hpx = 1, poses = null;
  const rig = { tx: 0, ty: 0.9, tz: -0.25, r: 5, th: 0.36, ph: 1.5 }, par = { th: 0, ph: 0 }, parGoal = { th: 0, ph: 0 }, user = { th: 0, ph: 0, vth: 0, vph: 0 };
  const led = { level: 0 };
  const tmpV = new THREE.Vector3();

  function computePoses() {
    const t = Math.tan(THREE.MathUtils.degToRad(CAMARA.fov / 2)), a = camera.aspect, portrait = a < 0.9;
    const fit = (w, h) => Math.max((h / 2) / t, (w / 2) / (t * a));
    return {
      closed: { tx: portrait ? 0.03 : 0, ty: portrait ? 0.8 : 0.86, tz: -0.25, r: fit(portrait ? 1.5 : 1.36, portrait ? 2.6 : 2.4), th: portrait ? 0.24 : 0.38, ph: 1.5 },
      open: { tx: 0, ty: portrait ? 1.22 : 1.19, tz: -0.25, r: fit(portrait ? 0.9 : 1.9, 1.4), th: portrait ? 0.05 : 0.1, ph: 1.545 },
    };
  }
  function resize() {
    const w = Math.max(1, stage.clientWidth), h = Math.max(1, stage.clientHeight);
    const dpr = clamp(Math.min(window.devicePixelRatio || 1, Q.dpr, Math.sqrt(Q.px / (w * h))), 0.6, 3);
    renderer.setPixelRatio(dpr); renderer.setSize(w, h, false);
    if (composer) { composer.setPixelRatio(dpr); composer.setSize(w, h); }
    camera.aspect = w / h; camera.updateProjectionMatrix();
    const first = !poses; poses = computePoses(); Wpx = w; Hpx = h;
    if (first) {
      Object.assign(rig, isOpen ? poses.open : poses.closed);
      if (entering) { rig.r *= 1.1; rig.th += 0.1; rig.ty += 0.04; }
    }
    for (const f of foods) if (f.tag) f.tw = f.tag.offsetWidth;
    wake();
  }

  /* ---------- puertas: física con inercia, roce, tope y rebote ---------- */
  function command(open) {
    isOpen = open;
    doorTxt.textContent = open ? TXT.cerrar : TXT.abrir;
    doors.forEach((d, i) => {
      d.mode = open ? "open" : "close"; d.wait = calm() ? 0 : (i === 0 ? FISICA.desfase : 0);
      d.contact = open ? false : d.a <= 0.0005;
    });
    if (!open) setHover(null);
    wake();
  }
  function stepDoors(dt) {
    let busy = false;
    for (const d of doors) {
      if (d.mode === "rest") continue;
      busy = true;
      if (d.wait > 0) { d.wait -= dt; continue; }
      if (calm()) { d.a = d.mode === "open" ? FISICA.abierta : 0; d.v = 0; d.mode = "rest"; d.contact = d.a === 0; }
      else {
        const n = Math.max(1, Math.ceil(dt / (1 / 240))), h = dt / n, k = d.k, w = Math.sqrt(k);
        for (let i = 0; i < n; i++) {
          let acc;
          if (d.mode === "open") {
            acc = k * (FISICA.abierta - d.a) - 2 * FISICA.zeta * w * d.v;
            if (d.a < 0.02) acc *= FISICA.junta;                                     /* la junta magnética retiene un instante */
            const over = d.a - FISICA.abierta - FISICA.tope;
            if (over > 0) acc += -FISICA.topeK * over - FISICA.topeC * d.v;           /* tope de la bisagra */
          } else if (!d.contact) {
            acc = k * (FISICA.cierre - d.a) - 2 * FISICA.zetaCierre * w * d.v;        /* empujón para cerrar */
            if (d.a < 0.07) acc += -FISICA.iman * 0.4 * d.a;                          /* el imán la atrae al final */
          } else {
            acc = -FISICA.iman * d.a - 2 * 0.35 * Math.sqrt(FISICA.iman) * d.v;       /* imán de la junta tras el golpe */
          }
          if (Math.abs(d.v) > 0.05) acc -= Math.sign(d.v) * FISICA.roce;              /* roce de la bisagra */
          d.v += acc * h; d.a += d.v * h;
          if (d.a < 0) {                                                               /* choca con el marco: pequeño rebote */
            d.a = 0;
            if (d.mode === "close" && d.v < -0.18) { d.v = -d.v * FISICA.rebote; d.contact = true; } else { d.v = 0; d.contact = true; }
          }
        }
        if (d.mode === "open" && Math.abs(d.a - FISICA.abierta) < 0.002 && Math.abs(d.v) < 0.01) { d.a = FISICA.abierta; d.v = 0; d.mode = "rest"; }
        if (d.mode === "close" && d.contact && d.a < 0.0006 && Math.abs(d.v) < 0.02) { d.a = 0; d.v = 0; d.mode = "rest"; }
      }
      d.pivot.rotation.y = -d.s * d.a;
    }
    if (busy) shadowsDirty = true;
    return busy;
  }
  const openness = () => Math.min(doorL.a, doorR.a) / FISICA.abierta;

  /* ---------- cámara: pose de la puerta, paralaje con el puntero y giro con inercia ---------- */
  function stepCamera(dt) {
    const P = isOpen ? poses.open : poses.closed, st = calm() ? 0 : CAMARA.suave * (entering ? 2.2 : 1);
    let busy = false;
    for (const k of ["tx", "ty", "tz", "r", "th", "ph"]) busy = damp(rig, k, P[k], st, dt) || busy;
    if (!busy) entering = false;
    if (calm()) { par.th = par.ph = 0; }
    else { busy = damp(par, "th", parGoal.th, 0.4, dt) || busy; busy = damp(par, "ph", parGoal.ph, 0.4, dt) || busy; }
    const [lt, lp] = CAMARA.giro;
    if (!drag) {
      if (calm()) { user.vth = user.vph = 0; }
      if (Math.abs(user.vth) > 1e-4 || Math.abs(user.vph) > 1e-4) {
        user.th += user.vth * dt; user.ph += user.vph * dt; const f = Math.exp(-dt * 4.2); user.vth *= f; user.vph *= f; busy = true;
      }
      /* límites blandos: si se pasa, vuelve con suavidad */
      const pull = 1 - Math.exp(-dt * 9);
      if (Math.abs(user.th) > lt) { user.th += (Math.sign(user.th) * lt - user.th) * pull; user.vth *= 0.85; busy = true; }
      if (Math.abs(user.ph) > lp) { user.ph += (Math.sign(user.ph) * lp - user.ph) * pull; user.vph *= 0.85; busy = true; }
    }
    camera.position.setFromSphericalCoords(rig.r, rig.ph + par.ph + user.ph, rig.th + par.th + user.th).add(tmpV.set(rig.tx, rig.ty, rig.tz));
    camera.lookAt(rig.tx, rig.ty, rig.tz);
    return busy;
  }

  /* ---------- realce de los alimentos y luz interior ---------- */
  function setHover(id) { if (hover === id) return; hover = id; wake(); }
  function stepFoods(dt) {
    let busy = false;
    for (const f of foods) {
      busy = damp(f, "lift", hover === f.id ? 1 : 0, calm() ? 0 : 0.07, dt) || busy;
      f.obj.position.z = f.z0 + (calm() ? 0 : f.lift * CAMARA.adelanto);
      const e = f.lift * LUZ.interior.realce; for (const m of f.mats) m.emissiveIntensity = e;
    }
    if (busy) shadowsDirty = true;
    return busy;
  }
  function stepLights(dt) {
    const maxA = Math.max(doorL.a, doorR.a), on = maxA > 0.03 || (isOpen && maxA > 0.001);
    const busy = damp(led, "level", on ? 1 : 0, calm() ? 0 : 0.06, dt);
    const k = led.level, out = clamp(maxA / 0.9, 0, 1);
    M.led.emissiveIntensity = k * LUZ.interior.led;
    inTop.intensity = k * LUZ.interior.arriba; inLow.intensity = k * LUZ.interior.abajo;
    pool.material.opacity = k * out * LUZ.interior.derrame * (themeDark ? 1 : 0.35);
    const vis = maxA > 0.0008 || isOpen;
    interior.visible = vis; doors.forEach(d => { d.inside.visible = vis; });
    return busy;
  }

  /* ---------- enlaces reales encima de cada alimento ---------- */
  spotsBox.textContent = "";
  for (const [i, f] of foods.entries()) {
    const li = document.createElement("li"), a = document.createElement("a"), tag = document.createElement("span");
    a.className = "nv-spot"; a.href = f.href; a.dataset.food = f.id; a.draggable = false; a.style.setProperty("--i", i);
    tag.className = "nv-tag"; tag.textContent = f.title;
    a.append(tag); li.append(a); spotsBox.append(li); f.el = a; f.tag = tag;
    on(a, "pointerenter", e => { if (e.pointerType === "mouse") setHover(f.id); });
    on(a, "pointerleave", e => { if (e.pointerType === "mouse" && hover === f.id) setHover(null); });
    on(a, "focus", () => { if (!isOpen) command(true); setHover(f.id); });
    on(a, "blur", () => { if (hover === f.id) setHover(null); });
    on(a, "dragstart", e => e.preventDefault());
    on(a, "click", () => { try { sessionStorage.setItem("nevera-abierta", "1"); } catch (e) {} });   /* al volver del recurso, la nevera sigue abierta */
  }
  const corners = Array.from({ length: 8 }, () => new THREE.Vector3()), m4 = new THREE.Matrix4();
  function placeSpots() {
    for (const f of foods) {
      const b = f.box; m4.copy(f.obj.matrixWorld);
      let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity, behind = false;
      for (let i = 0; i < 8; i++) {
        const v = corners[i].set(i & 1 ? b.max.x : b.min.x, i & 2 ? b.max.y : b.min.y, i & 4 ? b.max.z : b.min.z).applyMatrix4(m4).project(camera);
        if (v.z > 1) behind = true;
        const px = (v.x + 1) / 2 * Wpx, py = (1 - v.y) / 2 * Hpx;
        x0 = Math.min(x0, px); x1 = Math.max(x1, px); y0 = Math.min(y0, py); y1 = Math.max(y1, py);
      }
      if (behind) continue;
      const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, w = Math.max(44, x1 - x0), h = Math.max(44, y1 - y0);
      const L = Math.round(cx - w / 2), T2 = Math.round(cy - h / 2), Wr = Math.round(w), Hr = Math.round(h), r = f.rect;
      if (L !== r[0] || T2 !== r[1]) f.el.style.transform = `translate3d(${L}px, ${T2}px, 0)`;
      if (Wr !== r[2] || Hr !== r[3]) { f.el.style.width = Wr + "px"; f.el.style.height = Hr + "px"; }
      /* la etiqueta no se sale de la escena */
      if (f.tw) { const left = cx - f.tw / 2, fixd = Math.round(clamp(left, 10, Wpx - 10 - f.tw) - left); if (fixd !== f.fix) { f.fix = fixd; f.tag.style.translate = `${fixd}px 0`; } }
      r[0] = L; r[1] = T2; r[2] = Wr; r[3] = Hr;
    }
  }

  /* ---------- puntero: paralaje, giro y pulsar la puerta ---------- */
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  let drag = null, hitQ = null, hitBusy = false;
  function pick(e, list) {
    const r = canvas.getBoundingClientRect();
    ndc.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1);
    ray.setFromCamera(ndc, camera);
    return ray.intersectObjects(list, false)[0] || null;
  }
  const doorTargets = () => (isOpen ? doorHit : exterior);
  on(stage, "pointermove", e => {
    if (e.pointerType !== "mouse" || calm()) return;
    const r = stage.getBoundingClientRect();
    parGoal.th = clamp((e.clientX - r.left) / r.width * 2 - 1, -1, 1) * CAMARA.paralaje[0];
    parGoal.ph = clamp((e.clientY - r.top) / r.height * 2 - 1, -1, 1) * CAMARA.paralaje[1];
    wake();
  });
  on(stage, "pointerleave", () => { parGoal.th = parGoal.ph = 0; wake(); });
  on(canvas, "pointerdown", e => {
    if (e.button !== 0) return;
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, lx: e.clientX, ly: e.clientY, t: performance.now(), lt: performance.now(), moved: false };
    try { canvas.setPointerCapture(e.pointerId); } catch (err) {}
    user.vth = user.vph = 0;
  });
  on(canvas, "pointermove", e => {
    if (drag && e.pointerId === drag.id) {
      const now = performance.now(), dx = e.clientX - drag.lx, dy = e.clientY - drag.ly, dtp = Math.max(8, now - drag.lt) / 1000;
      drag.lx = e.clientX; drag.ly = e.clientY; drag.lt = now;
      if (!drag.moved && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 6) { drag.moved = true; stage.classList.add("is-grabbing"); }
      if (drag.moved) {
        const k = 0.0042, [lt, lp] = CAMARA.giro;
        user.th = clamp(user.th - dx * k, -lt * 1.25, lt * 1.25); user.ph = clamp(user.ph - dy * k * 0.6, -lp * 1.25, lp * 1.25);
        user.vth = lerp(user.vth, -dx * k / dtp, 0.5); user.vph = lerp(user.vph, -dy * k * 0.6 / dtp, 0.5);
        wake();
      }
      return;
    }
    if (e.pointerType !== "mouse") return;
    hitQ = e; if (hitBusy) return; hitBusy = true;
    requestAnimationFrame(() => { hitBusy = false; if (disposed || !hitQ) return; const hit = pick(hitQ, doorTargets()); hitQ = null; stage.dataset.hit = hit ? "door" : ""; });
  });
  const endDrag = (e, cancel) => {
    if (!drag || e.pointerId !== drag.id) return;
    const click = !cancel && !drag.moved && performance.now() - drag.t < 700;
    if (performance.now() - drag.lt > 90) { user.vth = user.vph = 0; }        /* si se quedó quieto antes de soltar, sin inercia */
    drag = null; stage.classList.remove("is-grabbing");
    if (click && pick(e, doorTargets())) command(!isOpen);
    wake();
  };
  on(canvas, "pointerup", e => endDrag(e, false));
  on(canvas, "pointercancel", e => endDrag(e, true));
  on(canvas, "pointerleave", () => { if (!drag) stage.dataset.hit = ""; });

  /* ---------- teclado y botón ---------- */
  on(doorBtn, "click", () => command(!isOpen));
  on(document, "keydown", e => {
    if (e.key === "Escape" && isOpen && stage.contains(document.activeElement)) { e.preventDefault(); command(false); doorBtn.focus({ preventScroll: true }); }
  });

  /* ---------- bucle de dibujo: solo cuando algo se mueve ---------- */
  const gov = { n: 0, sum: 0, cool: 90, steps: 0 };
  function govern(ms) {
    if (document.visibilityState !== "visible" || ms > 250) return;
    if (gov.cool > 0) { gov.cool--; return; }
    gov.sum += ms; gov.n++;
    if (gov.n < 45) return;
    const avg = gov.sum / gov.n; gov.n = gov.sum = 0;
    if (avg < 24 || gov.steps >= 5) return;
    /* va lento: primero sin resplandor, luego cristal translúcido, luego menos resolución */
    gov.steps++; gov.cool = 60;
    if (bloom && bloom.enabled) bloom.enabled = false;
    else if (Q.glass) { Q.glass = false; glassToFake(); }
    else { Q.px = Math.max(0.45e6, Q.px * 0.7); resize(); }
  }
  function wake() {
    if (!ready || raf || disposed || !inView || document.hidden) return;
    last = performance.now() - 16; raf = requestAnimationFrame(frame);
  }
  function frame(now) {
    raf = 0; if (disposed) return;
    const ms = now - last, dt = Math.min(0.05, Math.max(0.001, ms / 1000)); last = now;
    let busy = stepDoors(dt);
    if (stepCamera(dt)) busy = true;
    if (stepFoods(dt)) busy = true;
    if (stepLights(dt)) busy = true;
    const shown = isOpen && openness() > 0.7;
    stage.classList.toggle("is-open", shown);
    /* la primera vez que se abre, con ratón, las cuatro etiquetas se asoman un momento: así se sabe qué alimentos llevan
       a un recurso (después aparecen al pasar el cursor). En pantallas táctiles ya están siempre a la vista. */
    if (shown && !peeked && matchMedia("(hover: hover)").matches) {
      peeked = true; stage.classList.add("is-peek"); peekTimer = setTimeout(() => stage.classList.remove("is-peek"), 2600);
    }
    if (shadowsDirty) { renderer.shadowMap.needsUpdate = true; shadowsDirty = false; }
    render();
    placeSpots();
    if (busy) { govern(ms); raf = requestAnimationFrame(frame); }
  }

  /* ---------- tamaño, visibilidad, tema ---------- */
  const ro = new ResizeObserver(() => resize()); ro.observe(stage);
  const io = new IntersectionObserver(es => { inView = es[0].isIntersecting; if (inView) wake(); }); io.observe(stage);
  on(document, "visibilitychange", () => { if (document.hidden) { cancelAnimationFrame(raf); raf = 0; } else wake(); });
  const mo = new MutationObserver(applyTheme); mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  on(matchMedia("(prefers-color-scheme: dark)"), "change", applyTheme);
  on(matchMedia("(prefers-reduced-motion: reduce)"), "change", () => { if (calm()) command(isOpen); wake(); });
  on(window, "storage", e => { if (e.key === "academia-tema") { if (e.newValue) document.documentElement.dataset.theme = e.newValue; else delete document.documentElement.dataset.theme; } });
  on(canvas, "webglcontextlost", e => { e.preventDefault(); cancelAnimationFrame(raf); raf = 0; stage.dataset.state = "fallback"; doorBtn.hidden = true; });
  on(canvas, "webglcontextrestored", () => { dispose(); app = null; main(); });

  /* ---------- primer fotograma: compilar sombreadores sin bloquear y mostrar ---------- */
  applyTheme();
  interior.visible = true; doors.forEach(d => { d.inside.visible = true; });
  resize(); stepCamera(0.016);
  /* se compila contra el mismo destino en el que se dibuja (con el compositor, una textura sin tone mapping): si no, cada
     sombreador se compilaría dos veces y la primera apertura daría tirones */
  renderer.setRenderTarget(composer ? composer.renderTarget1 : null);
  const compiling = renderer.compileAsync ? renderer.compileAsync(scene, camera) : (renderer.compile(scene, camera), null);
  renderer.setRenderTarget(null);
  if (compiling) { try { await compiling; } catch (e) {} }
  if (disposed) return { dispose };
  /* primer dibujo con todo visible (aún tapado por el dibujo de carga): compila las sombras, el cristal y el compositor */
  renderer.shadowMap.needsUpdate = true; render();
  await nextFrame();
  if (disposed) return { dispose };
  /* «reducir movimiento»: aparece abierta y quieta. Al volver de un recurso: abierta, como se dejó */
  let back = false;
  try { back = sessionStorage.getItem("nevera-abierta") === "1"; sessionStorage.removeItem("nevera-abierta"); } catch (e) {}
  if (calm() || back) { isOpen = true; entering = false; peeked = back; doors.forEach(d => { d.a = FISICA.abierta; d.mode = "rest"; d.pivot.rotation.y = -d.s * d.a; }); led.level = 1; Object.assign(rig, poses.open); doorTxt.textContent = TXT.cerrar; }
  stepLights(0.016); stepCamera(0.016);
  renderer.shadowMap.needsUpdate = true; shadowsDirty = false; render(); placeSpots();
  await nextFrame();
  if (disposed) return { dispose };
  stage.dataset.state = "ready"; doorBtn.hidden = false; setStatus("");
  ready = true;
  resize();

  /* ---------- limpieza: libera la memoria de la tarjeta gráfica al salir ---------- */
  function dispose() {
    if (disposed) return; disposed = true;
    cancelAnimationFrame(raf); clearTimeout(peekTimer); ac.abort(); ro.disconnect(); io.disconnect(); mo.disconnect();
    const seen = new Set();
    scene.traverse(o => {
      if (o.geometry && !seen.has(o.geometry)) { seen.add(o.geometry); o.geometry.dispose(); }
      const ms = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : [];
      ms.forEach(m => { if (seen.has(m)) return; seen.add(m); m.dispose(); });
    });
    Object.values(T).forEach(t => t.dispose()); Object.values(G).forEach(g => g.dispose());
    if (envRoom) envRoom.dispose(); if (envStudio) envStudio.dispose();
    if (composer) { composer.renderTarget1.dispose(); composer.renderTarget2.dispose(); composer.passes.forEach(p => p.dispose && p.dispose()); }
    renderer.dispose(); renderer.forceContextLoss(); canvas.remove();
    spotsBox.textContent = ""; stage.classList.remove("is-open", "is-grabbing", "is-peek"); doorBtn.hidden = true;
  }
  return { dispose };
}

/* al salir de la página se libera todo; si el navegador la recupera de su caché, se vuelve a montar */
addEventListener("pagehide", () => { if (app) { app.dispose(); app = null; } });
addEventListener("pageshow", e => { if (e.persisted && !app) { stage.dataset.state = "loading"; main(); } });
main();
