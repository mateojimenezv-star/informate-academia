/* Escena 3D del plato de Harvard, versión realista: pocos alimentos, grandes y con texturas.
   Todo se genera por código (sin descargar modelos): formas orgánicas con ruido, texturas pintadas en canvas
   y materiales físicos (cerámica barnizada, cristal, piel de patata, tomate brillante).
   Para usar un modelo fotorrealista (.glb) en una pieza: cambia su builder por una carga con GLTFLoader. */
import * as THREE from "three";
import { mergeVertices } from "three/addons/utils/BufferGeometryUtils.js";

const TAU = Math.PI * 2;
const BED_Y = 0.2;      /* altura de la superficie de las zonas */
const R_BED = 2.28;     /* radio de las zonas */
const GAP = 0.05;       /* separación angular entre zonas (rad) */
/* x = r·sen θ, z = r·cos θ: verduras a la izquierda, proteína detrás-derecha, patata delante-derecha */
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
function blob(amp, freq, seed, detail = 3) {
  let g = new THREE.IcosahedronGeometry(1, detail);
  g.deleteAttribute("uv"); g.deleteAttribute("normal"); g = mergeVertices(g);
  const p = g.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const n = fbm(v.x * freq + seed, v.y * freq + seed * 1.7, v.z * freq + seed * 0.3);
    v.multiplyScalar(1 + amp * (n - 0.5) * 2);
    p.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals(); return g;
}
function smoothLathe(pts, segs = 48, n = 36) {
  const c = new THREE.SplineCurve(pts.map(([x, y]) => new THREE.Vector2(x, y)));
  return new THREE.LatheGeometry(c.getPoints(n).map(p => new THREE.Vector2(Math.max(0, p.x), p.y)), segs);
}
/* hoja de lechuga: ancha, con bordes ondulados; plana sobre el plano XZ, con la base en el centro */
function leafGeo(len, wid, curl, seed) {
  const g = new THREE.PlaneGeometry(1, 1, 12, 20), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i) * 2, t = p.getY(i) + 0.5;
    const w = Math.pow(Math.sin(Math.PI * Math.pow(t, 0.75)), 0.8) * wid / 2;
    const ruffle = 0.04 * Math.sin(t * 22 + seed * 3) * Math.abs(u) * (0.5 + t);
    const cup = 0.05 * u * u * w;
    p.setXYZ(i, u * w, 0.01 + curl * t * t + ruffle + cup, t * len - len / 2);
  }
  g.computeVertexNormals(); return g;
}

/* ---------- texturas pintadas en canvas ---------- */
function canvasTex(size, draw, { srgb = true } = {}) {
  const c = document.createElement("canvas"); c.width = c.height = size;
  draw(c.getContext("2d"), size);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
const hex = h => [(h >> 16) & 255, (h >> 8) & 255, h & 255];
/* ruido en escala de grises (para bump: relieve de piel, miga, cerámica) */
const noiseTex = (size, freq, lo, hi) => canvasTex(size, (x, s) => {
  const img = x.createImageData(s, s);
  for (let j = 0; j < s; j++) for (let i = 0; i < s; i++) {
    const v = lo + (hi - lo) * fbm(i / s * freq, j / s * freq, 0, 4), k = (j * s + i) * 4;
    img.data[k] = img.data[k + 1] = img.data[k + 2] = v; img.data[k + 3] = 255;
  }
  x.putImageData(img, 0, 0);
}, { srgb: false });
/* color con vetas irregulares entre dos tonos (piel de patata, champiñón) */
const noiseColorTex = (c1, c2, freq) => canvasTex(256, (x, s) => {
  const a = hex(c1), b = hex(c2), img = x.createImageData(s, s);
  for (let j = 0; j < s; j++) for (let i = 0; i < s; i++) {
    const t = Math.min(1, Math.max(0, fbm(i / s * freq, j / s * freq, 0.3, 4) * 1.4 - 0.2)), k = (j * s + i) * 4;
    for (let c = 0; c < 3; c++) img.data[k + c] = a[c] + (b[c] - a[c]) * t;
    img.data[k + 3] = 255;
  }
  x.putImageData(img, 0, 0);
});
/* hoja de lechuga: nervio central y venas claras sobre verde */
const lettuceTex = () => canvasTex(256, (x, s) => {
  const g = x.createRadialGradient(s * 0.5, s * 0.35, 4, s * 0.5, s * 0.5, s * 0.72);
  g.addColorStop(0, "#e9f7cc"); g.addColorStop(0.45, "#aedb7f"); g.addColorStop(1, "#4d8c33");
  x.fillStyle = g; x.fillRect(0, 0, s, s);
  x.strokeStyle = "#f1f9dc"; x.lineCap = "round";
  x.lineWidth = 3.5; x.beginPath(); x.moveTo(s / 2, s); x.lineTo(s / 2, s * 0.05); x.stroke();
  x.lineWidth = 1.7;
  for (let i = 1; i < 6; i++) { const y = s - i * s / 6.5; for (const d of [-1, 1]) { x.beginPath(); x.moveTo(s / 2, y); x.quadraticCurveTo(s / 2 + d * s * 0.2, y - s * 0.03, s / 2 + d * s * 0.42, y - s * 0.1); x.stroke(); } }
});
/* tomate cortado: pared exterior, cuatro lóculos con pepitas y centro claro */
const tomatoCutTex = () => canvasTex(256, (x, s) => {
  const c = s / 2, R = c - 2, r = rng(7);
  x.fillStyle = "#b72617"; x.beginPath(); x.arc(c, c, R, 0, TAU); x.fill();
  x.fillStyle = "#ea4c36"; x.beginPath(); x.arc(c, c, R * 0.9, 0, TAU); x.fill();
  for (let k = 0; k < 4; k++) {
    const a = k / 4 * TAU + 0.4, lx = c + Math.cos(a) * R * 0.5, ly = c + Math.sin(a) * R * 0.5;
    x.fillStyle = "#f2c25a"; x.beginPath(); x.ellipse(lx, ly, R * 0.27, R * 0.22, a, 0, TAU); x.fill();
    for (let i = 0; i < 9; i++) { x.fillStyle = "#fbe9b0"; x.beginPath(); x.ellipse(lx + (r() - 0.5) * R * 0.38, ly + (r() - 0.5) * R * 0.3, 3.2, 1.8, r() * 3, 0, TAU); x.fill(); }
  }
  x.fillStyle = "#f7e2cf"; x.beginPath(); x.arc(c, c, R * 0.1, 0, TAU); x.fill();
});

/* ---------- escena ---------- */
export function buildScene() {
  const scene = new THREE.Scene();
  const zones = {};
  const G = {
    sph: new THREE.SphereGeometry(1, 28, 20), cyl: new THREE.CylinderGeometry(1, 1, 1, 28), box: new THREE.BoxGeometry(1, 1, 1),
    stemTaper: new THREE.CylinderGeometry(0.06, 0.09, 1, 14), bud: blob(0.3, 3, 1, 1)
  };
  const T = {
    noise: noiseTex(256, 9, 90, 200), lettuce: lettuceTex(), tomatoCut: tomatoCutTex(),
    mush: noiseColorTex(0xf6eedc, 0xc9a57a, 5), skin: noiseColorTex(0xeccb85, 0xb08a45, 7)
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

  /* base blanca de cada sección (permite pulsar toda la sección) y reparto de alimentos sin solaparse, con semilla fija */
  function fill(z, specs, seed) {
    const [a0, a1] = SECT[z.id];
    z.group.add(part(new THREE.CylinderGeometry(R_BED, R_BED, 0.05, 64, 1, false, a0 + GAP, a1 - a0 - GAP * 2), mat(z, 0xfaf8f3, { rough: 0.22, env: 0.9, clear: 0.4, clearRough: 0.1 }), [0, 0.175, 0], [1, 1, 1], [0, 0, 0], false));
    let placed = [];
    for (let attempt = 0; attempt < 60; attempt++) {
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

  /* montón de piezas pequeñas en una sola malla instanciada, con color distinto por pieza (legumbres) */
  const mound = (geo, m, n, R, H, sc, rnd, { palette, rad = sc[1], flat = false } = {}) => {
    const im = new THREE.InstancedMesh(geo, m, n), mt = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), s = new THREE.Vector3(), col = new THREE.Color();
    for (let i = 0; i < n; i++) {
      const d = R * Math.sqrt(rnd()), a = rnd() * TAU, k = 0.85 + rnd() * 0.3;
      const h = H * Math.pow(Math.max(0, 1 - (d / R) ** 2), 0.7);
      p.set(Math.cos(a) * d, h + rad * k + rnd() * 0.01, Math.sin(a) * d);
      q.setFromEuler(flat ? e.set((rnd() - 0.5) * 0.5, rnd() * TAU, (rnd() - 0.5) * 0.5) : e.set(rnd() * Math.PI, rnd() * Math.PI, rnd() * Math.PI));
      s.set(sc[0] * k, sc[1] * k, sc[2] * k);
      im.setMatrixAt(i, mt.compose(p, q, s));
      if (palette) { col.set(palette[(rnd() * palette.length) | 0]); col.offsetHSL((rnd() - 0.5) * 0.02, (rnd() - 0.5) * 0.06, (rnd() - 0.5) * 0.05); im.setColorAt(i, col); }
    }
    im.castShadow = true; im.receiveShadow = true; im.frustumCulled = false;
    return grp(im);
  };

  /* ---- verduras (½): lechuga, tomates cherry partidos, brócoli y champiñones ---- */
  {
    const z = newZone("verduras");
    const M = {
      lettuce: mat(z, 0xffffff, { rough: 0.5, map: T.lettuce, bump: T.noise, bumpScale: 0.3, side: THREE.DoubleSide, env: 0.8 }),
      stem: mat(z, 0xb9d68a, { rough: 0.6 }), bud: mat(z, 0xffffff, { rough: 0.55 }),
      tomato: mat(z, 0xd62d1c, { rough: 0.22, clear: 1, clearRough: 0.08 }), tomatoCut: mat(z, 0xffffff, { rough: 0.4, map: T.tomatoCut }),
      mush: mat(z, 0xffffff, { rough: 0.6, map: T.mush, side: THREE.DoubleSide }), mushStem: mat(z, 0xf1e7cf, { rough: 0.7 })
    };
    const broccoli = rnd => {
      const g = new THREE.Group(), buds = [];
      g.add(part(G.stemTaper, M.stem, [0, 0.15, 0], [1, 0.3, 1]));
      [[0, 0.46, 0, 0.2], [0.14, 0.38, 0.07, 0.13], [-0.13, 0.37, -0.07, 0.13]].forEach(([x, y, zz, R]) => {
        g.add(part(G.stemTaper, M.stem, [x * 0.5, 0.29 + (y - 0.38) * 0.35, zz * 0.5], [0.55, 0.2 + y * 0.2, 0.55], [zz * 0.9, 0, -x * 0.9], false));
        for (let i = 0; i < 26; i++) { const a = rnd() * TAU, ph = Math.acos(1 - rnd() * 0.95), rr = R * (0.7 + rnd() * 0.3); buds.push([x + Math.sin(ph) * Math.cos(a) * rr, y + Math.cos(ph) * rr * 0.75, zz + Math.sin(ph) * Math.sin(a) * rr, 0.035 + rnd() * 0.03]); }
      });
      const im = new THREE.InstancedMesh(G.bud, M.bud, buds.length), mt = new THREE.Matrix4(), c = new THREE.Color(), pal = [0x1f6b34, 0x2d7d3a, 0x3d8f45, 0x25663a, 0x4f9a4a];
      buds.forEach(([x, y, zz, s], i) => { im.setMatrixAt(i, mt.compose(new THREE.Vector3(x, y, zz), new THREE.Quaternion().setFromEuler(new THREE.Euler(rnd() * 6, rnd() * 6, rnd() * 6)), new THREE.Vector3(s, s * 0.9, s))); c.set(pal[(rnd() * pal.length) | 0]); im.setColorAt(i, c); });
      im.castShadow = true; im.receiveShadow = true; im.frustumCulled = false; g.add(im);
      g.scale.setScalar(1.5); return g;
    };
    /* roseta de hojas de lechuga, superpuestas */
    const lettuceBed = rnd => {
      const g = new THREE.Group();
      for (let i = 0; i < 6; i++) {
        const m = part(leafGeo(1.02 - i * 0.07, 0.92, 0.12, i + 1), M.lettuce);
        m.rotation.y = i / 6 * TAU + rnd() * 0.5; m.rotation.x = (rnd() - 0.5) * 0.12; m.position.y = i * 0.012;
        g.add(m);
      }
      return g;
    };
    /* tomate cherry partido: media esfera brillante con la cara cortada hacia arriba */
    const cherry = () => {
      const g = new THREE.Group();
      const dome = part(new THREE.SphereGeometry(0.17, 32, 20, 0, TAU, 0, Math.PI / 2), M.tomato, [0, 0.14, 0], [1, 0.9, 1]);
      dome.rotation.x = Math.PI; g.add(dome);
      g.add(part(new THREE.CircleGeometry(0.17, 32), M.tomatoCut, [0, 0.142, 0], [1, 1, 1], [-Math.PI / 2, 0, 0], false));
      g.scale.setScalar(1.45); return g;
    };
    /* champiñón entero: sombrero con relieve y pie */
    const mushroom = () => {
      const g = new THREE.Group();
      g.add(part(G.cyl, M.mushStem, [0, 0.07, 0], [0.07, 0.14, 0.07]));
      g.add(part(smoothLathe([[0, 0], [0.12, 0], [0.2, 0.03], [0.23, 0.09], [0.22, 0.15], [0.17, 0.19], [0.09, 0.21], [0, 0.215]], 40, 30), M.mush, [0, 0.13, 0]));
      g.scale.setScalar(1.5); return g;
    };
    fill(z, [
      { r: 0.7, build: lettuceBed }, { r: 0.7, build: lettuceBed },
      { r: 0.42, build: broccoli },
      { r: 0.27, build: cherry }, { r: 0.27, build: cherry },
      { r: 0.3, build: mushroom }
    ], 11);
  }

  /* ---- legumbres (¼): lentejas cocidas con perejil ---- */
  {
    const z = newZone("proteina");
    const M = {
      lentil: mat(z, 0xffffff, { rough: 0.55, bump: T.noise, bumpScale: 0.2 }), parsley: mat(z, 0xffffff, { rough: 0.7 })
    };
    const lentilPal = [0xb08a4a, 0x9c7438, 0x7d5a2c, 0xc49a52, 0x8f7b3d];
    const lentils = rnd => grp(
      mound(G.sph, M.lentil, 320, 0.62, 0.08, [0.052, 0.03, 0.052], rnd, { palette: lentilPal, flat: true }),
      mound(G.sph, M.parsley, 26, 0.45, 0.14, [0.03, 0.022, 0.03], rnd, { palette: [0x3f8a3a, 0x2f7a2f, 0x4f9a48] }));
    fill(z, [{ r: 0.72, build: lentils }], 31);
  }

  /* ---- patata (¼): dos mitades con la carne al aire y una entera ---- */
  {
    const z = newZone("cereales");
    const M = {
      skin: mat(z, 0xffffff, { rough: 0.7, map: T.skin, bump: T.noise, bumpScale: 0.8 }),
      skinPlain: mat(z, 0xd9b76e, { rough: 0.72 }),
      inside: mat(z, 0xf6e7a6, { rough: 0.6, bump: T.noise, bumpScale: 0.3 })
    };
    /* mitad: cúpula de piel y la cara cortada (carne) arriba */
    const potatoHalf = () => {
      const g = new THREE.Group();
      const skin = part(new THREE.SphereGeometry(1, 36, 22, 0, TAU, 0, Math.PI / 2), M.skin, [0, 0.2, 0], [0.3, 0.2, 0.24]);
      skin.rotation.x = Math.PI;
      g.add(skin, part(new THREE.CircleGeometry(1, 36), M.inside, [0, 0.202, 0], [0.29, 0.23, 1], [-Math.PI / 2, 0, 0], false));
      g.scale.setScalar(1.45); return g;
    };
    const potato = rnd => { const g = grp(part(blob(0.12, 3.5, 1 + rnd() * 9, 3), M.skinPlain, [0, 0.18, 0], [0.3, 0.19, 0.24], [0, rnd() * 3, 0])); g.scale.setScalar(1.45); return g; };
    fill(z, [
      { r: 0.46, build: potatoHalf }, { r: 0.46, build: potatoHalf },
      { r: 0.44, build: potato }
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

  /* ---- agua (vaso de cristal con hielo) ---- */
  {
    const z = newZone("agua");
    const wall = mat(z, 0xeaf6ff, { rough: 0.02, opacity: 0.26, env: 1.6, side: THREE.DoubleSide, clear: 1, clearRough: 0.02 });
    const water = mat(z, 0x74c3e8, { rough: 0.05, opacity: 0.58, env: 1.2, clear: 0.6 });
    const ice = mat(z, 0xffffff, { rough: 0.1, opacity: 0.55, env: 1.5, clear: 1 });
    const outer = smoothLathe([[0, 0.0], [0.38, 0.0], [0.4, 0.04], [0.47, 1.12], [0.455, 1.16], [0.43, 1.12], [0.36, 0.14], [0, 0.12]], 48, 40);
    const liquid = smoothLathe([[0, 0.14], [0.36, 0.14], [0.435, 0.96], [0, 0.96]], 48, 20);
    z.group.add(
      part(outer, wall, [0, 0, 0], [1, 1, 1], [0, 0, 0], false), part(liquid, water, [0, 0, 0], [1, 1, 1], [0, 0, 0], false),
      part(G.box, ice, [0.1, 0.88, 0.05], [0.22, 0.22, 0.22], [0.4, 0.5, 0.2], false), part(G.box, ice, [-0.12, 0.84, -0.08], [0.2, 0.2, 0.2], [0.2, 0.9, 0.5], false));
    z.group.position.set(EXTRA_POS.agua[0], 0, EXTRA_POS.agua[1]); scene.add(z.group);
  }

  /* datos de cada zona: centro para el enfoque y objetos que se pueden pulsar */
  const pickables = [];
  scene.updateMatrixWorld(true);
  for (const z of Object.values(zones)) {
    z.baseY = z.group.position.y;
    z.center = new THREE.Box3().setFromObject(z.group).getCenter(new THREE.Vector3());
    z.group.traverse(o => { if (o.isMesh) { o.userData.zone = z.id; pickables.push(o); } });
  }
  return { scene, zones, pickables };
}
