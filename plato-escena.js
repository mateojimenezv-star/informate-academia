/* Escena 3D del plato de Harvard: plato, alimentos, botella y vaso. Todo se genera por código (sin descargar modelos):
   formas orgánicas con ruido, texturas pintadas en canvas y materiales físicos (cerámica, cristal, piel brillante).
   Para sustituir una pieza por un modelo .glb: cambia su builder por una carga con GLTFLoader y añade el resultado al grupo de la zona. */
import * as THREE from "three";
import { mergeVertices } from "three/addons/utils/BufferGeometryUtils.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

const TAU = Math.PI * 2;
const BED_Y = 0.2;      /* altura de la superficie de las zonas */
const R_BED = 2.28;     /* radio de las zonas */
const GAP = 0.05;       /* separación angular entre zonas (rad) */
/* x = r·sen θ, z = r·cos θ: verduras a la izquierda, proteína detrás-derecha, cereales delante-derecha */
const SECT = { verduras: [Math.PI, TAU], proteina: [Math.PI / 2, Math.PI], cereales: [0, Math.PI / 2] };
const EXTRA_POS = { aceite: [-3.9, 0.5], agua: [3.9, 0.5] };

function rng(seed) {
  let a = seed >>> 0;
  return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

/* ---------- ruido ---------- */
function hash3(x, y, z) { let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(z | 0, 1274126177); h = Math.imul(h ^ (h >>> 13), 1103515245); return ((h ^ (h >>> 16)) >>> 0) / 4294967295; }
const sm = t => t * t * (3 - 2 * t);
const lerp = (a, b, t) => a + (b - a) * t;
function vnoise(x, y, z) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z), xf = sm(x - xi), yf = sm(y - yi), zf = sm(z - zi);
  const c = (i, j, k) => hash3(xi + i, yi + j, zi + k);
  return lerp(lerp(lerp(c(0, 0, 0), c(1, 0, 0), xf), lerp(c(0, 1, 0), c(1, 1, 0), xf), yf), lerp(lerp(c(0, 0, 1), c(1, 0, 1), xf), lerp(c(0, 1, 1), c(1, 1, 1), xf), yf), zf);
}
function fbm(x, y, z, o = 3) { let a = 0.5, s = 0, f = 1; for (let i = 0; i < o; i++) { s += a * vnoise(x * f, y * f, z * f); f *= 2; a *= 0.5; } return s / 0.875; }

/* ---------- geometrías orgánicas ---------- */
function blob(amp, freq, seed, detail = 3, shape) {
  let g = new THREE.IcosahedronGeometry(1, detail);
  g.deleteAttribute("uv"); g.deleteAttribute("normal"); g = mergeVertices(g);
  const p = g.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const n = fbm(v.x * freq + seed, v.y * freq + seed * 1.7, v.z * freq + seed * 0.3);
    v.multiplyScalar(1 + amp * (n - 0.5) * 2);
    if (shape) shape(v);
    p.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals(); return g;
}
function smoothLathe(pts, segs = 48, n = 36) {
  const c = new THREE.SplineCurve(pts.map(([x, y]) => new THREE.Vector2(x, y)));
  return new THREE.LatheGeometry(c.getPoints(n).map(p => new THREE.Vector2(Math.max(0, p.x), p.y)), segs);
}
function leafGeo(len, wid, curl, seed) {
  const g = new THREE.PlaneGeometry(1, 1, 10, 16), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i) * 2, t = p.getY(i) + 0.5;                       /* u: -1..1 a lo ancho, t: 0..1 a lo largo */
    const w = Math.pow(Math.sin(Math.PI * Math.pow(t, 0.7)), 0.85) * wid / 2;
    const frill = 0.035 * Math.sin(t * 16 + seed) * Math.abs(u) + 0.03 * (fbm(u * 3 + seed, t * 5, seed) - 0.5);
    p.setXYZ(i, u * w, 0.02 + curl * (t - 0.2) * (t - 0.2) + frill + 0.05 * Math.abs(u) * w * 2, t * len - len / 2);
  }
  g.computeVertexNormals(); return g;
}

/* ---------- texturas pintadas en canvas ---------- */
function canvasTex(size, draw, { srgb = true, repeat = null } = {}) {
  const c = document.createElement("canvas"); c.width = c.height = size;
  draw(c.getContext("2d"), size);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  if (repeat) t.repeat.set(repeat[0], repeat[1]);
  return t;
}
const noiseTex = (size, freq, lo, hi, repeat) => canvasTex(size, (x, s) => {
  const img = x.createImageData(s, s);
  for (let j = 0; j < s; j++) for (let i = 0; i < s; i++) {
    const v = Math.max(0, Math.min(255, lo + (hi - lo) * fbm(i / s * freq, j / s * freq, 0, 4))), k = (j * s + i) * 4;
    img.data[k] = img.data[k + 1] = img.data[k + 2] = v; img.data[k + 3] = 255;
  }
  x.putImageData(img, 0, 0);
}, { srgb: false, repeat });
const dimplesTex = repeat => canvasTex(256, (x, s) => {
  const r = rng(5); x.fillStyle = "#b4b4b4"; x.fillRect(0, 0, s, s);
  for (let i = 0; i < 1100; i++) { const px = r() * s, py = r() * s, rad = 2 + r() * 2.2, g = x.createRadialGradient(px, py, 0, px, py, rad); g.addColorStop(0, "#202020"); g.addColorStop(1, "rgba(180,180,180,0)"); x.fillStyle = g; x.beginPath(); x.arc(px, py, rad, 0, TAU); x.fill(); }
}, { srgb: false, repeat });
const poresTex = repeat => canvasTex(256, (x, s) => {
  const r = rng(9); x.fillStyle = "#d2d2d2"; x.fillRect(0, 0, s, s);
  for (let i = 0; i < 260; i++) { const px = r() * s, py = r() * s, rx = 1.5 + r() * 5, ry = 1 + r() * 3.5; x.fillStyle = `rgba(40,40,40,${0.35 + r() * 0.5})`; x.beginPath(); x.ellipse(px, py, rx, ry, r() * 3, 0, TAU); x.fill(); }
}, { srgb: false, repeat });
const crumbColorTex = repeat => canvasTex(256, (x, s) => {
  const r = rng(13); x.fillStyle = "#dcb67f"; x.fillRect(0, 0, s, s);
  for (let i = 0; i < 320; i++) { x.fillStyle = `rgba(${150 + (r() * 40) | 0},${100 + (r() * 30) | 0},${50 + (r() * 20) | 0},${0.18 + r() * 0.3})`; x.beginPath(); x.ellipse(r() * s, r() * s, 1 + r() * 5, 1 + r() * 3, r() * 3, 0, TAU); x.fill(); }
}, { repeat });
const leafTex = () => canvasTex(256, (x, s) => {
  const g = x.createLinearGradient(0, s, 0, 0); g.addColorStop(0, "#356f2d"); g.addColorStop(1, "#74b04c"); x.fillStyle = g; x.fillRect(0, 0, s, s);
  x.strokeStyle = "#bcdc8d"; x.lineCap = "round"; x.lineWidth = 7; x.beginPath(); x.moveTo(s / 2, s); x.lineTo(s / 2, s * 0.04); x.stroke();
  x.lineWidth = 2.4; x.strokeStyle = "#9ccd6c";
  for (let i = 0; i < 9; i++) { const y = s - (i + 1) * s * 0.095; for (const d of [-1, 1]) { x.beginPath(); x.moveTo(s / 2, y); x.quadraticCurveTo(s / 2 + d * s * 0.2, y - s * 0.03, s / 2 + d * s * 0.42, y - s * 0.13); x.stroke(); } }
});
const appleTex = () => canvasTex(256, (x, s) => {
  const img = x.createImageData(s, s);
  for (let j = 0; j < s; j++) for (let i = 0; i < s; i++) {
    const u = i / s, v = j / s, streak = fbm(Math.sin(u * TAU) * 4 + 9, Math.cos(u * TAU) * 4 + 9, v * 1.6, 3), t = Math.max(0, Math.min(1, (streak - 0.35) * 2.2 + (1 - v) * 0.25));
    const k = (j * s + i) * 4;
    img.data[k] = lerp(176, 226, t); img.data[k + 1] = lerp(32, 168, t * t); img.data[k + 2] = lerp(40, 60, t); img.data[k + 3] = 255;
  }
  x.putImageData(img, 0, 0);
});
const sliceMemo = {};
function sliceTex(kind) {
  return sliceMemo[kind] ||= canvasTex(256, (x, s) => {
    const c = s / 2, R = c - 2, r = rng(kind.length * 31);
    const disc = (rad, col) => { x.fillStyle = col; x.beginPath(); x.arc(c, c, rad, 0, TAU); x.fill(); };
    const ring = (rad, col, w) => { x.strokeStyle = col; x.lineWidth = w; x.beginPath(); x.arc(c, c, rad, 0, TAU); x.stroke(); };
    x.fillStyle = "#000"; x.fillRect(0, 0, s, s);
    if (kind === "zanahoria") {
      disc(R, "#e8791a"); disc(R * 0.9, "#f39a3c"); disc(R * 0.42, "#f7b45a"); ring(R * 0.42, "#e98a2c", 3);
      for (let i = 0; i < 28; i++) { const a = i / 28 * TAU; x.strokeStyle = "rgba(255,200,120,.5)"; x.lineWidth = 1.5; x.beginPath(); x.moveTo(c + Math.cos(a) * R * 0.15, c + Math.sin(a) * R * 0.15); x.lineTo(c + Math.cos(a) * R * 0.85, c + Math.sin(a) * R * 0.85); x.stroke(); }
    } else if (kind === "remolacha") {
      disc(R, "#5e0f33"); for (let i = 0; i < 6; i++) ring(R * (0.85 - i * 0.14), i % 2 ? "#b23c72" : "#7a1946", R * 0.09);
      disc(R * 0.08, "#c44f86");
    } else if (kind === "pepino") {
      disc(R, "#3a7433"); disc(R * 0.9, "#d6ebb0"); disc(R * 0.62, "#c3e08f");
      for (let k = 0; k < 3; k++) { const a = k / 3 * TAU + 0.5; for (let i = 0; i < 6; i++) { x.fillStyle = "#f3f3cf"; x.beginPath(); x.ellipse(c + Math.cos(a) * R * 0.3 + (r() - 0.5) * 16, c + Math.sin(a) * R * 0.3 + (r() - 0.5) * 16, 4, 2.2, a, 0, TAU); x.fill(); } }
    } else if (kind === "naranja") {
      disc(R, "#e8861a"); disc(R * 0.94, "#fbf0d4"); disc(R * 0.88, "#f6a62e");
      for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; x.strokeStyle = "#fbf0d4"; x.lineWidth = 3; x.beginPath(); x.moveTo(c, c); x.lineTo(c + Math.cos(a) * R * 0.88, c + Math.sin(a) * R * 0.88); x.stroke(); }
      for (let i = 0; i < 160; i++) { const a = r() * TAU, d = Math.sqrt(r()) * R * 0.82; x.strokeStyle = "rgba(255,225,140,.5)"; x.lineWidth = 1.2; x.beginPath(); x.moveTo(c + Math.cos(a) * d, c + Math.sin(a) * d); x.lineTo(c + Math.cos(a) * (d + 5), c + Math.sin(a) * (d + 5)); x.stroke(); }
      disc(R * 0.05, "#fbf0d4");
    } else { /* tomate */
      disc(R, "#c42b1c"); disc(R * 0.92, "#df4a33");
      for (let k = 0; k < 3; k++) { const a = k / 3 * TAU + 0.3; x.fillStyle = "#f1a85b"; x.beginPath(); x.ellipse(c + Math.cos(a) * R * 0.45, c + Math.sin(a) * R * 0.45, R * 0.3, R * 0.2, a, 0, TAU); x.fill();
        for (let i = 0; i < 7; i++) { x.fillStyle = "#f8e7a8"; x.beginPath(); x.ellipse(c + Math.cos(a) * R * 0.45 + (r() - 0.5) * R * 0.34, c + Math.sin(a) * R * 0.45 + (r() - 0.5) * R * 0.22, 3.2, 1.8, r() * 3, 0, TAU); x.fill(); } }
      disc(R * 0.1, "#f6d8c0");
    }
  });
}

/* ---------- escena ---------- */
export function buildScene() {
  const scene = new THREE.Scene();
  const zones = {};
  const G = {
    sph: new THREE.SphereGeometry(1, 24, 18), cyl: new THREE.CylinderGeometry(1, 1, 1, 24), box: new THREE.BoxGeometry(1, 1, 1), cone: new THREE.ConeGeometry(1, 1, 10),
    bud: blob(0.3, 3, 1, 1), tofu: new RoundedBoxGeometry(1, 1, 1, 3, 0.1), stemTaper: new THREE.CylinderGeometry(0.06, 0.09, 1, 14),
    rice: new THREE.CapsuleGeometry(0.018, 0.055, 4, 8).rotateZ(Math.PI / 2)
  };
  const T = { noise: noiseTex(256, 9, 90, 200), pores: poresTex([1, 1]), crumb: crumbColorTex([1, 1]), dimples: dimplesTex([3, 2]), leaf: leafTex(), apple: appleTex() };
  const newZone = id => (zones[id] = { id, group: new THREE.Group(), mats: new Set(), cur: { glow: 0, dim: 0, lift: 0 }, tgt: { glow: 0, dim: 0, lift: 0 }, baseY: 0 });

  /* material: estándar o físico (si lleva barniz); las opciones de textura son opcionales */
  const mat = (z, color, { rough = 0.65, opacity = 1, env = 0.6, side, map, bump, bumpScale = 1, clear = 0, clearRough = 0.15, metal = 0, glow } = {}) => {
    const o = { color, roughness: rough, metalness: metal, transparent: opacity < 1, opacity, envMapIntensity: env };
    if (map) o.map = map; if (bump) { o.bumpMap = bump; o.bumpScale = bumpScale; } if (side) o.side = side;
    const m = clear ? new THREE.MeshPhysicalMaterial({ ...o, clearcoat: clear, clearcoatRoughness: clearRough }) : new THREE.MeshStandardMaterial(o);
    m.emissive.set(glow ?? (map ? 0x808080 : color)); m.emissiveIntensity = 0; m.userData.o = opacity;
    z.mats.add(m); return m;
  };
  const part = (geo, m, p = [0, 0, 0], s = [1, 1, 1], r = [0, 0, 0], shadow = true) => {
    const o = new THREE.Mesh(geo, m); o.position.set(...p); o.scale.set(...s); o.rotation.set(...r);
    o.castShadow = shadow; o.receiveShadow = true; return o;
  };
  const grp = (...c) => { const g = new THREE.Group(); c.forEach(x => g.add(x)); return g; };
  const lathe = (pts, segs = 40) => new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), segs);

  /* suelo que solo recibe sombra (el fondo es transparente) */
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.ShadowMaterial({ opacity: 0.22 }));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);

  /* plato blanco de cerámica con barniz */
  const plate = new THREE.Mesh(
    lathe([[0, 0], [1.4, 0], [1.5, 0.03], [2.9, 0.3], [3.06, 0.38], [3.04, 0.43], [2.93, 0.445], [2.45, 0.2], [2.3, 0.16], [0, 0.16]], 96),
    new THREE.MeshPhysicalMaterial({ color: 0xfaf8f3, roughness: 0.22, clearcoat: 0.4, clearcoatRoughness: 0.1, envMapIntensity: 0.9, side: THREE.DoubleSide }));
  plate.castShadow = true; plate.receiveShadow = true; scene.add(plate);

  /* divisiones en relieve (del mismo blanco) */
  const divider = (len, angle) => {
    const g = new THREE.Group();
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.16, len), plate.material); body.position.set(0, 0.25, len / 2);
    const top = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, len, 14), plate.material); top.rotation.x = Math.PI / 2; top.position.set(0, 0.33, len / 2);
    [body, top].forEach(m => { m.castShadow = true; m.receiveShadow = true; g.add(m); });
    g.rotation.y = angle; scene.add(g);
  };
  divider(2.5, 0); divider(2.5, Math.PI / 2); divider(2.5, Math.PI);
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.16, 20), plate.material); hub.position.y = 0.25; hub.castShadow = true; scene.add(hub);
  const hubTop = new THREE.Mesh(new THREE.SphereGeometry(0.075, 16, 10), plate.material); hubTop.position.y = 0.33; scene.add(hubTop);

  /* base de cada sección (mismo blanco): permite pulsar toda la sección; alimentos repartidos sin solaparse con semilla fija */
  function fill(z, specs, seed) {
    const [a0, a1] = SECT[z.id];
    z.group.add(part(new THREE.CylinderGeometry(R_BED, R_BED, 0.05, 64, 1, false, a0 + GAP, a1 - a0 - GAP * 2), mat(z, 0xfaf8f3, { rough: 0.22, env: 0.9, clear: 0.4, clearRough: 0.1 }), [0, 0.175, 0], [1, 1, 1], [0, 0, 0], false));
    let placed = [];
    for (let attempt = 0; attempt < 40; attempt++) {
      const rnd = rng(seed + attempt * 977), taken = [], out = [];
      for (const s of specs) {
        for (let t = 0; t < 300; t++) {
          const lo = Math.max(0.1, s.r * 0.4), hi = R_BED - s.r - 0.08;
          const r = Math.sqrt(lo * lo + rnd() * (hi * hi - lo * lo));
          const margin = Math.asin(Math.min(1, (s.r + 0.06) / r));
          if ((a1 - a0) - margin * 2 <= 0) continue;
          const th = a0 + margin + rnd() * ((a1 - a0) - margin * 2), x = r * Math.sin(th), zz = r * Math.cos(th);
          if (taken.some(q => Math.hypot(q.x - x, q.z - zz) < q.r + s.r + 0.02)) continue;
          taken.push({ x, z: zz, r: s.r }); out.push({ s, x, z: zz, rnd }); break;
        }
      }
      if (out.length > placed.length) placed = out;
      if (out.length === specs.length) break;
    }
    for (const p of placed) { const o = p.s.build(p.rnd); o.position.set(p.x, BED_Y, p.z); o.rotation.y = p.rnd() * TAU; z.group.add(o); }
    scene.add(z.group);
  }

  /* montón de piezas pequeñas en una sola malla instanciada, con color distinto por pieza */
  const mound = (geo, m, n, R, H, sc, rnd, { palette, rad = sc[1], flat = false } = {}) => {
    const im = new THREE.InstancedMesh(geo, m, n), mt = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), s = new THREE.Vector3(), col = new THREE.Color();
    for (let i = 0; i < n; i++) {
      const d = R * Math.sqrt(rnd()), a = rnd() * TAU, k = 0.85 + rnd() * 0.3;
      const h = H * Math.pow(Math.max(0, 1 - (d / R) ** 2), 0.7);
      p.set(Math.cos(a) * d, h + rad * k + rnd() * 0.02, Math.sin(a) * d);
      q.setFromEuler(flat ? e.set((rnd() - 0.5) * 0.5, rnd() * TAU, (rnd() - 0.5) * 0.5) : e.set(rnd() * Math.PI, rnd() * Math.PI, rnd() * Math.PI));
      s.set(sc[0] * k, sc[1] * k, sc[2] * k);
      im.setMatrixAt(i, mt.compose(p, q, s));
      if (palette) { col.set(palette[(rnd() * palette.length) | 0]); col.offsetHSL((rnd() - 0.5) * 0.02, (rnd() - 0.5) * 0.06, (rnd() - 0.5) * 0.05); im.setColorAt(i, col); }
    }
    im.castShadow = true; im.receiveShadow = true; im.frustumCulled = false;
    return grp(im);
  };

  /* rodaja con la cara superior pintada (carne, pepitas, anillos) */
  const slice = (z, kind, side, r, h, tilt = 0) => {
    const top = mat(z, 0xffffff, { rough: 0.32, map: sliceTex(kind), clear: kind === "tomate" || kind === "naranja" ? 0.6 : 0.3, clearRough: 0.2 });
    return grp(part(new THREE.CylinderGeometry(r, r, h, 40), [side, top, top], [0, h / 2 + 0.005, 0], [1, 1, 1], [tilt, 0, tilt * 0.6]));
  };

  /* ---- verduras y frutas (½) ---- */
  {
    const z = newZone("verduras");
    const M = {
      bud: mat(z, 0xffffff, { rough: 0.7 }), stem: mat(z, 0x93bb62, { rough: 0.6 }), tomato: mat(z, 0xd2321f, { rough: 0.28, clear: 1, clearRough: 0.12 }), calyx: mat(z, 0x3f8a3a, { rough: 0.6 }),
      apple: mat(z, 0xffffff, { rough: 0.35, map: T.apple, clear: 0.6, clearRough: 0.2, side: THREE.DoubleSide }), brown: mat(z, 0x5a3b22, { rough: 0.8 }),
      orange: mat(z, 0xf08f1c, { rough: 0.5, bump: T.dimples, bumpScale: 1.6, clear: 0.15, clearRough: 0.4 }), leaf: mat(z, 0xffffff, { rough: 0.5, map: T.leaf, side: THREE.DoubleSide }),
      berry: mat(z, 0x44558f, { rough: 0.45, clear: 0.3, clearRough: 0.5 }), berryDark: mat(z, 0x1b2144, { rough: 0.6 }),
      rindCarrot: mat(z, 0xe8791a, { rough: 0.5 }), rindBeet: mat(z, 0x5e0f33, { rough: 0.45 }), rindCuke: mat(z, 0x3a7433, { rough: 0.35, clear: 0.5 }),
      rindOrange: mat(z, 0xe8861a, { rough: 0.55 }), rindTomato: mat(z, 0xc42b1c, { rough: 0.3, clear: 0.6 })
    };
    const tomatoGeo = smoothLathe([[0, 0.02], [0.12, 0.0], [0.2, 0.05], [0.24, 0.13], [0.225, 0.21], [0.16, 0.255], [0.06, 0.24], [0.02, 0.215], [0, 0.22]], 40, 40);
    const appleGeo = smoothLathe([[0, 0.03], [0.1, 0.0], [0.2, 0.05], [0.255, 0.16], [0.245, 0.27], [0.19, 0.335], [0.09, 0.345], [0.03, 0.3], [0, 0.29]], 44, 44);
    const leafA = leafGeo(0.64, 0.38, 0.18, 1), leafB = leafGeo(0.54, 0.34, 0.12, 7);

    const broccoli = rnd => {
      const g = new THREE.Group(), buds = [];
      g.add(part(G.stemTaper, M.stem, [0, 0.15, 0], [1, 0.3, 1]));
      const heads = [[0, 0.46, 0, 0.2], [0.14, 0.38, 0.07, 0.13], [-0.13, 0.37, -0.07, 0.13]];
      heads.forEach(([x, y, zz, R]) => {
        g.add(part(G.stemTaper, M.stem, [x * 0.5, 0.29 + (y - 0.38) * 0.35, zz * 0.5], [0.55, 0.2 + y * 0.2, 0.55], [zz * 0.9, 0, -x * 0.9], false));
        for (let i = 0; i < 24; i++) { const a = rnd() * TAU, ph = Math.acos(1 - rnd() * 0.95), rr = R * (0.7 + rnd() * 0.3); buds.push([x + Math.sin(ph) * Math.cos(a) * rr, y + Math.cos(ph) * rr * 0.75, zz + Math.sin(ph) * Math.sin(a) * rr, 0.035 + rnd() * 0.03]); }
      });
      const im = new THREE.InstancedMesh(G.bud, M.bud, buds.length), mt = new THREE.Matrix4(), c = new THREE.Color(), pal = [0x1f6b34, 0x2d7d3a, 0x3d8f45, 0x25663a, 0x4f9a4a];
      buds.forEach(([x, y, zz, s], i) => { im.setMatrixAt(i, mt.compose(new THREE.Vector3(x, y, zz), new THREE.Quaternion().setFromEuler(new THREE.Euler(rnd() * 6, rnd() * 6, rnd() * 6)), new THREE.Vector3(s, s * 0.9, s))); c.set(pal[(rnd() * pal.length) | 0]); im.setColorAt(i, c); });
      im.castShadow = true; im.receiveShadow = true; im.frustumCulled = false; g.add(im); return g;
    };
    const tomato = () => {
      const g = new THREE.Group(); g.add(part(tomatoGeo, M.tomato));
      for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; g.add(part(G.cone, M.calyx, [Math.cos(a) * 0.06, 0.245, Math.sin(a) * 0.06], [0.025, 0.12, 0.012], [Math.sin(a) * 1.25, -a, -Math.cos(a) * 1.25], false)); }
      g.add(part(G.cyl, M.calyx, [0, 0.265, 0], [0.012, 0.05, 0.012], [0, 0, 0], false)); return g;
    };
    const apple = () => { const g = new THREE.Group(); g.add(part(appleGeo, M.apple)); g.add(part(G.cyl, M.brown, [0.01, 0.37, 0], [0.012, 0.1, 0.012], [0, 0, 0.18], false)); return g; };
    const orange = () => { const g = new THREE.Group(); g.add(part(G.sph, M.orange, [0, 0.215, 0], [0.235, 0.215, 0.235])); g.add(part(G.cyl, M.calyx, [0, 0.43, 0], [0.04, 0.012, 0.04], [0, 0, 0], false)); return g; };
    const carrot = r => { const g = new THREE.Group(); g.add(slice(z, "zanahoria", M.rindCarrot, 0.145, 0.055, (r() - 0.5) * 0.1)); const s2 = slice(z, "zanahoria", M.rindCarrot, 0.14, 0.055, 0.12); s2.position.set(0.05, 0.05, 0.03); g.add(s2); return g; };
    const beet = () => slice(z, "remolacha", M.rindBeet, 0.165, 0.05);
    const cuke = () => { const g = new THREE.Group(); g.add(slice(z, "pepino", M.rindCuke, 0.17, 0.045)); const s2 = slice(z, "pepino", M.rindCuke, 0.16, 0.045, -0.08); s2.position.set(0.06, 0.045, 0.04); g.add(s2); return g; };
    const orangeSlice = () => slice(z, "naranja", M.rindOrange, 0.26, 0.06);
    const tomatoSlice = () => slice(z, "tomate", M.rindTomato, 0.22, 0.055);
    const leaf = r => grp(part(r() > 0.5 ? leafA : leafB, M.leaf, [0, 0, 0], [1, 1, 1], [0, 0, 0]));
    const berries = () => { const g = new THREE.Group(); [[0, 0, 0], [0.11, 0, 0.03], [-0.07, 0, 0.09], [0.04, 0, -0.1], [0.03, 0.09, 0.02]].forEach(([x, y, zz]) => { g.add(part(G.sph, M.berry, [x, 0.065 + y, zz], [0.065, 0.06, 0.065])); g.add(part(G.cyl, M.berryDark, [x, 0.123 + y, zz], [0.02, 0.006, 0.02], [0, 0, 0], false)); }); return g; };

    const specs = [], add = (n, r, build) => { for (let i = 0; i < n; i++) specs.push({ r, build }); };
    add(3, 0.34, broccoli); add(1, 0.27, apple); add(1, 0.25, orange); add(1, 0.27, orangeSlice); add(2, 0.25, tomato); add(1, 0.23, tomatoSlice);
    add(4, 0.3, leaf); add(3, 0.18, beet); add(3, 0.19, carrot); add(2, 0.2, cuke); add(2, 0.17, berries);
    fill(z, specs, 11);
  }

  /* ---- proteína vegetal (¼) ---- */
  {
    const z = newZone("proteina");
    const chickGeo = blob(0.1, 3.2, 2, 2, v => { if (v.x > 0.55) { v.y *= 1 - (v.x - 0.55) * 0.9; v.z *= 1 - (v.x - 0.55) * 0.9; } });
    const beanGeo = blob(0.04, 3, 4, 2, v => { v.y -= 0.35 * v.x * v.x; });
    const walnutGeo = blob(0.2, 5.5, 3, 3), almondGeo = blob(0.03, 3, 6, 2, v => { const t = Math.max(0, v.x); v.y *= 1 - 0.6 * t * t; v.z *= 1 - 0.6 * t * t; });
    const M = {
      chick: mat(z, 0xffffff, { rough: 0.55 }), lentil: mat(z, 0xffffff, { rough: 0.6 }), bean: mat(z, 0xffffff, { rough: 0.28, clear: 0.5, clearRough: 0.2 }),
      tofu: mat(z, 0xf3e9cf, { rough: 0.78, bump: T.noise, bumpScale: 0.6 }), walnut: mat(z, 0xa17c4d, { rough: 0.8, bump: T.noise, bumpScale: 1.4 }), almond: mat(z, 0xab773f, { rough: 0.65, bump: T.noise, bumpScale: 0.9 })
    };
    fill(z, [
      { r: 0.38, build: r => mound(chickGeo, M.chick, 45, 0.32, 0.16, [0.075, 0.07, 0.075], r, { palette: [0xd9b46f, 0xcfa75e, 0xe0c283, 0xc99b55] }) },
      { r: 0.34, build: r => mound(G.sph, M.lentil, 70, 0.28, 0.11, [0.052, 0.02, 0.052], r, { palette: [0x7a5a3a, 0x6a5a34, 0x8a6a40, 0x5f4a2e, 0x9a7a3a], flat: true }) },
      { r: 0.26, build: r => mound(beanGeo, M.bean, 18, 0.2, 0.09, [0.085, 0.05, 0.055], r, { palette: [0x7a1f1c, 0x8a2a24, 0x6a1816] }) },
      { r: 0.26, build: () => grp(part(G.tofu, M.tofu, [0, 0.11, 0], [0.32, 0.22, 0.32]), part(G.tofu, M.tofu, [0.07, 0.32, 0.02], [0.28, 0.2, 0.28], [0, 0.5, 0])) },
      { r: 0.24, build: () => grp(part(G.tofu, M.tofu, [0, 0.11, 0], [0.3, 0.22, 0.3], [0, 0.3, 0])) },
      { r: 0.17, build: () => grp(...[[0, 0], [0.13, 0.05], [-0.04, 0.14]].map(([x, zz], i) => part(walnutGeo, M.walnut, [x, 0.1, zz], [0.11, 0.1, 0.1], [0, i * 2, 0]))) },
      { r: 0.15, build: () => grp(...[[0, 0], [0.13, 0.04], [0.02, -0.12]].map(([x, zz], i) => part(almondGeo, M.almond, [x, 0.065, zz], [0.12, 0.065, 0.075], [0, i * 1.3, 0]))) }
    ], 31);
  }

  /* ---- cereales integrales (¼) ---- */
  {
    const z = newZone("cereales");
    const M = {
      rice: mat(z, 0xffffff, { rough: 0.4, clear: 0.25, clearRough: 0.4 }), quinoa: mat(z, 0xffffff, { rough: 0.55 }),
      crust: mat(z, 0x86521f, { rough: 0.85, bump: T.noise, bumpScale: 1.2 }), crumb: mat(z, 0xffffff, { rough: 0.95, map: T.crumb, bump: T.pores, bumpScale: 2.4 }), seed: mat(z, 0x3d2a18, { rough: 0.5, clear: 0.3 })
    };
    const sliceGeo = (k, depth) => {
      const s = new THREE.Shape(); s.moveTo(-0.4, -0.38); s.lineTo(0.4, -0.38); s.lineTo(0.4, 0.08);
      s.bezierCurveTo(0.6, 0.12, 0.56, 0.48, 0.22, 0.45); s.bezierCurveTo(0.12, 0.52, -0.12, 0.52, -0.22, 0.45); s.bezierCurveTo(-0.56, 0.48, -0.6, 0.12, -0.4, 0.08); s.closePath();
      const geo = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelSize: 0.014, bevelThickness: 0.014, bevelSegments: 3, curveSegments: 20 });
      geo.rotateX(-Math.PI / 2); geo.scale(k, 1, k); return geo;
    };
    const crustGeo = sliceGeo(1, 0.1), crumbGeo = sliceGeo(0.86, 0.125);
    const seedGeo = G.sph;
    const bread = rnd => {
      const g = new THREE.Group();
      for (let i = 0; i < 2; i++) {
        const s = grp(part(crustGeo, M.crust), part(crumbGeo, M.crumb, [0, 0.008, 0]));
        if (i === 1) for (let k = 0; k < 16; k++) { const a = rnd() * TAU, d = Math.sqrt(rnd()) * 0.27; s.add(part(seedGeo, M.seed, [Math.cos(a) * d * 1.05, 0.146, Math.sin(a) * d - 0.04], [0.02, 0.009, 0.012], [0, rnd() * 3, 0], false)); }
        s.position.set(i * 0.04, 0.02 + i * 0.12, i * -0.03); s.rotation.y = i * 0.5; s.scale.setScalar(0.78); g.add(s);
      }
      return g;
    };
    fill(z, [
      { r: 0.44, build: r => mound(G.rice, M.rice, 260, 0.4, 0.2, [1, 1, 1], r, { palette: [0xcaa66a, 0xb98f55, 0xd8b97a, 0xa77c46, 0xdcc08a], rad: 0.02, flat: true }) },
      { r: 0.42, build: bread },
      { r: 0.32, build: r => mound(G.sph, M.quinoa, 230, 0.27, 0.12, [0.024, 0.017, 0.024], r, { palette: [0xe6d3a0, 0xd9c28a, 0xefe0b8, 0xbf8f58, 0xe2cb94], flat: true }) }
    ], 53);
  }

  /* ---- aceite de oliva (botella de cristal) ---- */
  {
    const z = newZone("aceite");
    const glass = mat(z, 0x9db86a, { rough: 0.03, opacity: 0.34, env: 1.6, side: THREE.DoubleSide, clear: 1, clearRough: 0.02 });
    const oil = mat(z, 0xb9a512, { rough: 0.08, opacity: 0.9, env: 1.2, clear: 0.8, clearRough: 0.05 });
    const cap = mat(z, 0x23352a, { rough: 0.35, metal: 0.6, env: 1 });
    const label = mat(z, 0xf1e8d4, { rough: 0.8, side: THREE.DoubleSide }), band = mat(z, 0x8e1b4c, { rough: 0.6, side: THREE.DoubleSide });
    const body = smoothLathe([[0, 0], [0.33, 0], [0.37, 0.06], [0.37, 0.95], [0.34, 1.1], [0.2, 1.32], [0.14, 1.46], [0.14, 1.74], [0.0, 1.74]], 48, 50);
    const liquid = smoothLathe([[0, 0.05], [0.32, 0.05], [0.345, 0.1], [0.345, 0.8], [0.31, 0.93], [0.17, 1.1], [0, 1.1]], 48, 40);
    const g = grp(
      part(body, glass, [0, 0, 0], [1, 1, 1], [0, 0, 0], false), part(liquid, oil, [0, 0, 0], [1, 1, 1], [0, 0, 0], false),
      part(new THREE.CylinderGeometry(0.16, 0.16, 0.2, 28), cap, [0, 1.8, 0]),
      part(new THREE.CylinderGeometry(0.376, 0.376, 0.4, 36, 1, true), label, [0, 0.5, 0], [1, 1, 1], [0, 0, 0], false),
      part(new THREE.CylinderGeometry(0.378, 0.378, 0.06, 36, 1, true), band, [0, 0.62, 0], [1, 1, 1], [0, 0, 0], false));
    g.scale.setScalar(0.85); z.group.add(g);
    z.group.position.set(EXTRA_POS.aceite[0], 0, EXTRA_POS.aceite[1]); scene.add(z.group);
  }

  /* ---- agua (vaso) ---- */
  {
    const z = newZone("agua");
    const wall = mat(z, 0xeaf6ff, { rough: 0.02, opacity: 0.26, env: 1.6, side: THREE.DoubleSide, clear: 1, clearRough: 0.02 });
    const water = mat(z, 0x74c3e8, { rough: 0.05, opacity: 0.58, env: 1.2, clear: 0.6 });
    const ice = mat(z, 0xffffff, { rough: 0.1, opacity: 0.55, env: 1.5, clear: 1 });
    const outer = smoothLathe([[0, 0.0], [0.38, 0.0], [0.4, 0.04], [0.47, 1.12], [0.455, 1.16], [0.43, 1.12], [0.36, 0.14], [0, 0.12]], 48, 40);
    const liquid = smoothLathe([[0, 0.14], [0.36, 0.14], [0.435, 0.96], [0, 0.96]], 48, 20);
    z.group.add(
      part(outer, wall, [0, 0, 0], [1, 1, 1], [0, 0, 0], false), part(liquid, water, [0, 0, 0], [1, 1, 1], [0, 0, 0], false),
      part(G.tofu, ice, [0.1, 0.88, 0.05], [0.22, 0.22, 0.22], [0.4, 0.5, 0.2], false), part(G.tofu, ice, [-0.12, 0.84, -0.08], [0.2, 0.2, 0.2], [0.2, 0.9, 0.5], false));
    z.group.position.set(EXTRA_POS.agua[0], 0, EXTRA_POS.agua[1]); scene.add(z.group);
  }

  /* datos de cada zona: posición de enfoque y objetos que se pueden pulsar */
  const pickables = [];
  scene.updateMatrixWorld(true);
  for (const z of Object.values(zones)) {
    z.baseY = z.group.position.y;
    z.center = new THREE.Box3().setFromObject(z.group).getCenter(new THREE.Vector3());
    z.group.traverse(o => { if (o.isMesh) { o.userData.zone = z.id; pickables.push(o); } });
  }
  return { scene, zones, pickables };
}
