/* Nevera 3D de Infórmate Academia: la portada.
   Se llega por un pasillo de mercado lleno de fruta y verdura (nevera-pasillo.js) haciendo scroll hacia delante; la
   nevera francesa grafito espera al fondo. Por fuera, en las puertas (nevera-papel.js): el calendario de la planificación
   (lleva a index.html#/planificacion) y la lista de la compra (abre un panel con las semanas; los datos, en
   nevera-listas.js). Dentro, solo los alimentos de los recursos: cada uno abre su página.
   - Three.js como en el plato de Harvard (importmap de nevera.html, versión fija 0.160.0). GSAP 3.12.5 con ScrollTrigger,
     los mismos que index.html, para el recorrido y los acercamientos. Con «reducir movimiento» (o sin GSAP) se llega
     directo y todo funciona igual, sin desplazamientos.
   - El scroll es el de siempre (rueda, deslizar, flechas, AvPág, espacio): la escena lo sigue, no lo secuestra.
   - Accesibilidad: el lienzo es decorativo (aria-hidden). Todo lo que se puede pulsar es un enlace o un botón real
     colocado encima; la lista de debajo («Ver en lista») es la versión en texto de los recursos.
   - Rendimiento: instancias en el pasillo, pocos sombreadores, una sola luz con sombra, dibujo solo cuando algo se mueve,
     pausa con la pestaña oculta, calidad alta/media/baja (se puede forzar con ?calidad=alta|media|baja) y memoria
     liberada al salir. Sin WebGL, o si algo falla: la nevera dibujada, el calendario, la lista de la compra y los recursos.
   - Las cifras (medidas, física, cámara, recorrido y luces) están en «Ajustes». Los títulos y los enlaces de los recursos
     salen de la lista de nevera.html. Los modelos y texturas de verdad se enchufan en assets/nevera/manifest.json. */
import { obtenerListasCompra, leerMarcadas, guardarMarcadas } from "./nevera-listas.js";

const $ = (s, el = document) => el.querySelector(s);
const stage = $("#nevera"), track = $("#recorrido"), sceneBox = $(".nv-scene", stage), spotsBox = $("#nv-spots"), statusEl = $("#nv-status");
const doorBtn = $("#nv-door"), doorTxt = $(".nv-door-t", doorBtn), skipLink = $("#nv-skip"), veil = $(".nv-veil", stage);
const calLink = $("#nv-cal"), listBtn = $("#nv-compra");
const panel = $("#nv-panel"), semanaSel = $("#nv-semana"), itemsUl = $("#nv-items"), panelX = $("#nv-panel-x");
/* «reducir movimiento» del sistema (o forzado con ?movimiento=reducido, para revisarlo) */
const CALMA_FORZADA = /[?&]movimiento=reducido\b/.test(location.search);
const calm = () => CALMA_FORZADA || (window.academiaMotion ? window.academiaMotion.calm() : matchMedia("(prefers-reduced-motion: reduce)").matches);
const hasGsap = () => !!(window.gsap && window.ScrollTrigger);

/* ======================= Ajustes ======================= */
/* textos de la interfaz de la nevera (los títulos de los recursos vienen de la lista de nevera.html) */
const TXT = { abrir: "Abrir la nevera", cerrar: "Cerrar la nevera", cargando: "Cargando la nevera…" };
/* recorrido: cuánto scroll (en altos de pantalla) dura cada tramo, y el suavizado (s) con que la cámara lo sigue.
   pasillo = andar hasta la nevera; llegada = parada delante; abrir = acercarse mientras se abren las puertas; abierta = parada */
const RECORRIDO = { pasillo: 2.2, llegada: 0.32, abrir: 0.45, abierta: 0.35, suavizado: 0.85, iman: 0.05 };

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
/* cámara: dónde empieza el recorrido (z, m) y a qué altura van los ojos; campo de visión vertical por pose
   ([horizontal, vertical] según la pantalla); paralaje con el puntero (m); avance del alimento o del papel bajo el cursor (m);
   duración de los acercamientos (s) */
const CAMARA = {
  inicioZ: 14.6, ojos: [1.62, 1.3],
  fov: { inicio: [44, 64], llegada: [34, 48], abierta: [30, 42], foco: [34, 46] },
  paralaje: [0.07, 0.035], adelanto: 0.04, papel: 0.008,
  acercar: { calendario: 0.95, lista: 0.8, volver: 0.6 },
};
/* panel de la lista (debe casar con nevera.css): ancho en escritorio (px), margen, alto en móvil (fracción de pantalla),
   ancho a partir del cual va a la derecha (px) y alto de la cabecera con la marca (px) */
const PANEL = { ancho: 420, margen: 16, altoMovil: 0.6, corte: 760, cabecera: 76 };
/* luz: sala de día y de noche (ventana con sombra + entorno); interior LED: dos focos que no salen de la carcasa,
   «derrame» = intensidad de la mancha de luz en el suelo al abrir, «led» = brillo de las tiras, «realce» = brillo del alimento bajo el cursor */
const LUZ = {
  claro: { clave: 2.7, claveColor: 0xfff1e0, entorno: 1.0, exposicion: 1.0 },
  oscuro: { clave: 1.9, claveColor: 0xffdcb8, entorno: 1.0, exposicion: 1.25 },   /* de noche, la luz cálida de las lámparas del mercado */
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
/* el siguiente fotograma (o, si el navegador no pinta, por ejemplo en segundo plano, poco después: el montaje no se queda parado) */
const nextFrame = () => new Promise(r => { let done = false; const go = () => { if (!done) { done = true; r(); } }; requestAnimationFrame(go); setTimeout(go, 120); });
function loadImg(src) { return new Promise(res => { const i = new Image(); i.decoding = "async"; i.onload = () => res(i); i.onerror = () => res(null); i.src = src; }); }

/* ======================= arranque ======================= */
let THREE, RoundedBoxGeometry, BGU, EffectComposer, RenderPass, UnrealBloomPass, OutputPass, PAS, PAP, ACT;
let app = null, booting = false;

function setStatus(t) { statusEl.textContent = t; }
/* sin escena 3D: la nevera dibujada con el calendario y la lista encima (enlace y botón reales) y los recursos debajo */
function fallback() {
  stage.dataset.state = "fallback"; stage.dataset.fase = "llegada"; doorBtn.hidden = true; spotsBox.textContent = ""; setStatus("");
  track.classList.remove("is-recorrido");
  for (const el of [calLink, listBtn]) el.style.transform = el.style.width = el.style.height = "";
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
  const [rb, bgu, pas, pap, act] = await Promise.all([
    import("three/addons/geometries/RoundedBoxGeometry.js"),
    import("three/addons/utils/BufferGeometryUtils.js"),
    import("./nevera-pasillo.js"),
    import("./nevera-papel.js"),
    import("./nevera-activos.js"),
  ]);
  RoundedBoxGeometry = rb.RoundedBoxGeometry; BGU = bgu; PAS = pas; PAP = pap; ACT = act;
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
  const forced = new URLSearchParams(location.search).get("calidad");   /* ?calidad=alta|media|baja, o «ninguna» para ver el respaldo sin 3D */
  const tier = forced === "ninguna" ? null : ["alta", "media", "baja"].includes(forced) ? forced : detectTier();
  if (!tier) { booting = false; return fallback(); }
  if (stage.dataset.state !== "slow") stage.dataset.state = "loading";
  setStatus(TXT.cargando);
  let imgs;
  try {
    [, imgs] = await Promise.all([
      loadThree(QUALITY[tier].post),
      Promise.all([loadImg("assets/etiquetado/tabla.png"), loadImg("assets/nutriscore/logo.png")]),
    ]);
    await ACT.leerManifest();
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
/* luz suave en la pared del fondo, detrás de la nevera: el final del pasillo se lee como un destino iluminado */
function wallGlow() {
  const S = 256, [c, x] = cv(S, S), g = x.createRadialGradient(S / 2, S * 0.56, 0, S / 2, S * 0.56, S * 0.5);
  g.addColorStop(0, "rgba(255,226,190,1)"); g.addColorStop(0.45, "rgba(255,226,190,0.5)"); g.addColorStop(1, "rgba(255,226,190,0)");
  x.fillStyle = g; x.fillRect(0, 0, S, S); return c;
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
function chickpeaArt(x, X, Y, R) {
  const g = x.createRadialGradient(X - R * 0.35, Y - R * 0.35, R * 0.1, X, Y, R); g.addColorStop(0, "#f1d9a6"); g.addColorStop(1, "#c79a55");
  x.fillStyle = g; x.beginPath(); x.arc(X, Y, R, 0, TAU); x.fill();
  x.strokeStyle = "rgba(120,80,30,0.5)"; x.lineWidth = 2; x.beginPath(); x.arc(X + R * 0.35, Y - R * 0.2, R * 0.5, -1.2, 0.6); x.stroke();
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
function gingham() {
  const S = 128, [c, x] = cv(S, S); x.fillStyle = "#fbf6f0"; x.fillRect(0, 0, S, S); x.fillStyle = "rgba(190,24,36,0.55)";
  for (let i = 0; i < 8; i += 2) { x.fillRect(i * 16, 0, 16, S); x.fillRect(0, i * 16, S, 16); }
  return c;
}
/* hummus visto desde arriba: crema con el surco en espiral de la cuchara, aceite de oliva en el centro, pimentón y perejil.
   Devuelve color y datos (verde = rugosidad: el aceite brilla) */
function hummusTop() {
  const S = 512, [c, x] = cv(S, S), [d, y] = cv(S, S), r = rng(201), C0 = S / 2;
  let g = x.createRadialGradient(C0, C0, 8, C0, C0, C0); g.addColorStop(0, "#e2cb95"); g.addColorStop(0.75, "#d8bf86"); g.addColorStop(1, "#c8aa70");
  x.fillStyle = g; x.fillRect(0, 0, S, S);
  y.fillStyle = "rgb(0,178,0)"; y.fillRect(0, 0, S, S);
  for (let i = 0; i < 900; i++) { x.fillStyle = r() < 0.5 ? "rgba(255,246,220,0.25)" : "rgba(150,112,56,0.12)"; x.beginPath(); x.arc(r() * S, r() * S, 1 + r() * 2.5, 0, TAU); x.fill(); }
  /* surco en espiral: sombra y luz desplazadas */
  for (const [col, off, w] of [["rgba(118,86,38,0.32)", 0, 9], ["rgba(255,246,222,0.5)", 4, 5]]) {
    x.strokeStyle = col; x.lineWidth = w; x.lineCap = "round"; x.beginPath();
    for (let t = 0; t <= 1; t += 0.0025) { const a = t * TAU * 3.1, rr = 46 + t * 186, px = C0 + Math.cos(a) * rr + off, py = C0 + Math.sin(a) * rr + off; if (t) x.lineTo(px, py); else x.moveTo(px, py); }
    x.stroke();
  }
  /* aceite: charco en el centro y un hilo por el surco */
  const oil = (ctx, fill) => { ctx.fillStyle = fill; ctx.beginPath(); for (let i = 0; i <= 40; i++) { const a = i / 40 * TAU, rr = 58 + Math.sin(a * 3 + 1) * 9 + Math.sin(a * 5) * 5; ctx.lineTo(C0 + Math.cos(a) * rr, C0 + Math.sin(a) * rr * 0.92); } ctx.fill(); };
  oil(x, "rgba(196,158,42,0.78)"); oil(y, "rgb(0,26,0)");
  x.strokeStyle = "rgba(201,163,48,0.55)"; y.strokeStyle = "rgb(0,40,0)"; x.lineWidth = y.lineWidth = 6;
  for (const ctx of [x, y]) { ctx.beginPath(); for (let t = 0.06; t <= 0.5; t += 0.004) { const a = t * TAU * 3.1, rr = 46 + t * 186; ctx.lineTo(C0 + Math.cos(a) * rr, C0 + Math.sin(a) * rr); } ctx.stroke(); }
  x.fillStyle = "rgba(255,240,190,0.55)"; x.beginPath(); x.ellipse(C0 - 18, C0 - 20, 18, 9, -0.5, 0, TAU); x.fill();
  /* pimentón y perejil */
  for (let i = 0; i < 420; i++) { const a = r() * TAU, rr = Math.pow(r(), 0.7) * 120; x.fillStyle = `rgba(${178 + r() * 40 | 0},${48 + r() * 30 | 0},${22 + r() * 10 | 0},${0.5 + r() * 0.4})`; x.fillRect(C0 + Math.cos(a) * rr, C0 + Math.sin(a) * rr, 1.5 + r() * 3, 1.5 + r() * 3); }
  for (let i = 0; i < 26; i++) { const a = r() * TAU, rr = 40 + r() * 150; x.fillStyle = r() < 0.5 ? "#3f7a2c" : "#58923a"; x.beginPath(); x.ellipse(C0 + Math.cos(a) * rr, C0 + Math.sin(a) * rr, 3 + r() * 4, 2 + r() * 2, r() * 3, 0, TAU); x.fill(); }
  return [c, d];
}
/* faja de cartón del hummus: sin texto; garbanzos, una rama de olivo y la tarrina dibujada */
function hummusLabel() {
  const W = 1024, H = 200, [c, x] = cv(W, H), r = rng(211);
  x.fillStyle = "#f1e6cf"; x.fillRect(0, 0, W, H);
  for (let i = 0; i < 1400; i++) { x.globalAlpha = 0.07; x.fillStyle = r() < 0.5 ? "#a3865a" : "#fff8e8"; x.fillRect(r() * W, r() * H, 1 + r() * 6, 1); }
  x.globalAlpha = 1; x.fillStyle = "#5f6b2e"; x.fillRect(0, 0, W, 22); x.fillRect(0, H - 22, W, 22);
  x.fillStyle = "#b8452a"; x.fillRect(0, 22, W, 5); x.fillRect(0, H - 27, W, 5);
  const cx = W / 2;
  x.fillStyle = "#e7d5ad"; x.beginPath(); x.ellipse(cx, H / 2 + 6, 120, 48, 0, 0, TAU); x.fill();
  x.fillStyle = "#d9bd84"; x.beginPath(); x.ellipse(cx, H / 2 + 2, 98, 34, 0, 0, TAU); x.fill();
  x.strokeStyle = "rgba(140,104,50,0.45)"; x.lineWidth = 4; x.beginPath(); x.ellipse(cx, H / 2 + 2, 60, 20, 0, 0.4, 5.6); x.stroke();
  x.fillStyle = "#c79a33"; x.beginPath(); x.ellipse(cx - 6, H / 2, 24, 9, 0, 0, TAU); x.fill();
  for (const [dx, dy] of [[-150, 10], [-176, -14], [-128, -20], [152, 14], [176, -10], [134, -22]]) chickpeaArt(x, cx + dx, H / 2 + dy, 15);
  x.strokeStyle = "#4f6a2a"; x.lineWidth = 4; x.beginPath(); x.moveTo(cx + 230, H / 2 + 40); x.quadraticCurveTo(cx + 300, H / 2, cx + 360, H / 2 - 36); x.stroke();
  for (let i = 0; i < 6; i++) { const t = i / 5, px = cx + 236 + t * 118, py = H / 2 + 34 - t * 66; x.fillStyle = i % 2 ? "#6f8a3c" : "#7f9b48"; x.beginPath(); x.ellipse(px, py, 22, 7, -0.6 + (i % 2 ? 0.9 : -0.5), 0, TAU); x.fill(); }
  return c;
}
/* etiqueta de un bote apretable (kétchup, mostaza): color de la marca, óvalo claro y un dibujo, sin texto */
function sauceLabel(base, dark, kind) {
  const W = 512, H = 256, [c, x] = cv(W, H), r = rng(kind === "tomate" ? 221 : 223);
  let g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, base); g.addColorStop(1, dark); x.fillStyle = g; x.fillRect(0, 0, W, H);
  x.fillStyle = "#fbf4e6"; x.beginPath(); x.ellipse(W / 2, H / 2, 150, 92, 0, 0, TAU); x.fill();
  x.strokeStyle = dark; x.lineWidth = 6; x.beginPath(); x.ellipse(W / 2, H / 2, 136, 80, 0, 0, TAU); x.stroke();
  if (kind === "tomate") {
    x.fillStyle = "#d42a1e"; x.beginPath(); x.ellipse(W / 2, H / 2 + 8, 52, 44, 0, 0, TAU); x.fill();
    x.fillStyle = "rgba(255,255,255,0.4)"; x.beginPath(); x.ellipse(W / 2 - 18, H / 2 - 8, 14, 8, -0.6, 0, TAU); x.fill();
    x.fillStyle = "#3f7f2e"; for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; x.beginPath(); x.ellipse(W / 2 + Math.cos(a) * 12, H / 2 - 34 + Math.sin(a) * 6, 14, 5, a, 0, TAU); x.fill(); }
  } else {
    for (let i = 0; i < 60; i++) { const a = r() * TAU, rr = Math.sqrt(r()) * 56; x.fillStyle = r() < 0.5 ? "#c99a1a" : "#e0b532"; x.beginPath(); x.arc(W / 2 + Math.cos(a) * rr, H / 2 + Math.sin(a) * rr * 0.7, 5 + r() * 3, 0, TAU); x.fill(); }
  }
  return c;
}
/* etiqueta de botella de agua: azul con olas y una cordillera; de leche: blanca con franja azul y una gota */
function waterLabel() {
  const W = 512, H = 160, [c, x] = cv(W, H);
  let g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, "#2a6fb4"); g.addColorStop(1, "#174d86"); x.fillStyle = g; x.fillRect(0, 0, W, H);
  x.fillStyle = "#e9f3fb"; x.beginPath(); x.moveTo(0, 104); for (let i = 0; i <= 12; i++) x.lineTo(i / 12 * W, i % 2 ? 62 : 92 + (i % 3) * 6); x.lineTo(W, H); x.lineTo(0, H); x.closePath(); x.fill();
  x.strokeStyle = "rgba(255,255,255,0.7)"; x.lineWidth = 4; for (let k = 0; k < 2; k++) { x.beginPath(); for (let i = 0; i <= 32; i++) x.lineTo(i / 32 * W, 126 + k * 14 + Math.sin(i / 32 * TAU * 4) * 4); x.stroke(); }
  return c;
}
function milkLabel() {
  const W = 512, H = 180, [c, x] = cv(W, H);
  x.fillStyle = "#fbfaf6"; x.fillRect(0, 0, W, H); x.fillStyle = "#2c6ccc"; x.fillRect(0, 0, W, 34); x.fillRect(0, H - 14, W, 14);
  x.fillStyle = "#7fae4a"; x.beginPath(); x.moveTo(0, H - 14); for (let i = 0; i <= 16; i++) x.lineTo(i / 16 * W, H - 34 - Math.sin(i / 16 * Math.PI * 2) * 10); x.lineTo(W, H - 14); x.closePath(); x.fill();
  x.fillStyle = "#2c6ccc"; x.beginPath(); x.moveTo(W / 2, 54); x.bezierCurveTo(W / 2 + 30, 96, W / 2 + 26, 128, W / 2, 128); x.bezierCurveTo(W / 2 - 26, 128, W / 2 - 30, 96, W / 2, 54); x.fill();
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
  const camera = new THREE.PerspectiveCamera(CAMARA.fov.llegada[0], 1, 0.03, 40);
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
    plaster: tex(smoothNoise(256, 16, 23, 236, 255, 3)),
    ao: tex(aoPanel(), { wrap: false }),
    contact: tex(softRect(256, 256, 30, 24, 0.82, 10), { wrap: false }),
    wallAO: tex(softRect(256, 256, 36, 34, 0.5, 14), { wrap: false }),
    blob: tex(radialShadow(0.55), { wrap: false }),
    corner: tex(gradientStrip(0.3), { wrap: false }),
    pool: tex(lightPool(), { wrap: false }),
    glow: tex(wallGlow(), { wrap: false }),
    grille: tex(slots(512, 64, 44, false, "#2b2d2f", "#060707"), { wrap: false }),
    vent: tex(slots(256, 64, 5, true, "#dfe2e4", "#30353a"), { wrap: false }),
    cerealFront: tex(cerealFront(), { wrap: false }),
    cerealSide: tex(cerealSide(imgs.tabla), { wrap: false }),
    cerealBack: tex(cerealPlain(false), { wrap: false }),
    cerealTop: tex(cerealPlain(true), { wrap: false }),
    yogurt: tex(yogurtLabel(imgs.nutri)),
    foil: tex(foilLid(), { wrap: false }),
    steak: tex(steakTop(), { wrap: false }),
    juice: tex(juiceCarton(), { wrap: false }),
    gingham: tex(gingham(), { rep: [3, 3] }),
    hummusLabel: tex(hummusLabel()),
    ketchupLabel: tex(sauceLabel("#c8161d", "#8c0c12", "tomate")),
    mustardLabel: tex(sauceLabel("#f2b818", "#b88407", "mostaza")),
    waterLabel: tex(waterLabel()),
    milkLabel: tex(milkLabel()),
  };
  { const [hc, hd] = hummusTop(); T.hummus = tex(hc, { wrap: false }); T.hummusData = tex(hd, { color: false, wrap: false }); }
  /* el dibujo centrado mira al frente (+z). Los envases de las puertas se ven por detrás (-z): ahí ya cae el centro */
  T.yogurt.offset.x = 0.5; T.hummusLabel.offset.x = 0.5;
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
    crisper: glass({ rough: 0.3, tint: 0xf3f6f7, thick: 0.003, att: 1.2, opacity: 0.62 }),   /* cajones esmerilados */
    bin: glass({ rough: 0.06, tint: 0xeaf5f8, thick: 0.002, att: 1, opacity: 0.16 }),
    led: S({ color: 0xffffff, emissive: 0xf0f6ff, emissiveIntensity: 0, roughness: 0.4, envMapIntensity: 0.3 }),
    wall: S({ color: 0xe8e3da, map: T.plaster, roughness: 0.95, envMapIntensity: 0.5 }),   /* pared del fondo y del pasillo */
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
    chickpea: S({ color: 0xffffff, roughness: 0.5, envMapIntensity: 0.45 }),
    tub: S({ color: 0xf3eee4, roughness: 0.3, envMapIntensity: 0.6 }),
    hummus: S({ map: T.hummus, roughnessMap: T.hummusData, roughness: 1, envMapIntensity: 0.7 }),
    hummusLabel: S({ map: T.hummusLabel, roughness: 0.62, envMapIntensity: 0.4 }),
    lidClear: glass({ rough: 0.05, tint: 0xf4f8f6, thick: 0.002, att: 1.5, env: 0.8, opacity: 0.16 }),
  };
  /* envases de las puertas */
  const R = {
    milk: S({ color: 0xfbfaf5, roughness: 0.35, envMapIntensity: 0.4 }),
    capBlue: S({ color: 0x2c6ccc, roughness: 0.3, envMapIntensity: 0.5 }),
    capWhite: S({ color: 0xf5f5f2, roughness: 0.3, envMapIntensity: 0.5 }),
    juice: S({ map: T.juice, roughness: 0.38, envMapIntensity: 0.5 }),
    juiceTop: S({ color: 0xffa424, roughness: 0.42, envMapIntensity: 0.5 }),
    ketchup: S({ color: 0xb3141a, roughness: 0.18, envMapIntensity: 0.65 }),
    mustard: S({ color: 0xe2b21c, roughness: 0.2, envMapIntensity: 0.65 }),
    jam: S({ color: 0x5c0d18, roughness: 0.14, envMapIntensity: 0.65 }),
    gingham: S({ map: T.gingham, roughness: 0.8 }),
    butter: S({ color: 0xe9c25c, metalness: 0.55, roughness: 0.34, envMapIntensity: 0.6 }),
    water: glass({ rough: 0.03, tint: 0xb9d8ef, thick: 0.03, att: 0.9, env: 0.8, opacity: 0.26 }),
    bottleGlass: glass({ rough: 0.02, tint: 0xf3f8f4, thick: 0.004, att: 1, env: 0.7, opacity: 0.14 }),
    ketchupLabel: S({ map: T.ketchupLabel, roughness: 0.4, envMapIntensity: 0.5 }),
    mustardLabel: S({ map: T.mustardLabel, roughness: 0.4, envMapIntensity: 0.5 }),
    waterLabel: S({ map: T.waterLabel, roughness: 0.3, envMapIntensity: 0.55 }),
    milkLabel: S({ map: T.milkLabel, roughness: 0.55, envMapIntensity: 0.4 }),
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
    chick: blob(0.1, 3.2, 2, 1, v => { if (v.x > 0.55) { v.y *= 1 - (v.x - 0.55) * 0.9; v.z *= 1 - (v.x - 0.55) * 0.9; } }),
  };
  await nextFrame();

  /* ======================= sala ======================= */
  const room = new THREE.Group(); scene.add(room);
  let pool, glowWall;
  {
    /* el suelo y las paredes del pasillo los pone nevera-pasillo.js; aquí, la pared del fondo (la de la nevera) */
    const AW = PAS.PASILLO.pared * 2, AH = PAS.PASILLO.altoPared;
    const back = new THREE.PlaneGeometry(AW, AH), buv = back.attributes.uv;
    for (let i = 0; i < buv.count; i++) buv.setXY(i, buv.getX(i) * AW / 3, buv.getY(i) * AH / 2.33);   /* la misma escala que las laterales */
    mesh(back, M.wall, 0, AH / 2, NEV.PARED_Z, room, { cast: false, receive: true });
    mesh(new THREE.BoxGeometry(AW, 0.07, 0.012), M.wall, 0, 0.035, NEV.PARED_Z + 0.006, room, { cast: false, receive: true });
    /* sombras de contacto: bajo la nevera, en la pared de detrás y en la esquina suelo-pared */
    const plane = (w, h, mat) => { const o = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat); room.add(o); return o; };
    const cs = plane(NEV.W + 0.2, NEV.D + NEV.DT + 0.2, decal(T.contact, 0.9)); cs.rotation.x = -Math.PI / 2; cs.position.set(0, 0.0012, (NEV.DT - NEV.D) / 2 - 0.01);
    const wa = plane(NEV.W + 0.36, NEV.H + 0.24, decal(T.wallAO, 0.5)); wa.position.set(0, NEV.H / 2, NEV.PARED_Z + 0.002);
    const cf = plane(AW, 0.36, decal(T.corner, 1)); cf.rotation.x = -Math.PI / 2; cf.position.set(0, 0.0008, NEV.PARED_Z + 0.18);   /* oscuro junto a la pared */
    const cw = plane(AW, 0.36, decal(T.corner, 0.8)); cw.position.set(0, 0.18, NEV.PARED_Z + 0.0015); cw.geometry.rotateZ(Math.PI);  /* oscuro junto al suelo */
    /* la luz de la nevera abierta sobre el suelo (se suma con la del foco que sale por la puerta) */
    pool = plane(1.7, 1.5, decal(T.pool, 0, true)); pool.rotation.x = -Math.PI / 2; pool.position.set(0, 0.0016, NEV.DT + 0.7);
    /* luz en la pared del fondo (de noche se nota; de día apenas) */
    glowWall = plane(3.4, 3.2, decal(T.glow, 0, true)); glowWall.position.set(0, 1.25, NEV.PARED_Z + 0.001); glowWall.renderOrder = 1;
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
  /* 4. tarrina de hummus (ultraprocesados): envase de plástico con faja de cartón y tapa transparente; dentro, la crema
     con el surco en espiral (relieve de verdad, casa con el dibujo), el aceite en el centro, pimentón y unos garbanzos */
  function hummusTub() {
    const g = new THREE.Group(), r = rng(73), R0 = 0.0546;
    const torno = (pts, segs = 64) => new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), segs);
    mesh(torno([[0.0001, 0], [0.049, 0], [0.0505, 0.003], [0.0555, 0.048], [0.0592, 0.0506], [0.0592, 0.0532], [0.0556, 0.0532], [0.0549, 0.047]]), F.tub, 0, 0, 0, g);
    mesh(new THREE.CylinderGeometry(0.0558, 0.0516, 0.036, 64, 1, true), F.hummusLabel, 0, 0.0255, 0, g, { cast: false });
    const top = new THREE.RingGeometry(0.0004, R0, 72, 18).rotateX(-Math.PI / 2), tp = top.attributes.position, tuv = top.attributes.uv;
    for (let i = 0; i < tp.count; i++) {
      const x = tp.getX(i), z = tp.getZ(i), rr = Math.hypot(x, z), a = Math.atan2(z, x);
      const espiral = Math.cos((rr / R0) * 4.26 * TAU - a - 1.68) * 0.0016 * sm(clamp((rr - 0.009) / 0.01, 0, 1)) * (1 - sm(clamp((rr - 0.049) / 0.005, 0, 1)));
      const pozo = -0.0028 * Math.exp(-((rr / 0.014) ** 2)), borde = 0.0024 * sm(clamp((rr - 0.044) / 0.0106, 0, 1));
      tp.setY(i, 0.0462 + espiral + pozo + borde);
      tuv.setXY(i, x / (2 * R0) + 0.5, -z / (2 * R0) + 0.5);
    }
    top.computeVertexNormals();
    mesh(top, F.hummus, 0, 0, 0, g, { cast: false });
    g.add(instanced(G.chick, F.chickpea, 6, (i, p, e, sc, col) => {
      const a = i / 6 * TAU + r() * 0.6, d = 0.02 + r() * 0.016, k = 0.0039 + r() * 0.0005;
      p.set(Math.cos(a) * d, 0.0478 + k * 0.5, Math.sin(a) * d); e.set(r() * TAU, r() * TAU, r() * TAU); sc.set(k, k * 0.9, k * 0.95);
      col.set([0xdcb677, 0xd2a862, 0xe5c58a][(r() * 3) | 0]);
    }));
    mesh(torno([[0.0001, 0.0612], [0.03, 0.0606], [0.05, 0.0588], [0.0578, 0.0566], [0.0607, 0.0546], [0.0607, 0.0508], [0.0598, 0.0508]]), F.lidClear, 0, 0, 0, g, { cast: false });
    shelfBlob(g, 0.16, 0.16, 0, 0);
    return g;
  }
  /* envases de las puertas (los de siempre, con su etiqueta) */
  function milkBottle() {
    const g = new THREE.Group();
    mesh(lathe([[0, 0], [0.036, 0], [0.038, 0.006], [0.038, 0.15], [0.032, 0.185], [0.021, 0.212], [0.019, 0.232], [0, 0.232]], 40, 30), R.bottleGlass, 0, 0, 0, g, { cast: false });
    mesh(lathe([[0, 0.004], [0.0345, 0.004], [0.0352, 0.01], [0.0352, 0.148], [0.0296, 0.18], [0, 0.18]], 40, 20), R.milk, 0, 0, 0, g);
    mesh(new THREE.CylinderGeometry(0.0384, 0.0384, 0.062, 40, 1, true), R.milkLabel, 0, 0.088, 0, g, { cast: false });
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
  function squeeze(mat, h, label) {
    const g = new THREE.Group();
    mesh(lathe([[0, 0], [0.026, 0], [0.028, 0.012], [0.028, h * 0.72], [0.024, h * 0.84], [0.016, h * 0.9], [0, h * 0.9]], 28, 20), mat, 0, 0, 0, g);
    mesh(new THREE.CylinderGeometry(0.0284, 0.0284, h * 0.42, 32, 1, true), label, 0, h * 0.36, 0, g, { cast: false });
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
  function waterBottle() {
    const g = new THREE.Group(), pts = [[0, 0], [0.034, 0], [0.037, 0.008]];
    for (let i = 0; i <= 10; i++) pts.push([0.037 - (i % 2) * 0.0018, 0.02 + i * 0.016]);
    pts.push([0.034, 0.2], [0.02, 0.235], [0.014, 0.25], [0.0135, 0.262], [0, 0.262]);
    mesh(lathe(pts, 40, 60), R.water, 0, 0, 0, g, { cast: false });
    mesh(new THREE.CylinderGeometry(0.0378, 0.0378, 0.05, 40, 1, true), R.waterLabel, 0, 0.12, 0, g, { cast: false });
    mesh(new THREE.CylinderGeometry(0.0155, 0.0155, 0.016, 24), R.capBlue, 0, 0.268, 0, g);
    return g;
  }
  function butter() { const g = new THREE.Group(); mesh(rbox(0.105, 0.034, 0.062, 0.006), R.butter, 0, 0.017, 0, g); return g; }

  /* colocación: arriba (C) los cereales; en medio (B) el yogur y el hummus; abajo (A) la carne. Dentro no hay nada más:
     cada alimento es un recurso */
  const [yA, yB, yC] = NEV.BALDAS;
  const heroes = {
    etiquetado: place(cerealBox(), -0.13, yC, -0.33, -0.2),
    nutriscore: place(yogurtPack(), -0.18, yB, -0.3, 0.18),
    decisiones: place(steakTray(), 0.08, yA, -0.3, 0.06),
    ultraprocesados: place(hummusTub(), 0.17, yB, -0.31, -0.35),
  };
  {
    /* cajones de verdura esmerilados */
    const cy0 = I.y0 + 0.008, ch = yA - 0.012 - cy0, cz0 = NEV.BALDA_Z[0] + 0.012, cz1 = NEV.BALDA_Z[1] - 0.004, cdep = cz1 - cz0, czc = (cz0 + cz1) / 2;
    for (const s of [-1, 1]) {
      const cw = I.x - 0.014, cx = s * (I.x / 2 + 0.001);
      mesh(merge([
        [cw, ch, 0.004, cx, cy0 + ch / 2, cz1], [cw, ch, 0.004, cx, cy0 + ch / 2, cz0],
        [0.004, ch, cdep, cx - cw / 2, cy0 + ch / 2, czc], [0.004, ch, cdep, cx + cw / 2, cy0 + ch / 2, czc], [cw, 0.004, cdep, cx, cy0 + 0.002, czc],
      ]), M.crisper, 0, 0, 0, interior, { cast: false });
      mesh(rbox(cw, 0.016, 0.012, 0.004), M.white, cx, cy0 + ch - 0.008, cz1 + 0.004, interior, { cast: false });
    }
  }
  /* cestos de las puertas. Cada envase lleva el nombre de su entrada del manifest («puertas»): si su modelo está listo,
     no se funde con el resto y se cambia por el modelo cuando llega */
  const conModelo = [];
  {
    const inBin = (d, i, id, o, dx = 0, ry = 0) => {
      const b = d.bins[i], g = new THREE.Group(); g.add(o); g.position.set(b.x + d.s * dx, b.y, b.z); g.rotation.y = ry; d.inside.add(g);
      const e = ACT.entrada("puertas", id); if (e) conModelo.push([g, e]);
    };
    inBin(doorL, 0, "leche", milkBottle(), -0.08); inBin(doorL, 0, "zumo", juice(), 0.03, 0.2); inBin(doorL, 0, "leche", milkBottle(), 0.12);
    inBin(doorL, 1, "ketchup", squeeze(R.ketchup, 0.17, R.ketchupLabel), -0.09); inBin(doorL, 1, "mostaza", squeeze(R.mustard, 0.15, R.mustardLabel), -0.03); inBin(doorL, 1, "mermelada", jamJar(), 0.07);
    inBin(doorL, 2, "mantequilla", butter(), -0.05, 0.1);
    inBin(doorR, 0, "agua", waterBottle(), -0.1); inBin(doorR, 0, "agua", waterBottle(), -0.02, 0.3); inBin(doorR, 0, "agua", waterBottle(), 0.06, -0.2);
    inBin(doorR, 1, "mermelada", jamJar(), -0.08); inBin(doorR, 1, "mostaza", squeeze(R.mustard, 0.13, R.mustardLabel), 0.02);
    inBin(doorR, 2, "mantequilla", butter(), 0.04, -0.1);
  }
  /* los alimentos-recurso con modelo listo en el manifest («interior») */
  const MODELO_INTERIOR = { etiquetado: "cereales", nutriscore: "yogur", decisiones: "carne", ultraprocesados: "hummus" };

  /* lo de dentro no proyecta sombra hacia la sala (la de la ventana): menos trabajo al mover la puerta */
  interior.traverse(o => { o.castShadow = false; });
  doors.forEach(d => d.inside.traverse(o => { o.castShadow = false; }));
  /* lo que no se mueve por separado se funde en una malla por material: menos llamadas de dibujo (en Windows cada una cuesta) */
  const heroSet = new Set([...Object.values(heroes), ...conModelo.map(([g]) => g)]), hitSet = new Set(doorHit);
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
  await nextFrame();

  /* ======================= pasillo de fruta y verdura, y lo que hay pegado en las puertas ======================= */
  const regExt = m => { if (m.envMapIntensity !== undefined) { if (m.userData.env === undefined) m.userData.env = m.envMapIntensity; mats.add(m); } };
  const pasillo = await PAS.crearPasillo({ renderer, escena: scene, calidad: tierName, matPared: M.wall, aniso, avisar: () => wake(), registrar: regExt });
  const papeles = await PAP.crearPapeles({ puertaIzq: doorL.pivot, puertaDer: doorR.pivot, W: NEV.W, frente: NEV.DT, aniso, calidad: tierName, registrar: regExt });
  if (disposed) return { dispose() {} };

  /* datos de los cuatro alimentos-recurso: caja local (para el enlace encima) y materiales (para el realce) */
  const foods = [];
  const links = [...document.querySelectorAll("#lista a[data-food]")];
  scene.updateMatrixWorld(true);
  /* caja (en coordenadas del alimento) y materiales que se iluminan; se vuelve a medir si llega su modelo de verdad */
  function medirAlimento(f) {
    const obj = f.obj; obj.updateMatrixWorld(true);
    const inv = obj.matrixWorld.clone().invert(), box = new THREE.Box3(), b = new THREE.Box3(), m4 = new THREE.Matrix4(), fm = new Set();
    obj.traverse(o => {
      if (!o.isMesh || o.userData.decal || !o.visible) return;
      for (let p = o.parent; p && p !== obj; p = p.parent) if (!p.visible) return;
      (Array.isArray(o.material) ? o.material : [o.material]).forEach(mm => { if (mm.emissive && !mm.transmission && !mm.transparent) fm.add(mm); });
      if (o.isInstancedMesh) return;
      if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
      b.copy(o.geometry.boundingBox).applyMatrix4(m4.multiplyMatrices(inv, o.matrixWorld)); box.union(b);
    });
    for (const m of f.mats || []) m.emissiveIntensity = 0;
    f.box = box; f.center = box.getCenter(new THREE.Vector3()); f.mats = [...fm];
  }
  for (const a of links) {
    const id = a.dataset.food, obj = heroes[id]; if (!obj) continue;
    const f = { id, href: a.getAttribute("href"), title: a.querySelector(".nv-item-t").textContent.trim(), obj, z0: obj.position.z, lift: 0, mats: [], el: null, tag: null, tw: 0, rect: [0, 0, 0, 0] };
    medirAlimento(f); foods.push(f);
  }
  /* modelo de verdad (manifest) en el sitio de la versión hecha por código: misma base, centrado y escalado a «tamano».
     Si no llega o falla, se queda la de código */
  const modelosCargados = new Map();   /* un mismo archivo (las tres botellas de agua) se pide una vez y se clona */
  async function ponerModelo(grupo, e) {
    if (!modelosCargados.has(e.archivo)) modelosCargados.set(e.archivo, ACT.cargarGLTF(e).then(g => ({ scene: g.scene, usado: false })));
    const m = await modelosCargados.get(e.archivo);
    if (disposed) return false;
    const obj = m.usado ? m.scene.clone(true) : m.scene; m.usado = true;
    obj.position.set(0, 0, 0); obj.rotation.set(0, 0, 0); obj.scale.setScalar(1);
    const bx = new THREE.Box3().setFromObject(obj), size = bx.getSize(new THREE.Vector3());
    if (e.giro) obj.rotation.set(...e.giro.map(g => THREE.MathUtils.degToRad(g)));
    const k = (e.tamano || 0.1) / Math.max(size.x, size.y, size.z, 1e-6); obj.scale.setScalar(k);
    bx.setFromObject(obj); const c = bx.getCenter(new THREE.Vector3()); obj.position.set(-c.x, -bx.min.y, -c.z);
    obj.traverse(o => { if (o.isMesh) { o.castShadow = o.receiveShadow = false; for (const m of (Array.isArray(o.material) ? o.material : [o.material])) { if (m.emissive) { m.emissive.set(0xfff2e2); m.emissiveIntensity = 0; } regExt(m); } } });
    for (const ch of grupo.children) if (!ch.userData.decal) ch.visible = false;
    grupo.add(obj);
    return true;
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
  let hdri = null, hdriK = 1;   /* entorno de verdad (manifest), si llega */
  function setEnv(dark) {
    if (!envRoom || envDark !== dark) {
      const old = [envRoom, envStudio]; envRoom = buildEnv("sala", dark); envStudio = buildEnv("estudio", dark); envDark = dark;
      for (const m of studioMats) m.envMap = envStudio.texture;
      old.forEach(t => t && t.dispose());
    }
    scene.environment = (hdri || envRoom).texture;
  }

  /* ---------- tema claro u oscuro (lee los tokens de nevera.css) ---------- */
  let themeDark = false;
  const fogColor = new THREE.Color();
  function applyTheme() {
    const cs = getComputedStyle(document.documentElement), tok = n => cs.getPropertyValue(n).trim();
    themeDark = tok("--nv-dark") === "1";
    const L = themeDark ? LUZ.oscuro : LUZ.claro;
    try {
      M.wall.color.set(tok("--nv-wall") || "#e8e3da");
      fogColor.set(tok("--nv-fog") || "#e2dcd1");
    } catch (e) {}
    /* niebla muy ligera del color del aire de la sala: da profundidad al pasillo y funde su final */
    scene.background = fogColor.clone();
    scene.fog = new THREE.FogExp2(fogColor.getHex(), parseFloat(tok("--nv-fog-d")) || 0.03);
    pasillo.tema(themeDark, { suelo: tok("--nv-floor") || "#d3cbbe" });
    glowWall.material.opacity = themeDark ? 0.3 : 0.05;
    key.intensity = L.clave; key.color.set(L.claveColor);
    renderer.toneMappingExposure = L.exposicion;
    setEnv(themeDark);
    const kH = hdri ? hdriK * (themeDark ? 0.35 : 1) : 1;
    for (const m of mats) m.envMapIntensity = m.userData.env * (studioMats.has(m) ? 1 : L.entorno * kH);   /* el estudio ya se oscurece de noche */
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
  let isOpen = false, hover = null, hoverPapel = null, shadowsDirty = true, last = 0, inView = true, ready = false;
  let peeked = false, peekTimer = 0, peekPapel = false, peekPapelTimer = 0, ticking = false, rafId = 0;
  let Wpx = 1, Hpx = 1, poses = null, fase = stage.dataset.fase || "llegada";
  let journey = null, st = null, mm = null;
  const etiquetas = { llegada: 1, abrir: 1, abierta: 1 };   /* dónde cae cada parada (0–1 del recorrido) */
  const led = { level: 0 };
  const J = { anda: 1, abre: 0 };                     /* recorrido: andar por el pasillo y acercarse a la nevera abierta (0–1) */
  const foco = { w: 0, pose: null, cual: null };      /* acercamiento al calendario o a la lista (0–1) */
  const par = { x: 0, y: 0 }, parGoal = { x: 0, y: 0 };
  const deg = d => THREE.MathUtils.degToRad(d);
  const pose = (pos, mira, fov) => ({ pos: new THREE.Vector3(...pos), mira: new THREE.Vector3(...mira), fov });
  const base = pose([0, 0, 0], [0, 0, 0], 40);

  /* ---------- poses de la cámara (dependen de la forma de la pantalla) ---------- */
  function computePoses() {
    const a = camera.aspect, vert = a < 0.9, i = vert ? 1 : 0, ancho = a > 1.3;
    const fit = (fov, w, h, fh, fw) => { const t = Math.tan(deg(fov / 2)); return Math.max((h / fh) / (2 * t), (w / fw) / (2 * t * a)); };
    /* llegada: la nevera entera a la distancia de uso. En pantallas anchas queda algo a la derecha: el hueco de la
       izquierda es para el corcho de pacientes (FASE 2), sin dibujar todavía */
    const fl = CAMARA.fov.llegada[i], dl = fit(fl, NEV.W, NEV.H, vert ? 0.7 : 0.76, vert ? 0.86 : 0.9);
    const visW = 2 * dl * Math.tan(deg(fl / 2)) * a, xo = ancho ? -Math.min(0.55, visW * 0.085) : 0, my = vert ? 0.84 : 0.9;
    const llegada = pose([xo, my + dl * Math.tan(deg(6)), NEV.DT + dl], [xo, my, 0], fl);
    const inicio = pose([0, CAMARA.ojos[0], CAMARA.inicioZ], [0, 1.0, 0], CAMARA.fov.inicio[i]);
    /* abierta: a la altura de los ojos y mirando un poco hacia abajo, para ver lo que hay en cada balda */
    const fa = CAMARA.fov.abierta[i], da = fit(fa, vert ? 0.92 : 1.62, 1.2, 1, 1);
    const abierta = pose([0, 1.15 + da * Math.tan(deg(9)), -0.25 + da], [0, 1.15, -0.25], fa);
    return { inicio, llegada, abierta };
  }
  /* acercarse al calendario (lo llena) o a la lista (queda en el hueco que deja el panel: a la izquierda en escritorio,
     arriba en el móvil) */
  function poseFoco(cual) {
    const P = cual === "calendario" ? papeles.calendario : papeles.lista, a = camera.aspect, vert = a < 0.9;
    const fov = CAMARA.fov.foco[vert ? 1 : 0], t = Math.tan(deg(fov / 2));
    P.obj.updateMatrixWorld(true);
    const c = P.caja.getCenter(new THREE.Vector3()).applyMatrix4(P.obj.matrixWorld), s = P.caja.getSize(new THREE.Vector3());
    if (cual === "calendario") {
      const d = Math.max((s.y / 0.92) / (2 * t), (s.x / 0.92) / (2 * t * a));
      return pose([c.x, c.y, c.z + d], [c.x, c.y, c.z], fov);
    }
    if (innerWidth >= PANEL.corte) {
      const libre = 1 - (PANEL.ancho + PANEL.margen * 2) / innerWidth;
      const d = Math.max((s.y / 0.62) / (2 * t), (s.x / (0.8 * libre)) / (2 * t * a)), dx = (1 - libre) / 2 * (2 * d * t * a);
      return pose([c.x + dx, c.y, c.z + d], [c.x + dx, c.y, c.z], fov);
    }
    /* en el móvil: el hueco libre va de debajo de la cabecera (la marca) hasta el borde del panel */
    const arriba = PANEL.cabecera / Math.max(1, innerHeight), libreV = Math.max(0.2, 1 - PANEL.altoMovil - arriba), centro = arriba + libreV / 2;
    const d = Math.max((s.y / (0.8 * libreV)) / (2 * t), (s.x / 0.7) / (2 * t * a)), dy = (0.5 - centro) * (2 * d * t);
    return pose([c.x, c.y - dy, c.z + d], [c.x, c.y - dy, c.z], fov);
  }
  function lerpPose(out, a, b, t) { out.pos.lerpVectors(a.pos, b.pos, t); out.mira.lerpVectors(a.mira, b.mira, t); out.fov = a.fov + (b.fov - a.fov) * t; return out; }

  function resize() {
    const w = Math.max(1, stage.clientWidth), h = Math.max(1, stage.clientHeight);
    const dpr = clamp(Math.min(window.devicePixelRatio || 1, Q.dpr, Math.sqrt(Q.px / (w * h))), 0.6, 3);
    renderer.setPixelRatio(dpr); renderer.setSize(w, h, false);
    if (composer) { composer.setPixelRatio(dpr); composer.setSize(w, h); }
    camera.aspect = w / h; camera.updateProjectionMatrix();
    poses = computePoses(); Wpx = w; Hpx = h;
    if (foco.cual) foco.pose = poseFoco(foco.cual);
    for (const s of spots) if (s.tag) s.tw = s.tag.offsetWidth;
    pasillo.forzar();
    wake();
  }

  /* ---------- puertas: física con inercia, roce, tope y rebote ---------- */
  function command(open) {
    if (open === isOpen) return;
    isOpen = open;
    doorTxt.textContent = open ? TXT.cerrar : TXT.abrir;
    doors.forEach((d, i) => {
      d.mode = open ? "open" : "close"; d.wait = calm() ? 0 : (i === 0 ? FISICA.desfase : 0);
      d.contact = open ? false : d.a <= 0.0005;
    });
    if (!open) setHover(null);
    setFase(open ? "abierta" : (J.anda < 0.97 && journey ? "pasillo" : "llegada"));
    wake();
  }
  /* abierta al instante (al volver de un recurso, con el scroll ya hecho o con «reducir movimiento») */
  function abrirYa() {
    isOpen = true; doorTxt.textContent = TXT.cerrar;
    doors.forEach(d => { d.a = FISICA.abierta; d.v = 0; d.mode = "rest"; d.contact = false; d.pivot.rotation.y = -d.s * d.a; });
    led.level = 1; peeked = true; shadowsDirty = true;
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

  /* ---------- fases: pasillo → llegada → abierta (data-fase en la escena: el CSS cambia los controles) ---------- */
  function setFase(f) {
    if (f === fase) return;
    const prev = fase; fase = f; stage.dataset.fase = f;
    if (f === "llegada" && prev === "pasillo") llegar();
    wake();
  }
  function llegar() {
    /* la primera vez que se llega con ratón, los rótulos del calendario y de la lista se asoman un momento */
    if (peekPapel || calm() || !matchMedia("(hover: hover)").matches) return;
    peekPapel = true; stage.classList.add("is-peek-papel");
    peekPapelTimer = setTimeout(() => stage.classList.remove("is-peek-papel"), 2400);
  }

  /* ---------- recorrido: el scroll mueve una línea de tiempo de GSAP (ScrollTrigger con scrub), sin secuestrarlo ---------- */
  function montarRecorrido() {
    if (!hasGsap()) return;
    gsap.registerPlugin(ScrollTrigger);
    if (CALMA_FORZADA) { J.anda = 1; J.abre = isOpen ? 1 : 0; setFase(isOpen ? "abierta" : "llegada"); return; }
    mm = gsap.matchMedia();
    mm.add("(prefers-reduced-motion: no-preference)", () => {
      const R = RECORRIDO, tot = R.pasillo + R.llegada + R.abrir + R.abierta;
      track.style.setProperty("--nv-recorrido", tot); track.classList.add("is-recorrido");
      journey = gsap.timeline({ paused: true, defaults: { ease: "none" }, onUpdate: wake });
      journey.fromTo(J, { anda: 0 }, { anda: 1, duration: R.pasillo, ease: "power1.inOut", immediateRender: false })
        .addLabel("llegada")
        .to({}, { duration: R.llegada })
        .addLabel("abrir")
        .fromTo(J, { abre: 0 }, { abre: 1, duration: R.abrir, ease: "power2.inOut", immediateRender: false })
        .addLabel("abierta")
        .to({}, { duration: R.abierta });
      const d = journey.duration();
      for (const k of Object.keys(etiquetas)) etiquetas[k] = journey.labels[k] / d;
      /* la escena se queda quieta justo en la llegada y con la nevera abierta (imán suave del scroll) */
      const paradas = [etiquetas.llegada, etiquetas.abierta];
      st = ScrollTrigger.create({
        trigger: track, start: "top top", end: "bottom bottom", animation: journey, scrub: R.suavizado,
        /* sin inercia: el imán solo actúa cerca de una parada; en el resto, el scroll se queda donde lo deja la persona */
        snap: { snapTo: v => { for (const p of paradas) if (Math.abs(v - p) < R.iman) return p; return v; }, inertia: false, duration: { min: 0.2, max: 0.6 }, delay: 0.14, ease: "power1.inOut" },
        onUpdate: self => { if (!ScrollTrigger.isRefreshing) porScroll(self.progress); },
      });
      /* tras recalcular (al montar, al cambiar de tamaño, al cargar): la escena casa con el scroll real, sin recorrerlo */
      const sync = () => {
        if (!st) return;
        const p = Number.isFinite(st.start) && st.end > st.start ? clamp((window.scrollY - st.start) / (st.end - st.start), 0, 1) : st.progress;
        journey.progress(p); porScroll(p, true);
      };
      ScrollTrigger.addEventListener("refresh", sync);
      ScrollTrigger.refresh();   /* calcula los límites ya (la pista acaba de crecer) y avisa a sync */
      sync();
      return () => { ScrollTrigger.removeEventListener("refresh", sync); st = null; journey = null; track.classList.remove("is-recorrido"); };
    });
    mm.add("(prefers-reduced-motion: reduce)", () => {
      J.anda = 1; J.abre = isOpen ? 1 : 0; setFase(isOpen ? "abierta" : "llegada"); wake();
    });
  }
  function porScroll(p, inicial = false) {
    if (!Number.isFinite(p)) return;   /* ScrollTrigger aún sin medir */
    stage.classList.toggle("is-andando", p > 0.012);
    if (p >= etiquetas.abrir + 0.004 && !isOpen) { if (inicial) abrirYa(); command(true); }
    else if (p < etiquetas.abrir - 0.02 && isOpen) command(false);
    setFase(p < etiquetas.llegada - 0.035 ? "pasillo" : isOpen ? "abierta" : "llegada");
    wake();
  }
  /* ir a una parada (o a un punto 0–1 del recorrido): con recorrido se mueve el scroll y la cámara lo sigue con suavidad;
     «inmediato» = sin recorrerlo */
  function irA(nombre, inmediato = false) {
    if (!journey || !st) return false;
    const p = typeof nombre === "number" ? clamp(nombre, 0, 1) : etiquetas[nombre], y = st.start + (st.end - st.start) * p;
    window.scrollTo({ top: Math.round(y), behavior: "instant" });
    if (inmediato) { ScrollTrigger.update(); const tw = st.getTween && st.getTween(); if (tw) tw.progress(1); journey.progress(p); porScroll(p, true); }
    return true;
  }
  /* abrir o cerrar (botón, teclado o pulsar la puerta) */
  function pedir(open) {
    if (irA(open ? "abierta" : "llegada")) return;
    command(open);
  }
  /* «Saltar el recorrido»: un fundido corto y la nevera delante; con «reducir movimiento», sin fundido */
  async function saltar() {
    if (!journey) { setFase(isOpen ? "abierta" : "llegada"); return; }
    if (!calm()) await velo(true, 0.12);
    irA("llegada", true); wake();
    if (!calm()) velo(false, 0.32);
  }

  /* ---------- acercamientos (calendario y lista) ---------- */
  let focoTween = null;
  function enfocar(cual, antes = 0) {
    return new Promise(res => {
      foco.cual = cual; foco.pose = poseFoco(cual); quieto(true);
      setHover(null); hoverPapel = null;
      if (focoTween) focoTween.kill();
      if (calm() || !window.gsap) { foco.w = 1; wake(); res(); return; }
      const dur = CAMARA.acercar[cual];
      focoTween = gsap.to(foco, { w: 1, duration: dur, ease: "power3.inOut", onUpdate: wake, onComplete: () => { focoTween = null; } });
      gsap.delayedCall(Math.max(0, dur - antes), res);
    });
  }
  function volver() {
    if (focoTween) focoTween.kill();
    quieto(false);   /* los controles vuelven ya (el foco regresa al botón de la lista) mientras la cámara se aleja */
    const fin = () => { foco.w = 0; foco.cual = null; foco.pose = null; wake(); };
    if (calm() || !window.gsap) { fin(); return; }
    focoTween = gsap.to(foco, { w: 0, duration: CAMARA.acercar.volver, ease: "power3.inOut", onUpdate: wake, onComplete: fin });
  }

  /* ---------- cámara: recorrido + apertura + acercamiento + paralaje ---------- */
  function stepCamera(dt) {
    const P = poses; let busy = false;
    const w = J.anda, wx = w * w * w;   /* el paso lateral (hueco del corcho) llega al final del pasillo */
    base.pos.set(lerp(P.inicio.pos.x, P.llegada.pos.x, wx), lerp(P.inicio.pos.y, P.llegada.pos.y, w), lerp(P.inicio.pos.z, P.llegada.pos.z, w));
    base.mira.set(lerp(P.inicio.mira.x, P.llegada.mira.x, wx), lerp(P.inicio.mira.y, P.llegada.mira.y, w), lerp(P.inicio.mira.z, P.llegada.mira.z, w));
    base.fov = lerp(P.inicio.fov, P.llegada.fov, w);
    if (J.abre > 0) lerpPose(base, base, P.abierta, J.abre);
    if (foco.w > 0 && foco.pose) lerpPose(base, base, foco.pose, foco.w);
    if (calm()) { par.x = par.y = 0; }
    else { busy = damp(par, "x", parGoal.x, 0.5, dt) || busy; busy = damp(par, "y", parGoal.y, 0.5, dt) || busy; }
    const k = 1 - foco.w;
    camera.position.set(base.pos.x + par.x * CAMARA.paralaje[0] * k, base.pos.y - par.y * CAMARA.paralaje[1] * k, base.pos.z);
    camera.lookAt(base.mira);
    if (Math.abs(camera.fov - base.fov) > 1e-3) { camera.fov = base.fov; camera.updateProjectionMatrix(); }
    return busy;
  }

  /* ---------- realce de alimentos y papeles; luz interior ---------- */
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
  function stepPapers(dt) {
    let busy = false;
    for (const p of papelSpots) {
      busy = damp(p, "lift", hoverPapel === p.id && !foco.cual ? 1 : 0, calm() ? 0 : 0.09, dt) || busy;
      p.P.obj.position.z = p.z0 + (calm() ? 0 : p.lift * CAMARA.papel);
      p.P.obj.rotation.x = calm() ? 0 : -p.lift * 0.05;
      p.P.mat.emissiveIntensity = p.lift * 0.06;
    }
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

  /* ---------- enlaces y botones reales encima de lo que se pulsa ---------- */
  spotsBox.textContent = "";
  const spots = [];
  for (const [i, f] of foods.entries()) {
    const li = document.createElement("li"), a = document.createElement("a"), tag = document.createElement("span");
    a.className = "nv-spot"; a.href = f.href; a.dataset.food = f.id; a.draggable = false; a.style.setProperty("--i", i);
    tag.className = "nv-tag"; tag.textContent = f.title;
    a.append(tag); li.append(a); spotsBox.append(li); f.el = a; f.tag = tag;
    spots.push(f);
    on(a, "pointerenter", e => { if (e.pointerType === "mouse") setHover(f.id); });
    on(a, "pointerleave", e => { if (e.pointerType === "mouse" && hover === f.id) setHover(null); });
    on(a, "focus", () => { if (!isOpen) pedir(true); setHover(f.id); });
    on(a, "blur", () => { if (hover === f.id) setHover(null); });
    on(a, "dragstart", e => e.preventDefault());
    on(a, "click", () => { try { sessionStorage.setItem("nevera-abierta", "1"); } catch (e) {} });   /* al volver del recurso, la nevera sigue abierta */
  }
  const papelSpots = [
    { id: "calendario", el: calLink, P: papeles.calendario },
    { id: "lista", el: listBtn, P: papeles.lista },
  ].map(p => ({ ...p, tag: $(".nv-tag", p.el), tw: 0, lift: 0, z0: p.P.obj.position.z, box: p.P.caja, rect: [0, 0, 0, 0], papel: true }));
  for (const p of papelSpots) {
    spots.push(p);
    on(p.el, "pointerenter", e => { if (e.pointerType === "mouse") { hoverPapel = p.id; wake(); } });
    on(p.el, "pointerleave", e => { if (e.pointerType === "mouse" && hoverPapel === p.id) { hoverPapel = null; wake(); } });
    on(p.el, "focus", () => { if (fase === "pasillo") saltar(); hoverPapel = p.id; wake(); });
    on(p.el, "blur", () => { if (hoverPapel === p.id) { hoverPapel = null; wake(); } });
  }
  const corners = Array.from({ length: 8 }, () => new THREE.Vector3()), m4 = new THREE.Matrix4();
  function placeSpots() {
    for (const f of spots) {
      if (!f.papel && !isOpen && !f.rect[2]) continue;
      const b = f.box; m4.copy(f.papel ? f.P.obj.matrixWorld : f.obj.matrixWorld);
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
      /* el rótulo no se sale de la escena */
      if (f.tw) { const left = cx - f.tw / 2, fixd = Math.round(clamp(left, 10, Wpx - 10 - f.tw) - left); if (fixd !== f.fix) { f.fix = fixd; f.tag.style.translate = `${fixd}px 0`; } }
      r[0] = L; r[1] = T2; r[2] = Wr; r[3] = Hr;
    }
  }

  /* ---------- puntero: paralaje y pulsar la puerta ---------- */
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  let down = null, hitQ = null, hitBusy = false;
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
    parGoal.x = clamp((e.clientX - r.left) / r.width * 2 - 1, -1, 1);
    parGoal.y = clamp((e.clientY - r.top) / r.height * 2 - 1, -1, 1);
    wake();
  });
  on(stage, "pointerleave", () => { parGoal.x = parGoal.y = 0; wake(); });
  on(canvas, "pointerdown", e => { if (e.button === 0) down = { x: e.clientX, y: e.clientY, t: performance.now() }; });
  on(canvas, "pointermove", e => {
    if (e.pointerType !== "mouse" || fase === "pasillo" || foco.cual) { if (stage.dataset.hit) stage.dataset.hit = ""; return; }
    hitQ = e; if (hitBusy) return; hitBusy = true;
    requestAnimationFrame(() => { hitBusy = false; if (disposed || !hitQ) return; const hit = pick(hitQ, doorTargets()); hitQ = null; stage.dataset.hit = hit ? "door" : ""; });
  });
  on(canvas, "pointerup", e => {
    const d = down; down = null;
    if (!d || fase === "pasillo" || foco.cual) return;
    const click = Math.hypot(e.clientX - d.x, e.clientY - d.y) < 8 && performance.now() - d.t < 600;
    if (click && pick(e, doorTargets())) pedir(!isOpen);
  });
  on(canvas, "pointerleave", () => { stage.dataset.hit = ""; });

  /* ---------- teclado y botones ---------- */
  on(doorBtn, "click", () => pedir(!isOpen));
  on(document, "keydown", e => {
    if (e.key === "Escape" && isOpen && !panel.open && stage.contains(document.activeElement)) { e.preventDefault(); pedir(false); doorBtn.focus({ preventScroll: true }); }
  });

  /* ---------- bucle de dibujo: solo cuando algo se mueve (en el reloj de GSAP si está, para ir a la par del scroll) ---------- */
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
    if (!ready || ticking || disposed || !inView || document.hidden) return;
    ticking = true; last = performance.now() - 16;
    if (window.gsap) gsap.ticker.add(frame); else rafId = requestAnimationFrame(frameRaf);
  }
  function stop() { ticking = false; if (window.gsap) gsap.ticker.remove(frame); cancelAnimationFrame(rafId); rafId = 0; }
  function frameRaf() { rafId = 0; frame(); if (ticking) rafId = requestAnimationFrame(frameRaf); }
  function frame() {
    if (disposed) { stop(); return; }
    const now = performance.now(), ms = now - last, dt = Math.min(0.05, Math.max(0.001, ms / 1000)); last = now;
    let busy = stepDoors(dt);
    if (!journey) busy = damp(J, "abre", isOpen ? 1 : 0, calm() ? 0 : 0.55, dt) || busy;   /* sin recorrido, la cámara se acerca sola */
    if (stepCamera(dt)) busy = true;
    if (stepFoods(dt)) busy = true;
    if (stepPapers(dt)) busy = true;
    if (stepLights(dt)) busy = true;
    pasillo.actualizar(camera);
    const shown = isOpen && openness() > 0.7;
    if (shown !== stage.classList.contains("is-open")) stage.classList.toggle("is-open", shown);
    /* la primera vez que se abre, con ratón, las etiquetas de los alimentos se asoman en cascada (en táctil, siempre a la vista) */
    if (shown && !peeked && matchMedia("(hover: hover)").matches) {
      peeked = true; stage.classList.add("is-peek"); peekTimer = setTimeout(() => stage.classList.remove("is-peek"), 2600);
    }
    if (shadowsDirty) { renderer.shadowMap.needsUpdate = true; shadowsDirty = false; }
    render();
    placeSpots();
    if (busy) govern(ms); else stop();
  }

  /* ---------- tamaño, visibilidad, tema ---------- */
  const ro = new ResizeObserver(() => resize()); ro.observe(stage);
  const io = new IntersectionObserver(es => { inView = es[0].isIntersecting; if (inView) wake(); else stop(); }); io.observe(stage);
  on(document, "visibilitychange", () => { if (document.hidden) stop(); else wake(); });
  const mo = new MutationObserver(applyTheme); mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  on(matchMedia("(prefers-color-scheme: dark)"), "change", applyTheme);
  on(matchMedia("(prefers-reduced-motion: reduce)"), "change", () => { if (calm()) { doors.forEach(d => { if (d.mode !== "rest") { d.a = d.mode === "open" ? FISICA.abierta : 0; d.mode = "rest"; d.pivot.rotation.y = -d.s * d.a; } }); } wake(); });
  on(window, "storage", e => { if (e.key === "academia-tema") { if (e.newValue) document.documentElement.dataset.theme = e.newValue; else delete document.documentElement.dataset.theme; } });
  on(canvas, "webglcontextlost", e => { e.preventDefault(); stop(); fallback(); });
  on(canvas, "webglcontextrestored", () => { dispose(); app = null; main(); });

  /* ---------- primer fotograma: compilar sombreadores sin bloquear y mostrar ---------- */
  applyTheme();
  interior.visible = true; doors.forEach(d => { d.inside.visible = true; });
  resize(); stepCamera(0.016); pasillo.actualizar(camera);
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
  /* al volver de un recurso: abierta, como se dejó (con recorrido, lo decide el scroll) */
  let back = false;
  try { back = sessionStorage.getItem("nevera-abierta") === "1"; sessionStorage.removeItem("nevera-abierta"); } catch (e) {}
  ready = true;
  /* diagnóstico para comprobar la escena (solo con ?debug en la dirección) */
  if (/[?&]debug\b/.test(location.search)) window.nvDebug = { pasillo, camera, J, foco, renderer, scene, papeles, get journey() { return journey; }, get st() { return st; }, get fase() { return fase; }, frame() { last = performance.now() - 16; frame(); } };
  montarRecorrido();
  /* volver justo donde se estaba (al volver de un recurso o al recargar): lo guarda la página al salir */
  let guardado = null;
  try { guardado = JSON.parse(sessionStorage.getItem("nevera-scroll") || "null"); sessionStorage.removeItem("nevera-scroll"); } catch (e) {}
  if (!journey) {
    J.anda = 1;
    if (back) abrirYa();
    J.abre = isOpen ? 1 : 0;
    setFase(isOpen ? "abierta" : "llegada");
    if (guardado && guardado.y > 0) window.scrollTo({ top: guardado.y, behavior: "instant" });
  } else if (guardado && typeof guardado.p === "number" && guardado.y <= st.end + 2) irA(guardado.p, true);
  else if (guardado && guardado.y > st.end) { window.scrollTo({ top: guardado.y, behavior: "instant" }); ScrollTrigger.update(); journey.progress(1); porScroll(1, true); }
  else if (back && !isOpen) irA("abierta", true);
  stepDoors(0.016); stepLights(0.016); stepCamera(0.016); pasillo.actualizar(camera);
  renderer.shadowMap.needsUpdate = true; shadowsDirty = false; render(); placeSpots();
  await nextFrame();
  if (disposed) return { dispose };
  stage.dataset.state = "ready"; doorBtn.hidden = false; setStatus("");
  resize();
  /* la lista de la compra escrita a mano en el papel, con lo que haya marcado */
  listasListas.then(() => escribirLista()).catch(() => {});
  /* los modelos de verdad, sin prisa: solo si hay recorrido (sin él, el pasillo no se ve) */
  if (journey) setTimeout(() => { if (!disposed) pasillo.cargarEscaneos(camera); }, 600);
  pasillo.cargarSuperficies();
  cargarEntorno();
  cargarPared();
  cargarModelosNevera();

  /* modelos de verdad de los alimentos-recurso y de los envases de las puertas (manifest), si los hay */
  async function cargarModelosNevera() {
    let cambio = false;
    for (const f of foods) {
      const e = ACT.entrada("interior", MODELO_INTERIOR[f.id]); if (!e) continue;
      try { if (await ponerModelo(f.obj, e)) { medirAlimento(f); cambio = true; } } catch (err) { console.warn("Nevera: no se pudo cargar el modelo de", MODELO_INTERIOR[f.id], err); }
    }
    for (const [g, e] of conModelo) {
      try { if (await ponerModelo(g, e)) cambio = true; } catch (err) { console.warn("Nevera: no se pudo cargar el modelo de", e.archivo, err); }
    }
    if (cambio && !disposed) { applyTheme(); wake(); }
  }
  /* la pared de verdad (manifest), si la hay: la misma escala en el fondo y en los laterales (3 × 2,33 m por unidad de uv) */
  async function cargarPared() {
    const e = ACT.entrada("superficies", "pared"); if (!e) return;
    try {
      const k = e.metros || 2, map = await ACT.cargarTextura(e.archivo, true);
      if (disposed) { map.dispose(); return; }
      map.repeat.set(3 / k, 2.33 / k); map.anisotropy = aniso; M.wall.map = map; T.paredReal = map;
      if (e.normal) { const nm = await ACT.cargarTextura(e.normal, false); nm.repeat.copy(map.repeat); M.wall.normalMap = nm; T.paredRealN = nm; }
      M.wall.needsUpdate = true; wake();
    } catch (err) { console.warn("Nevera: no se pudo cargar la pared", err); }
  }

  /* el entorno de verdad (HDRI del manifest), si lo hay: sustituye a la sala dibujada en los reflejos */
  async function cargarEntorno() {
    const e = ACT.entrada("entorno", "hdri"); if (!e) return;
    try { const rt = await ACT.cargarHDR(renderer, e); if (disposed) { rt.dispose(); return; } hdri = rt; hdriK = e.intensidad || 1; applyTheme(); }
    catch (err) { console.warn("Nevera: no se pudo cargar el entorno", err); }
  }
  function escribirLista() { const s = semanaElegida(); if (s) papeles.lista.escribir(s.items, marcadas); wake(); }

  /* ---------- limpieza: libera la memoria de la tarjeta gráfica al salir ---------- */
  function dispose() {
    if (disposed) return; disposed = true;
    stop(); clearTimeout(peekTimer); clearTimeout(peekPapelTimer); ac.abort(); ro.disconnect(); io.disconnect(); mo.disconnect();
    if (focoTween) focoTween.kill();
    if (mm) mm.revert();
    pasillo.dispose(); papeles.dispose();
    const seen = new Set();
    scene.traverse(o => {
      if (o.geometry && !seen.has(o.geometry)) { seen.add(o.geometry); o.geometry.dispose(); }
      const ms = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : [];
      ms.forEach(m => { if (seen.has(m)) return; seen.add(m); m.dispose(); });
    });
    Object.values(T).forEach(t => t.dispose()); Object.values(G).forEach(g => g.dispose());
    if (envRoom) envRoom.dispose(); if (envStudio) envStudio.dispose(); if (hdri) hdri.dispose();
    if (composer) { composer.renderTarget1.dispose(); composer.renderTarget2.dispose(); composer.passes.forEach(p => p.dispose && p.dispose()); }
    renderer.dispose(); renderer.forceContextLoss(); canvas.remove();
    spotsBox.textContent = ""; stage.classList.remove("is-open", "is-peek", "is-peek-papel"); doorBtn.hidden = true;
    for (const el of [calLink, listBtn]) el.style.transform = el.style.width = el.style.height = "";
    quieto(false);
  }
  return { dispose, enfocar, volver, escribirLista, saltar, progreso: () => (st ? st.progress : null) };
}

/* ======================= fuera de la escena: velo, panel de la lista y arranque ======================= */
/* velo del color del papel para los cortes (saltar el recorrido, ir a la planificación) */
function velo(on, s = 0.2) {
  if (!veil) return Promise.resolve();
  if (calm() || !window.gsap) { veil.style.opacity = on ? "1" : "0"; veil.style.visibility = on ? "visible" : "hidden"; return Promise.resolve(); }
  return new Promise(res => gsap.to(veil, { autoAlpha: on ? 1 : 0, duration: s, ease: on ? "power1.out" : "power2.out", onComplete: res, overwrite: true }));
}
/* mientras la cámara está en un acercamiento o el panel está abierto, la página no se desplaza */
function quieto(on) { document.documentElement.classList.toggle("nv-quieto", on); }

/* ---------- lista de la compra: datos (nevera-listas.js), semanas y casillas ---------- */
let listas = [], semana = 0;
const marcadas = leerMarcadas();
const listasListas = obtenerListasCompra().then(l => { listas = Array.isArray(l) ? l : []; pintarSemanas(); return listas; }).catch(e => { console.warn("Nevera: no se pudieron leer las listas de la compra", e); listas = []; pintarSemanas(); });
function semanaElegida() { return listas[semana] || null; }
function pintarSemanas() {
  semanaSel.textContent = "";
  listas.forEach((s, i) => semanaSel.append(new Option(s.nombre, String(i))));
  semanaSel.value = String(semana); semanaSel.disabled = listas.length < 2;
  pintarItems();
}
function pintarItems() {
  const s = semanaElegida(); itemsUl.textContent = "";
  if (!s) return;
  for (const it of s.items) {
    const li = document.createElement("li"), lab = document.createElement("label"), inp = document.createElement("input"), box = document.createElement("span"), t = document.createElement("span");
    inp.type = "checkbox"; inp.checked = marcadas.has(it.id); li.className = "nv-item-compra" + (inp.checked ? " on" : "");
    box.className = "nv-check"; box.setAttribute("aria-hidden", "true");
    box.innerHTML = '<svg viewBox="0 0 24 24"><path d="M6 12.5l4 4 8-9"/></svg>';
    t.className = "nv-item-compra-t"; t.textContent = it.texto;
    inp.addEventListener("change", () => {
      if (inp.checked) marcadas.add(it.id); else marcadas.delete(it.id);
      li.classList.toggle("on", inp.checked); guardarMarcadas(marcadas);
      if (app && app.escribirLista) app.escribirLista();
    });
    lab.append(inp, box, t); li.append(lab); itemsUl.append(li);
  }
}
semanaSel.addEventListener("change", () => { semana = +semanaSel.value || 0; pintarItems(); if (app && app.escribirLista) app.escribirLista(); });

let panelAbierto = false, panelOcupado = false;
async function abrirPanel() {
  if (panelAbierto || panelOcupado) return;
  panelOcupado = true;
  await listasListas;
  if (app && app.enfocar) await app.enfocar("lista", 0.3); else quieto(true);
  panelAbierto = true; panelOcupado = false;
  panel.showModal();
  requestAnimationFrame(() => panel.classList.add("is-in"));
}
function cerrarPanel() {
  if (!panelAbierto) return;
  panelAbierto = false;
  panel.classList.remove("is-in");
  const fin = () => { panel.close(); if (app && app.volver) app.volver(); else quieto(false); listBtn.focus({ preventScroll: true }); };
  if (calm()) fin(); else setTimeout(fin, 150);
}
listBtn.addEventListener("click", abrirPanel);
panelX.addEventListener("click", cerrarPanel);
panel.addEventListener("cancel", e => { e.preventDefault(); cerrarPanel(); });
panel.addEventListener("click", e => {   /* pulsar fuera del panel (en el fondo) lo cierra */
  if (e.target !== panel) return;
  const r = panel.getBoundingClientRect();
  if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) cerrarPanel();
});

/* ---------- el calendario lleva a la planificación: acercamiento, fundido y la vista de la app ---------- */
calLink.addEventListener("click", async e => {
  if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;   /* abrir en otra pestaña: lo de siempre */
  e.preventDefault();
  const href = calLink.href;
  if (app && app.enfocar) await app.enfocar("calendario");
  await velo(true, 0.22);
  location.href = href;
});

/* ---------- «Saltar el recorrido» ---------- */
skipLink.addEventListener("click", async e => {
  e.preventDefault();
  if (app && app.saltar) await app.saltar();
  else {   /* la escena aún carga: el scroll ya queda en la llegada */
    const tot = RECORRIDO.pasillo + RECORRIDO.llegada + RECORRIDO.abrir + RECORRIDO.abierta, y = track.offsetTop + (track.offsetHeight - innerHeight) * RECORRIDO.pasillo / tot;
    window.scrollTo({ top: Math.round(y), behavior: "instant" });
  }
  calLink.focus({ preventScroll: true });
});

/* con recorrido (movimiento permitido y GSAP), la página ya es alta desde el principio: así el scroll no salta al cargar */
if (!calm() && hasGsap()) { const R = RECORRIDO; track.style.setProperty("--nv-recorrido", R.pasillo + R.llegada + R.abrir + R.abierta); track.classList.add("is-recorrido"); stage.dataset.fase = "pasillo"; }
else stage.dataset.fase = "llegada";

/* la posición la recuerda la propia página (sessionStorage): así la escena y el scroll vuelven siempre juntos */
if ("scrollRestoration" in history) history.scrollRestoration = "manual";
/* al salir de la página se guarda dónde se estaba y se libera todo; si el navegador la recupera de su caché, se vuelve a montar */
addEventListener("pagehide", () => {
  try { sessionStorage.setItem("nevera-scroll", JSON.stringify({ y: Math.round(scrollY), p: app && app.progreso ? app.progreso() : null })); } catch (e) {}
  if (app) { app.dispose(); app = null; }
});
addEventListener("pageshow", e => {
  if (!e.persisted) return;
  if (veil) { veil.style.opacity = "0"; veil.style.visibility = "hidden"; }
  quieto(false);
  if (!app) { stage.dataset.state = "loading"; main(); }
});
main();
