/* Escena 3D del plato para comer saludable (modelo de Harvard), recreando la ilustración de referencia:
   mitad de ensalada (hojas, manzana, tomate cherry, pepino, zanahoria rallada), cuarto de hidratos (quinoa y arroz integral),
   cuarto de proteína (lentejas, garbanzos, tofu), vaso de agua con limón y botella de aceite con vertedor.
   Todo se genera por código: formas orgánicas con ruido, texturas pintadas en canvas y materiales físicos.
   Para usar un modelo fotorrealista (.glb) en una pieza: cambia su builder por una carga con GLTFLoader. */
import * as THREE from "three";
import { mergeVertices } from "three/addons/utils/BufferGeometryUtils.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

const TAU = Math.PI * 2;
const BED_Y = 0.2;      /* altura de la superficie de las zonas */
const R_BED = 2.28;     /* radio de las zonas */
const GAP = 0.05;       /* separación angular entre zonas (rad) */
/* x = r·sen θ, z = r·cos θ (la cámara empieza en +z): verduras a la izquierda, hidratos detrás-derecha, proteína delante-derecha */
const SECT = { verduras: [Math.PI, TAU], cereales: [Math.PI / 2, Math.PI], proteina: [0, Math.PI / 2] };
/* como en la ilustración: el vaso detrás a la izquierda y el aceite detrás a la derecha */
const EXTRA_POS = { agua: [-3.5, -1.9], aceite: [3.5, -1.9] };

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
    v.multiplyScalar(1 + amp * (fbm(v.x * freq + seed, v.y * freq + seed * 1.7, v.z * freq + seed * 0.3) - 0.5) * 2);
    if (shape) shape(v);
    p.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals(); return g;
}
function smoothLathe(pts, segs = 48, n = 36) {
  const c = new THREE.SplineCurve(pts.map(([x, y]) => new THREE.Vector2(x, y)));
  return new THREE.LatheGeometry(c.getPoints(n).map(p => new THREE.Vector2(Math.max(0, p.x), p.y)), segs);
}
/* hoja (espinaca/lechuga): plana sobre XZ, con bordes ondulados y algo de curvatura */
function leafGeo(len, wid, curl, seed) {
  const g = new THREE.PlaneGeometry(1, 1, 12, 20), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i) * 2, t = p.getY(i) + 0.5;
    const w = Math.pow(Math.sin(Math.PI * Math.pow(t, 0.75)), 0.8) * wid / 2;
    const ruffle = 0.03 * Math.sin(t * 20 + seed * 3) * Math.abs(u) * (0.5 + t);
    p.setXYZ(i, u * w, 0.01 + curl * t * t + ruffle + 0.05 * u * u * w, t * len - len / 2);
  }
  g.computeVertexNormals(); return g;
}
/* gajo de manzana: media luna extruida (carne en las caras, piel en el borde) */
function appleSliceGeo() {
  const s = new THREE.Shape(), R = 0.32, r = 0.07, a = 0.95;
  s.absarc(0, 0, R, -a / 2, a / 2, false); s.absarc(0, 0, r, a / 2, -a / 2, true); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.07, bevelEnabled: true, bevelSize: 0.01, bevelThickness: 0.01, bevelSegments: 2, curveSegments: 24 });
  g.rotateX(-Math.PI / 2); g.translate(-0.2, 0.01, 0); return g;
}

/* ---------- texturas pintadas en canvas ---------- */
function canvasTex(size, draw, { srgb = true } = {}) {
  const c = document.createElement("canvas"); c.width = c.height = size;
  draw(c.getContext("2d"), size);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
const noiseTex = (size, freq, lo, hi) => canvasTex(size, (x, s) => {
  const img = x.createImageData(s, s);
  for (let j = 0; j < s; j++) for (let i = 0; i < s; i++) {
    const v = lo + (hi - lo) * fbm(i / s * freq, j / s * freq, 0, 4), k = (j * s + i) * 4;
    img.data[k] = img.data[k + 1] = img.data[k + 2] = v; img.data[k + 3] = 255;
  }
  x.putImageData(img, 0, 0);
}, { srgb: false });
const leafTex = (inner, mid, outer, vein) => canvasTex(256, (x, s) => {
  const g = x.createRadialGradient(s * 0.5, s * 0.4, 4, s * 0.5, s * 0.5, s * 0.72);
  g.addColorStop(0, inner); g.addColorStop(0.5, mid); g.addColorStop(1, outer);
  x.fillStyle = g; x.fillRect(0, 0, s, s);
  x.strokeStyle = vein; x.lineCap = "round"; x.lineWidth = 3.5; x.beginPath(); x.moveTo(s / 2, s); x.lineTo(s / 2, s * 0.05); x.stroke();
  x.lineWidth = 1.5;
  for (let i = 1; i < 6; i++) { const y = s - i * s / 6.5; for (const d of [-1, 1]) { x.beginPath(); x.moveTo(s / 2, y); x.quadraticCurveTo(s / 2 + d * s * 0.2, y - s * 0.03, s / 2 + d * s * 0.42, y - s * 0.1); x.stroke(); } }
});
/* caras de rodajas: pepino, limón y tomate cortado */
function discTex(kind) {
  return canvasTex(256, (x, s) => {
    const c = s / 2, R = c - 2, r = rng(kind.length * 17);
    const disc = (rad, col) => { x.fillStyle = col; x.beginPath(); x.arc(c, c, rad, 0, TAU); x.fill(); };
    x.fillStyle = "#000"; x.fillRect(0, 0, s, s);
    if (kind === "pepino") {
      disc(R, "#2f6a2b"); disc(R * 0.9, "#d9eeb5"); disc(R * 0.6, "#c6e294");
      for (let k = 0; k < 3; k++) { const a = k / 3 * TAU + 0.5; for (let i = 0; i < 6; i++) { x.fillStyle = "#f5f5d5"; x.beginPath(); x.ellipse(c + Math.cos(a) * R * 0.3 + (r() - 0.5) * 16, c + Math.sin(a) * R * 0.3 + (r() - 0.5) * 16, 4.5, 2.4, a, 0, TAU); x.fill(); } }
    } else if (kind === "limon") {
      disc(R, "#f2c919"); disc(R * 0.93, "#fbf6dc"); disc(R * 0.86, "#f7e27a");
      for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; x.strokeStyle = "#fbf6dc"; x.lineWidth = 3.5; x.beginPath(); x.moveTo(c, c); x.lineTo(c + Math.cos(a) * R * 0.86, c + Math.sin(a) * R * 0.86); x.stroke(); }
      for (let i = 0; i < 140; i++) { const a = r() * TAU, d = Math.sqrt(r()) * R * 0.8; x.strokeStyle = "rgba(255,250,200,.6)"; x.lineWidth = 1.2; x.beginPath(); x.moveTo(c + Math.cos(a) * d, c + Math.sin(a) * d); x.lineTo(c + Math.cos(a) * (d + 5), c + Math.sin(a) * (d + 5)); x.stroke(); }
      disc(R * 0.06, "#fbf6dc");
    } else {
      disc(R, "#b72617"); disc(R * 0.9, "#ea4c36");
      for (let k = 0; k < 3; k++) {
        const a = k / 3 * TAU + 0.4, lx = c + Math.cos(a) * R * 0.48, ly = c + Math.sin(a) * R * 0.48;
        x.fillStyle = "#f2c25a"; x.beginPath(); x.ellipse(lx, ly, R * 0.28, R * 0.2, a, 0, TAU); x.fill();
        for (let i = 0; i < 8; i++) { x.fillStyle = "#fbe9b0"; x.beginPath(); x.ellipse(lx + (r() - 0.5) * R * 0.36, ly + (r() - 0.5) * R * 0.26, 3.2, 1.8, r() * 3, 0, TAU); x.fill(); }
      }
      disc(R * 0.1, "#f7e2cf");
    }
  });
}
/* tofu marcado a la plancha: centro crema y bordes dorados */
const tofuTex = () => canvasTex(128, (x, s) => {
  x.fillStyle = "#d29a4e"; x.fillRect(0, 0, s, s);
  const g = x.createRadialGradient(s / 2, s / 2, s * 0.1, s / 2, s / 2, s * 0.62);
  g.addColorStop(0, "#f6ead0"); g.addColorStop(0.6, "#efd9a8"); g.addColorStop(1, "rgba(210,154,78,0)");
  x.fillStyle = g; x.fillRect(0, 0, s, s);
});

/* ---------- escena ---------- */
export function buildScene() {
  const scene = new THREE.Scene();
  const zones = {};
  const G = {
    sph: new THREE.SphereGeometry(1, 24, 16), cyl: new THREE.CylinderGeometry(1, 1, 1, 28), box: new THREE.BoxGeometry(1, 1, 1), cone: new THREE.ConeGeometry(1, 1, 10),
    grain: new THREE.SphereGeometry(1, 8, 6), rice: new THREE.CapsuleGeometry(0.016, 0.05, 3, 6).rotateZ(Math.PI / 2),
    shred: new THREE.CylinderGeometry(1, 1, 1, 6).rotateZ(Math.PI / 2), tofu: new RoundedBoxGeometry(1, 1, 1, 3, 0.08),
    chick: blob(0.1, 3.2, 2, 2, v => { if (v.x > 0.55) { v.y *= 1 - (v.x - 0.55) * 0.9; v.z *= 1 - (v.x - 0.55) * 0.9; } }),
    appleSlice: appleSliceGeo()
  };
  const T = {
    noise: noiseTex(256, 9, 90, 200),
    spinach: leafTex("#5d9b40", "#3f7f2e", "#2b5e22", "#8cbf62"), lettuce: leafTex("#e9f7cc", "#aedb7f", "#4d8c33", "#f1f9dc"),
    cucumber: discTex("pepino"), lemon: discTex("limon"), tomatoCut: discTex("tomate"), tofu: tofuTex()
  };
  const newZone = id => (zones[id] = { id, group: new THREE.Group(), mats: new Set(), cur: { glow: 0, dim: 0, lift: 0 }, tgt: { glow: 0, dim: 0, lift: 0 }, baseY: 0 });

  /* material estándar o físico (con barniz si se indica) */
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
  const polar = (r, th) => [r * Math.sin(th), r * Math.cos(th)];

  /* suelo que solo recibe sombra (el fondo es transparente) */
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.ShadowMaterial({ opacity: 0.22 }));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);

  /* plato blanco de cerámica barnizada */
  const plate = new THREE.Mesh(
    lathe([[0, 0], [1.4, 0], [1.5, 0.03], [2.9, 0.3], [3.06, 0.38], [3.04, 0.43], [2.93, 0.445], [2.45, 0.2], [2.3, 0.16], [0, 0.16]], 96),
    new THREE.MeshPhysicalMaterial({ color: 0xfaf8f3, roughness: 0.22, clearcoat: 0.4, clearcoatRoughness: 0.1, envMapIntensity: 0.9, side: THREE.DoubleSide }));
  plate.castShadow = true; plate.receiveShadow = true; scene.add(plate);

  /* divisiones en relieve del mismo blanco */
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

  /* base blanca de la sección (permite pulsarla entera) */
  const bed = z => { const [a0, a1] = SECT[z.id]; z.group.add(part(new THREE.CylinderGeometry(R_BED, R_BED, 0.05, 64, 1, false, a0 + GAP, a1 - a0 - GAP * 2), mat(z, 0xfaf8f3, { rough: 0.22, env: 0.9, clear: 0.4, clearRough: 0.1 }), [0, 0.175, 0], [1, 1, 1], [0, 0, 0], false)); };

  /* piezas sueltas repartidas sin solaparse (semilla fija: el plato siempre sale igual) */
  function scatter(z, specs, seed, yOff = 0, [a0, a1] = SECT[z.id], rMin = 0.1) {
    let placed = [];
    for (let attempt = 0; attempt < 60; attempt++) {
      const rnd = rng(seed + attempt * 977), taken = [], out = [];
      for (const s of specs) {
        for (let t = 0; t < 300; t++) {
          const lo = Math.max(rMin, s.r * 0.4), hi = R_BED - s.r - 0.08;
          const r = Math.sqrt(lo * lo + rnd() * (hi * hi - lo * lo));
          const margin = Math.asin(Math.min(1, (s.r + 0.06) / r));
          if ((a1 - a0) - margin * 2 <= 0) continue;
          const th = a0 + margin + rnd() * ((a1 - a0) - margin * 2), [x, zz] = polar(r, th);
          if (taken.some(q => Math.hypot(q.x - x, q.z - zz) < q.r + s.r + 0.02)) continue;
          taken.push({ x, z: zz, r: s.r }); out.push({ s, x, z: zz, rnd }); break;
        }
      }
      if (out.length > placed.length) placed = out;
      if (out.length === specs.length) break;
    }
    for (const p of placed) { const o = p.s.build(p.rnd); o.position.set(p.x, BED_Y + yOff, p.z); o.rotation.y = p.rnd() * TAU; z.group.add(o); }
  }

  /* montón que rellena una porción del compartimento (granos, legumbres): una malla instanciada, más alta en el centro */
  const pile = (z, geo, m, n, [a0, a1], [r0, r1], H, sc, rnd, { palette, flat = true, rad = sc[1] } = {}) => {
    const im = new THREE.InstancedMesh(geo, m, n), mt = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), s = new THREE.Vector3(), col = new THREE.Color();
    for (let i = 0; i < n; i++) {
      const r = Math.sqrt(r0 * r0 + rnd() * (r1 * r1 - r0 * r0)), th = a0 + rnd() * (a1 - a0), [x, zz] = polar(r, th);
      const edge = Math.min(r * Math.sin(Math.min(th - a0, a1 - th, Math.PI / 2)), r1 - r, (r - r0) + 0.12);
      const h = H * Math.min(1, Math.sqrt(Math.max(0, edge) / 0.4)) * (0.8 + 0.2 * fbm(x * 2, zz * 2, 0.5));
      const k = 0.85 + rnd() * 0.3;
      p.set(x, BED_Y + rad * k + h * (1 - rnd() * rnd()), zz);
      q.setFromEuler(flat ? e.set((rnd() - 0.5) * 0.6, rnd() * TAU, (rnd() - 0.5) * 0.6) : e.set(rnd() * Math.PI, rnd() * Math.PI, rnd() * Math.PI));
      s.set(sc[0] * k, sc[1] * k, sc[2] * k);
      im.setMatrixAt(i, mt.compose(p, q, s));
      if (palette) { col.set(palette[(rnd() * palette.length) | 0]); col.offsetHSL((rnd() - 0.5) * 0.02, (rnd() - 0.5) * 0.06, (rnd() - 0.5) * 0.05); im.setColorAt(i, col); }
    }
    im.castShadow = true; im.receiveShadow = true; im.frustumCulled = false;
    z.group.add(im);
  };

  /* ---- la mitad del plato: ensalada (hojas, manzana, tomate cherry, pepino, zanahoria rallada) ---- */
  {
    const z = newZone("verduras"); bed(z);
    const M = {
      spinach: mat(z, 0xffffff, { rough: 0.45, map: T.spinach, bump: T.noise, bumpScale: 0.3, side: THREE.DoubleSide, env: 0.8, clear: 0.2, clearRough: 0.5 }),
      lettuce: mat(z, 0xffffff, { rough: 0.5, map: T.lettuce, bump: T.noise, bumpScale: 0.3, side: THREE.DoubleSide, env: 0.8 }),
      tomato: mat(z, 0xd62d1c, { rough: 0.2, clear: 1, clearRough: 0.06 }), tomatoCut: mat(z, 0xffffff, { rough: 0.35, map: T.tomatoCut, clear: 0.6 }), calyx: mat(z, 0x3f8a3a, { rough: 0.6 }),
      appleFlesh: mat(z, 0xf4ecd2, { rough: 0.45, clear: 0.4, clearRough: 0.3 }), appleSkin: mat(z, 0xc0242c, { rough: 0.3, clear: 0.8, clearRough: 0.15 }),
      cucumber: mat(z, 0xffffff, { rough: 0.3, map: T.cucumber, clear: 0.6 }), cucumberRind: mat(z, 0x2f6a2b, { rough: 0.35, clear: 0.5 }),
      carrot: mat(z, 0xffffff, { rough: 0.45, clear: 0.3 })
    };
    /* capa de hojas que cubre la mitad */
    const rb = rng(5), [a0, a1] = SECT.verduras;
    for (let i = 0; i < 26; i++) {
      const r = 0.3 + Math.sqrt(rb()) * 1.6, margin = Math.asin(Math.min(1, 0.3 / r)) + GAP, th = a0 + margin + rb() * (a1 - a0 - margin * 2), [x, zz] = polar(r, th);
      const leaf = part(leafGeo(0.95 + rb() * 0.3, 0.7 + rb() * 0.22, 0.06 + rb() * 0.08, i + 2), i % 3 === 2 ? M.lettuce : M.spinach, [x, BED_Y + 0.005 + i * 0.006, zz], [1, 1, 1], [(rb() - 0.5) * 0.15, rb() * TAU, (rb() - 0.5) * 0.15]);
      z.group.add(leaf);
    }
    const cherry = () => {
      const g = grp(part(G.sph, M.tomato, [0, 0.14, 0], [0.15, 0.135, 0.15]));
      for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; g.add(part(G.cone, M.calyx, [Math.cos(a) * 0.035, 0.275, Math.sin(a) * 0.035], [0.018, 0.07, 0.008], [Math.sin(a) * 1.3, -a, -Math.cos(a) * 1.3], false)); }
      return g;
    };
    const cherryHalf = () => {
      const dome = part(new THREE.SphereGeometry(0.16, 32, 18, 0, TAU, 0, Math.PI / 2), M.tomato, [0, 0.13, 0], [1, 0.85, 1]); dome.rotation.x = Math.PI;
      return grp(dome, part(new THREE.CircleGeometry(0.16, 32), M.tomatoCut, [0, 0.132, 0], [1, 1, 1], [-Math.PI / 2, 0, 0], false));
    };
    const appleSlice = r => grp(part(G.appleSlice, [M.appleFlesh, M.appleSkin], [0, 0.04, 0], [1, 1, 1], [0, 0, (r() - 0.5) * 0.3]));
    const cucumber = r => grp(part(new THREE.CylinderGeometry(0.17, 0.17, 0.05, 36), [M.cucumberRind, M.cucumber, M.cucumber], [0, 0.05, 0], [1, 1, 1], [(r() - 0.5) * 0.4, 0, (r() - 0.5) * 0.4]));
    const carrot = rnd => {
      const im = new THREE.InstancedMesh(G.shred, M.carrot, 40), mt = new THREE.Matrix4(), c = new THREE.Color(), pal = [0xf08a24, 0xf59a35, 0xe57a18, 0xfaa94a];
      for (let i = 0; i < 40; i++) {
        const d = 0.18 * Math.sqrt(rnd()), a = rnd() * TAU;
        im.setMatrixAt(i, mt.compose(new THREE.Vector3(Math.cos(a) * d, 0.03 + rnd() * 0.08, Math.sin(a) * d), new THREE.Quaternion().setFromEuler(new THREE.Euler((rnd() - 0.5) * 0.6, rnd() * TAU, (rnd() - 0.5) * 0.6)), new THREE.Vector3(0.16 + rnd() * 0.06, 0.012, 0.012)));
        c.set(pal[(rnd() * pal.length) | 0]); im.setColorAt(i, c);
      }
      im.castShadow = true; im.receiveShadow = true; im.frustumCulled = false; return grp(im);
    };
    const specs = [], add = (n, r, build) => { for (let i = 0; i < n; i++) specs.push({ r, build }); };
    add(4, 0.3, appleSlice); add(3, 0.17, cherry); add(2, 0.18, cherryHalf); add(4, 0.19, cucumber); add(2, 0.22, carrot);
    scatter(z, specs, 11, 0.06);
    scene.add(z.group);
  }

  /* ---- hidratos de carbono (¼): quinoa y arroz integral ---- */
  {
    const z = newZone("cereales"); bed(z);
    const [a0, a1] = SECT.cereales, A = [a0 + GAP + 0.03, a1 - GAP - 0.03], Rr = [0.22, R_BED - 0.1];
    const quinoa = mat(z, 0xffffff, { rough: 0.6, bump: T.noise, bumpScale: 0.2 }), rice = mat(z, 0xffffff, { rough: 0.4, clear: 0.25, clearRough: 0.4 });
    const r = rng(53);
    pile(z, G.grain, quinoa, 1500, A, Rr, 0.2, [0.028, 0.02, 0.028], r, { palette: [0xe2cf9c, 0xd5bd85, 0xc9a46b, 0xeadcb5, 0xb98d55, 0x9c6b3f] });
    pile(z, G.rice, rice, 420, A, Rr, 0.21, [1, 1, 1], r, { palette: [0xcaa66a, 0xb98f55, 0xd8b97a, 0xa77c46], rad: 0.018 });
    scene.add(z.group);
  }

  /* ---- proteína saludable (¼): lentejas, garbanzos y tofu ---- */
  {
    const z = newZone("proteina"); bed(z);
    const [a0, a1] = SECT.proteina, Rr = [0.22, R_BED - 0.1];
    const lentil = mat(z, 0xffffff, { rough: 0.5, bump: T.noise, bumpScale: 0.2 }), chick = mat(z, 0xffffff, { rough: 0.55 });
    const tofu = mat(z, 0xffffff, { rough: 0.75, map: T.tofu, bump: T.noise, bumpScale: 0.5 });
    const r = rng(31);
    pile(z, G.grain, lentil, 750, [a0 + GAP + 0.03, 0.6], Rr, 0.13, [0.045, 0.024, 0.045], r, { palette: [0x8a6a3a, 0x7b5a30, 0x9c7a45, 0x6a4c2a, 0x8f7b3d] });
    pile(z, G.chick, chick, 140, [0.62, 1.08], Rr, 0.15, [0.07, 0.065, 0.07], r, { palette: [0xdcb673, 0xd2a95f, 0xe4c383, 0xc99d55], flat: false });
    [[1.31, 0.72], [1.31, 1.14], [1.22, 1.57], [1.43, 1.6], [1.3, 1.99]].forEach(([th, rr], i) => {
      const [x, zz] = polar(rr, th);
      z.group.add(part(G.tofu, tofu, [x, BED_Y + 0.13, zz], [0.27, 0.25, 0.27], [(r() - 0.5) * 0.1, r() * TAU, (r() - 0.5) * 0.1]));
    });
    scene.add(z.group);
  }

  /* ---- aceite (botella de cristal con vertedor metálico) ---- */
  {
    const z = newZone("aceite");
    const glass = mat(z, 0xb7cf86, { rough: 0.03, opacity: 0.32, env: 1.6, side: THREE.DoubleSide, clear: 1, clearRough: 0.02 });
    const oil = mat(z, 0xc8a812, { rough: 0.06, opacity: 0.88, env: 1.3, clear: 0.9, clearRough: 0.04 });
    const steel = mat(z, 0xd9dcdf, { rough: 0.18, metal: 1, env: 1.4 }), dark = mat(z, 0x2a2a2a, { rough: 0.5 });
    const body = smoothLathe([[0, 0], [0.33, 0], [0.37, 0.06], [0.37, 1.0], [0.33, 1.18], [0.2, 1.38], [0.13, 1.52], [0.13, 1.8], [0, 1.8]], 48, 50);
    const liquid = smoothLathe([[0, 0.05], [0.32, 0.05], [0.345, 0.1], [0.345, 0.95], [0.31, 1.12], [0.17, 1.3], [0, 1.3]], 48, 40);
    const g = grp(
      part(body, glass, [0, 0, 0], [1, 1, 1], [0, 0, 0], false), part(liquid, oil, [0, 0, 0], [1, 1, 1], [0, 0, 0], false),
      part(G.cyl, dark, [0, 1.82, 0], [0.15, 0.1, 0.15]),                                  /* tapón de goma */
      part(G.cyl, steel, [0, 1.9, 0], [0.12, 0.08, 0.12]),                                 /* collar */
      part(G.cyl, steel, [0.08, 2.08, 0], [0.028, 0.36, 0.028], [0, 0, -0.55]),            /* caño inclinado */
      part(G.cyl, steel, [-0.06, 1.98, 0], [0.012, 0.14, 0.012], [0, 0, 0.3]));           /* tubo de aire */
    g.scale.setScalar(0.85); z.group.add(g);
    z.group.position.set(EXTRA_POS.aceite[0], 0, EXTRA_POS.aceite[1]); scene.add(z.group);
  }

  /* ---- bebidas: vaso de agua con una rodaja de limón ---- */
  {
    const z = newZone("agua");
    const wall = mat(z, 0xeaf6ff, { rough: 0.02, opacity: 0.24, env: 1.6, side: THREE.DoubleSide, clear: 1, clearRough: 0.02 });
    const water = mat(z, 0xbfe3f2, { rough: 0.04, opacity: 0.45, env: 1.3, clear: 0.8 });
    const lemon = mat(z, 0xffffff, { rough: 0.35, map: T.lemon, clear: 0.6 }), rind = mat(z, 0xf2c919, { rough: 0.5 });
    const outer = smoothLathe([[0, 0.0], [0.42, 0.0], [0.45, 0.04], [0.52, 1.0], [0.505, 1.04], [0.48, 1.0], [0.4, 0.12], [0, 0.1]], 56, 40);
    const liquid = smoothLathe([[0, 0.12], [0.4, 0.12], [0.475, 0.82], [0, 0.82]], 56, 20);
    z.group.add(
      part(outer, wall, [0, 0, 0], [1, 1, 1], [0, 0, 0], false), part(liquid, water, [0, 0, 0], [1, 1, 1], [0, 0, 0], false),
      part(new THREE.CylinderGeometry(0.34, 0.34, 0.04, 40), [rind, lemon, lemon], [0.02, 0.84, 0.03], [1, 1, 1], [0.12, 0, 0.08], false));
    z.group.position.set(EXTRA_POS.agua[0], 0, EXTRA_POS.agua[1]); scene.add(z.group);
  }

  /* datos de cada zona: centro y altura (enfoque de cámara y etiquetas) y objetos que se pueden pulsar */
  const pickables = [];
  scene.updateMatrixWorld(true);
  for (const z of Object.values(zones)) {
    z.baseY = z.group.position.y;
    const box = new THREE.Box3().setFromObject(z.group);
    z.center = box.getCenter(new THREE.Vector3()); z.top = box.max.y;
    z.group.traverse(o => { if (o.isMesh) { o.userData.zone = z.id; pickables.push(o); } });
  }
  return { scene, zones, pickables };
}
