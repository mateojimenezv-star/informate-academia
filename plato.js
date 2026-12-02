/* Visor 3D del plato de Harvard (Three.js). Se carga solo al abrir el recurso: app.js hace import("./plato.js").
   Todo el contenido (textos) llega por datos; aquí solo hay geometría, cámara e interacción.
   Para sustituir una pieza por un modelo .glb: en buildScene(), cambia el builder de ese alimento por una carga con
   GLTFLoader (three/addons/loaders/GLTFLoader.js) y añade el resultado al grupo de su zona. */
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";

const TAU = Math.PI * 2;
const esc = (s = "") => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const fine = () => matchMedia("(hover: hover) and (pointer: fine)").matches;
const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const phone = () => matchMedia("(max-width: 760px)").matches;

const BED_Y = 0.2;      /* altura de la superficie de las zonas */
const R_BED = 2.28;     /* radio de las zonas */
const GAP = 0.05;       /* separación angular entre zonas (rad) */
/* x = r·sen θ, z = r·cos θ: verduras a la izquierda, proteína detrás-derecha, cereales delante-derecha */
const SECT = { verduras: [Math.PI, TAU], proteina: [Math.PI / 2, Math.PI], cereales: [0, Math.PI / 2] };
const EXTRA_POS = { aceite: [-3.9, 0.5], agua: [3.9, 0.5] };
const FOCUS_DIST = { verduras: 9.6, proteina: 7.6, cereales: 7.6, aceite: 6.2, agua: 5.8 };
const HALF_EXTENT = 5.3;   /* medio ancho que debe caber en pantalla en la vista general */

function rng(seed) {
  let a = seed >>> 0;
  return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

/* ---------- escena: plato, zonas, alimentos ---------- */
function buildScene() {
  const G = { sph: new THREE.SphereGeometry(1, 18, 12), cyl: new THREE.CylinderGeometry(1, 1, 1, 22), box: new THREE.BoxGeometry(1, 1, 1), cone: new THREE.ConeGeometry(1, 1, 12) };
  const scene = new THREE.Scene();
  const zones = {};

  const newZone = id => (zones[id] = { id, group: new THREE.Group(), mats: new Set(), cur: { glow: 0, dim: 0, lift: 0 }, tgt: { glow: 0, dim: 0, lift: 0 }, baseY: 0 });
  const mat = (z, color, { rough = 0.65, opacity = 1, env = 0.6, side } = {}) => {
    const m = new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: 0, transparent: opacity < 1, opacity, envMapIntensity: env });
    if (side) m.side = side;
    m.emissive.set(color); m.emissiveIntensity = 0; m.userData.o = opacity;
    z.mats.add(m); return m;
  };
  const part = (geo, m, p = [0, 0, 0], s = [1, 1, 1], r = [0, 0, 0], shadow = true) => {
    const o = new THREE.Mesh(geo, m); o.position.set(...p); o.scale.set(...s); o.rotation.set(...r);
    o.castShadow = shadow; o.receiveShadow = true; return o;
  };
  const lathe = (pts, segs = 40) => new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), segs);

  /* suelo que solo recibe sombra (el fondo es transparente) */
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.ShadowMaterial({ opacity: 0.2 }));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);

  /* plato de cerámica con un aro en remolacha */
  const plate = new THREE.Mesh(
    lathe([[0, 0], [1.4, 0], [1.5, 0.03], [2.9, 0.3], [3.06, 0.38], [3.04, 0.43], [2.93, 0.445], [2.45, 0.2], [2.3, 0.16], [0, 0.16]], 96),
    new THREE.MeshStandardMaterial({ color: 0xf6f3ec, roughness: 0.28, envMapIntensity: 0.9, side: THREE.DoubleSide }));
  plate.castShadow = true; plate.receiveShadow = true; scene.add(plate);
  /* divisiones en relieve (del mismo blanco): un diámetro separa la mitad de verduras y un radio separa los dos cuartos */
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

  /* base de color + alimentos repartidos sin solaparse (reparto con semilla fija: siempre igual) */
  /* la base de cada sección es del mismo blanco que el plato: sirve para poder pulsar toda la sección */
  function fill(z, specs, seed) {
    const [a0, a1] = SECT[z.id];
    z.group.add(part(new THREE.CylinderGeometry(R_BED, R_BED, 0.05, 64, 1, false, a0 + GAP, a1 - a0 - GAP * 2), mat(z, 0xf6f3ec, { rough: 0.28, env: 0.9 }), [0, 0.175, 0], [1, 1, 1], [0, 0, 0], false));
    /* varios intentos con semillas distintas; se queda el que coloca más piezas (las que no caben se omiten) */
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

  const mound = (m, n, R, H, sc, rnd) => {
    const im = new THREE.InstancedMesh(G.sph, m, n), mt = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), s = new THREE.Vector3();
    for (let i = 0; i < n; i++) {
      const d = R * Math.sqrt(rnd()), a = rnd() * TAU, k = 0.85 + rnd() * 0.3;
      const h = H * Math.pow(Math.max(0, 1 - (d / R) ** 2), 0.7);
      p.set(Math.cos(a) * d, h + sc[1] * k + rnd() * 0.03, Math.sin(a) * d);
      q.setFromEuler(e.set(rnd() * Math.PI, rnd() * Math.PI, rnd() * Math.PI));
      s.set(sc[0] * k, sc[1] * k, sc[2] * k);
      im.setMatrixAt(i, mt.compose(p, q, s));
    }
    im.castShadow = true; im.receiveShadow = true; im.frustumCulled = false;
    const g = new THREE.Group(); g.add(im); return g;
  };
  const grp = (...c) => { const g = new THREE.Group(); c.forEach(x => g.add(x)); return g; };

  /* ---- verduras y frutas (½) ---- */
  {
    const z = newZone("verduras");
    const M = {
      broc: mat(z, 0x2c7a43), stem: mat(z, 0x9bc870), tomato: mat(z, 0xd23b2e, { rough: 0.35 }), calyx: mat(z, 0x3f8f3a),
      carrot: mat(z, 0xf08a24, { rough: 0.5 }), leaf: mat(z, 0x58a84f, { rough: 0.5 }), beet: mat(z, 0x8e1b4c, { rough: 0.5 }),
      apple: mat(z, 0xc7352e, { rough: 0.3 }), orange: mat(z, 0xf2a027, { rough: 0.55 }), berry: mat(z, 0x3b4a8f, { rough: 0.35 }), brown: mat(z, 0x6b4a2b)
    };
    const broccoli = () => grp(part(G.cyl, M.stem, [0, 0.17, 0], [0.08, 0.34, 0.08]),
      ...[[0, 0.5, 0, 0.2], [0.15, 0.4, 0.05, 0.14], [-0.14, 0.41, 0.06, 0.14], [0.05, 0.4, -0.15, 0.14], [-0.05, 0.38, 0.15, 0.13], [0.14, 0.36, -0.1, 0.12], [-0.15, 0.36, -0.08, 0.12]]
        .map(([x, y, zz, r]) => part(G.sph, M.broc, [x, y, zz], [r, r * 0.9, r])));
    const tomato = () => grp(part(G.sph, M.tomato, [0, 0.17, 0], [0.2, 0.17, 0.2]), part(G.cone, M.calyx, [0, 0.335, 0], [0.07, 0.05, 0.07]));
    const carrot = r => grp(part(G.cyl, M.carrot, [0, 0.03, 0], [0.14, 0.06, 0.14], [(r() - 0.5) * 0.3, 0, (r() - 0.5) * 0.3]));
    const leaf = r => grp(part(G.sph, M.leaf, [0, 0.07, 0], [0.34, 0.045, 0.2], [0, 0, 0.22 * (r() - 0.3)]));
    const beet = () => grp(part(G.cyl, M.beet, [0, 0.03, 0], [0.15, 0.06, 0.15]));
    const apple = () => grp(part(G.sph, M.apple, [0, 0.2, 0], [0.23, 0.21, 0.23]), part(G.cyl, M.brown, [0, 0.4, 0], [0.015, 0.07, 0.015]));
    const orange = () => grp(part(G.sph, M.orange, [0, 0.21, 0], [0.22, 0.2, 0.22]), part(G.sph, M.calyx, [0, 0.4, 0], [0.03, 0.02, 0.03]));
    const berries = () => grp(...[[0, 0, 0], [0.11, 0, 0.03], [-0.07, 0, 0.09], [0.04, 0, -0.1], [0.03, 0.09, 0.02]].map(([x, y, zz]) => part(G.sph, M.berry, [x, 0.07 + y, zz], [0.065, 0.065, 0.065])));
    const specs = [];
    const add = (n, r, build) => { for (let i = 0; i < n; i++) specs.push({ r, build }); };
    add(3, 0.36, broccoli); add(2, 0.26, apple); add(2, 0.25, orange); add(3, 0.23, tomato); add(5, 0.3, leaf);
    add(3, 0.17, beet); add(6, 0.16, carrot); add(3, 0.17, berries);
    fill(z, specs, 11);
  }

  /* ---- proteína vegetal (¼) ---- */
  {
    const z = newZone("proteina");
    const M = { chick: mat(z, 0xdcb673, { rough: 0.6 }), lentil: mat(z, 0x7a5a3a, { rough: 0.7 }), bean: mat(z, 0x8a2f2a, { rough: 0.45 }), tofu: mat(z, 0xf2e8cd, { rough: 0.8 }), walnut: mat(z, 0x8b5a2b, { rough: 0.8 }), almond: mat(z, 0xb98a55, { rough: 0.7 }) };
    fill(z, [
      { r: 0.38, build: r => mound(M.chick, 45, 0.32, 0.16, [0.075, 0.07, 0.075], r) },
      { r: 0.34, build: r => mound(M.lentil, 55, 0.28, 0.11, [0.06, 0.03, 0.06], r) },
      { r: 0.26, build: r => mound(M.bean, 18, 0.2, 0.09, [0.085, 0.055, 0.055], r) },
      { r: 0.26, build: () => grp(part(G.box, M.tofu, [0, 0.11, 0], [0.32, 0.22, 0.32]), part(G.box, M.tofu, [0.08, 0.32, 0.02], [0.28, 0.2, 0.28], [0, 0.5, 0])) },
      { r: 0.24, build: () => grp(part(G.box, M.tofu, [0, 0.11, 0], [0.3, 0.22, 0.3], [0, 0.3, 0])) },
      { r: 0.17, build: () => grp(...[[0, 0], [0.13, 0.05], [-0.04, 0.14]].map(([x, zz]) => part(G.sph, M.walnut, [x, 0.1, zz], [0.11, 0.1, 0.1]))) },
      { r: 0.15, build: () => grp(...[[0, 0], [0.12, 0.04]].map(([x, zz]) => part(G.sph, M.almond, [x, 0.06, zz], [0.12, 0.06, 0.07]))) }
    ], 31);
  }

  /* ---- cereales integrales (¼) ---- */
  {
    const z = newZone("cereales");
    const M = { rice: mat(z, 0xcfae72, { rough: 0.6 }), quinoa: mat(z, 0xe7d3a0, { rough: 0.8 }), crust: mat(z, 0x8a5a2b, { rough: 0.85 }), crumb: mat(z, 0xd6a96b, { rough: 0.9 }), seed: mat(z, 0x4a3320, { rough: 0.6 }) };
    const sliceGeo = (k, depth) => {
      const s = new THREE.Shape(); s.moveTo(-0.4, -0.38); s.lineTo(0.4, -0.38); s.lineTo(0.4, 0.08);
      s.bezierCurveTo(0.6, 0.12, 0.56, 0.48, 0.22, 0.45); s.bezierCurveTo(0.12, 0.52, -0.12, 0.52, -0.22, 0.45); s.bezierCurveTo(-0.56, 0.48, -0.6, 0.12, -0.4, 0.08); s.closePath();
      const geo = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 2 });
      geo.rotateX(-Math.PI / 2); geo.scale(k, 1, k); return geo;
    };
    const bread = () => {
      const g = new THREE.Group();
      for (let i = 0; i < 2; i++) {
        const s = grp(part(sliceGeo(1, 0.1), M.crust), part(sliceGeo(0.84, 0.12), M.crumb, [0, 0.008, 0]));
        s.position.set(i * 0.04, 0.02 + i * 0.12, i * -0.03); s.rotation.y = i * 0.5; s.scale.setScalar(0.78); g.add(s);
      }
      for (let i = 0; i < 6; i++) g.add(part(G.sph, M.seed, [Math.cos(i * 1.1) * 0.17, 0.4, Math.sin(i * 1.7) * 0.17], [0.03, 0.015, 0.02]));
      return g;
    };
    fill(z, [
      { r: 0.44, build: r => mound(M.rice, 140, 0.4, 0.2, [0.07, 0.032, 0.032], r) },
      { r: 0.42, build: bread },
      { r: 0.32, build: r => mound(M.quinoa, 100, 0.27, 0.12, [0.034, 0.034, 0.034], r) }
    ], 53);
  }

  /* ---- aceite de oliva (botella) ---- */
  {
    const z = newZone("aceite");
    const glass = mat(z, 0x8aa65a, { rough: 0.1, opacity: 0.4, env: 1, side: THREE.DoubleSide });
    const oil = mat(z, 0xc3a812, { rough: 0.15, opacity: 0.92, env: 1 });
    const cap = mat(z, 0x23352a, { rough: 0.5 });
    const label = mat(z, 0x8e1b4c, { rough: 0.6, side: THREE.DoubleSide });
    const g = grp(
      part(lathe([[0, 0], [0.34, 0], [0.37, 0.05], [0.37, 0.95], [0.33, 1.12], [0.17, 1.38], [0.14, 1.5], [0.14, 1.78], [0, 1.78]], 40), glass, [0, 0, 0], [1, 1, 1], [0, 0, 0], false),
      part(lathe([[0, 0.04], [0.33, 0.04], [0.34, 0.08], [0.34, 0.82], [0.3, 0.95], [0.14, 1.12], [0, 1.12]], 40), oil, [0, 0, 0], [1, 1, 1], [0, 0, 0], false),
      part(G.cyl, cap, [0, 1.76, 0], [0.16, 0.16, 0.16]),
      part(new THREE.CylinderGeometry(0.378, 0.378, 0.42, 32, 1, true), label, [0, 0.5, 0], [1, 1, 1], [0, 0, 0], false));
    g.scale.setScalar(0.85); z.group.add(g);
    z.group.position.set(EXTRA_POS.aceite[0], 0, EXTRA_POS.aceite[1]); scene.add(z.group);
  }

  /* ---- agua (vaso) ---- */
  {
    const z = newZone("agua");
    const wall = mat(z, 0xdff3ff, { rough: 0.05, opacity: 0.25, env: 1, side: THREE.DoubleSide });
    const base = mat(z, 0xdff3ff, { rough: 0.05, opacity: 0.45, env: 1 });
    const water = mat(z, 0x62bde6, { rough: 0.1, opacity: 0.62, env: 1 });
    const ice = mat(z, 0xffffff, { rough: 0.1, opacity: 0.6, env: 1 });
    z.group.add(
      part(new THREE.CylinderGeometry(0.46, 0.38, 1.15, 36, 1, true), wall, [0, 0.62, 0], [1, 1, 1], [0, 0, 0], false),
      part(G.cyl, base, [0, 0.05, 0], [0.38, 0.1, 0.38], [0, 0, 0], false),
      part(new THREE.CylinderGeometry(0.435, 0.385, 0.85, 36), water, [0, 0.54, 0], [1, 1, 1], [0, 0, 0], false),
      part(G.box, ice, [0.1, 0.92, 0.05], [0.2, 0.2, 0.2], [0.4, 0.5, 0.2], false),
      part(G.box, ice, [-0.12, 0.88, -0.08], [0.18, 0.18, 0.18], [0.2, 0.9, 0.5], false));
    z.group.position.set(EXTRA_POS.agua[0], 0, EXTRA_POS.agua[1]); scene.add(z.group);
  }

  /* datos de cada zona: posición de enfoque y objetos que se pueden pulsar */
  const pickables = [];
  scene.updateMatrixWorld(true);
  for (const z of Object.values(zones)) {
    z.baseY = z.group.position.y;
    const box = new THREE.Box3().setFromObject(z.group), c = box.getCenter(new THREE.Vector3());
    z.center = c;
    z.group.traverse(o => { if (o.isMesh) { o.userData.zone = z.id; pickables.push(o); } });
  }
  return { scene, zones, pickables };
}

/* ---------- montaje: cámara, controles, panel, accesibilidad ---------- */
export function mountPlate(root, zoneData) {
  const stage = root.querySelector(".plate-stage"), panel = root.querySelector(".plate-panel");
  const chips = [...root.querySelectorAll(".plate-chip")];
  const loadMsg = root.querySelector(".plate-load"), hint = root.querySelector(".plate-hint");
  const data = new Map((zoneData || []).map(z => [z.id, z]));

  const canvas = document.createElement("canvas");
  canvas.className = "plate-canvas"; canvas.tabIndex = 0; canvas.setAttribute("role", "img");
  canvas.setAttribute("aria-label", "Plato de Harvard en 3D. Arrastra para girarlo y pulsa un alimento para ver su información. Con el teclado: flechas para girar, más y menos para acercar. Debajo tienes la lista de zonas.");

  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "low-power" }); }
  catch (e) { throw new Error("WebGL no disponible"); }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  stage.prepend(canvas);

  const { scene, zones, pickables } = buildScene();
  const pm = new THREE.PMREMGenerator(renderer), room = new RoomEnvironment(), envRT = pm.fromScene(room, 0.04);
  scene.environment = envRT.texture; room.dispose && room.dispose(); pm.dispose();
  scene.add(new THREE.HemisphereLight(0xffffff, 0xd8d4cc, 0.5));
  const sun = new THREE.DirectionalLight(0xffffff, 2.4); sun.position.set(4, 9, 5); sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024); sun.shadow.radius = 4; sun.shadow.bias = -0.0004;
  Object.assign(sun.shadow.camera, { left: -7, right: 7, top: 7, bottom: -7, near: 1, far: 24 }); scene.add(sun);

  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 80);
  const controls = new OrbitControls(camera, canvas);
  Object.assign(controls, { enableDamping: true, dampingFactor: 0.09, enablePan: false, minPolarAngle: 0.25, maxPolarAngle: Math.PI / 2 - 0.1, minDistance: 2.8, rotateSpeed: 0.8, zoomSpeed: 0.8, autoRotateSpeed: 1.2 });
  controls.touches = { ONE: THREE.TOUCH.ROTATE, TWO: THREE.TOUCH.DOLLY_ROTATE };
  canvas.style.touchAction = "pan-y";           /* un deslizamiento vertical con el dedo sigue desplazando la página */
  controls.enableZoom = !fine();                 /* con ratón, la rueda solo hace zoom con el visor enfocado (no atrapa el scroll) */
  canvas.addEventListener("focus", () => { if (fine()) controls.enableZoom = true; });
  canvas.addEventListener("blur", () => { if (fine()) controls.enableZoom = false; });

  /* ---- estado ---- */
  let selected = null, hover = null, saved = null, openedBy = null, tween = null, shift = 0, shiftTo = 0, moved = false, visible = true, raf = 0, last = 0, disposed = false;
  const target0 = new THREE.Vector3(0, 0.25, 0);
  controls.target.copy(target0);
  let W = 1, H = 1, fit = 10;

  const sph = (v, c) => new THREE.Spherical().setFromVector3(v.clone().sub(c));
  const invalidate = () => { if (raf || !visible || disposed) return; last = performance.now() - 16; raf = requestAnimationFrame(frame); };

  function fitDistance() {
    const t = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)), aspect = camera.aspect;
    return Math.max(9, (aspect < 1.2 ? 4.7 : HALF_EXTENT) / (t * aspect));
  }
  function placeOverview() {
    const s = new THREE.Spherical(fit, 1.0, 0);
    controls.target.copy(target0); camera.position.copy(target0).add(new THREE.Vector3().setFromSpherical(s)); camera.lookAt(target0);
  }
  /* dónde queda el panel: a la derecha (visor ancho), abajo dentro del visor (visor estrecho) o como hoja fija (móvil).
     Se desplaza la escena para que el plato quede en el hueco libre. */
  function applyView() {
    const side = !phone() && W >= 720, bottom = !phone() && W < 720;
    const x = side ? shift * (panel.offsetWidth + 28) / 2 : 0, y = bottom ? shift * H * 0.15 : 0;
    if (x > 0.5 || y > 0.5) camera.setViewOffset(W, H, x, y, W, H); else camera.clearViewOffset();
  }

  function resize() {
    W = stage.clientWidth || 1; H = stage.clientHeight || 1;
    stage.dataset.mode = phone() ? "sheet" : W < 720 ? "bottom" : "side";
    renderer.setSize(W, H, false);
    camera.aspect = W / H; fit = fitDistance();
    controls.maxDistance = fit * 1.5;
    if (!selected && !moved) placeOverview();
    applyView(); invalidate();
  }

  /* ---- vuelo de cámara (esférico: no cruza el plato) ---- */
  function flyTo(t, to, sh) {
    const from = sph(camera.position, controls.target);
    let d = to.theta - from.theta; d = Math.atan2(Math.sin(d), Math.cos(d));
    tween = { t0: performance.now(), dur: calm() ? 1 : 520, fromT: controls.target.clone(), toT: t.clone(), from, to: new THREE.Spherical(to.radius, to.phi, from.theta + d), fromS: shift };
    shiftTo = sh; invalidate();
  }
  const ease = p => 1 - Math.pow(1 - p, 3);
  function stepTween(now) {
    if (!tween) return false;
    const p = Math.min(1, (now - tween.t0) / tween.dur), e = ease(p);
    controls.target.lerpVectors(tween.fromT, tween.toT, e);
    const s = new THREE.Spherical(THREE.MathUtils.lerp(tween.from.radius, tween.to.radius, e), THREE.MathUtils.lerp(tween.from.phi, tween.to.phi, e), THREE.MathUtils.lerp(tween.from.theta, tween.to.theta, e));
    camera.position.copy(controls.target).add(new THREE.Vector3().setFromSpherical(s));
    shift = THREE.MathUtils.lerp(tween.fromS, shiftTo, e); applyView();
    if (p >= 1) { tween = null; shift = shiftTo; applyView(); }
    return true;
  }

  /* ---- aspecto de cada zona (brillo, atenuación, elevación) ---- */
  function refreshTargets() {
    for (const z of Object.values(zones)) {
      const isSel = selected === z.id, isHov = hover === z.id;
      z.tgt = selected
        ? (isSel ? { glow: 0.12, dim: 0, lift: 0.22 } : { glow: isHov ? 0.2 : 0, dim: isHov ? 0.35 : 1, lift: 0 })
        : { glow: isHov ? 0.3 : 0, dim: 0, lift: isHov ? 0.06 : 0 };
    }
    invalidate();
  }
  function stepVisuals(dt) {
    let busy = false;
    const k = calm() ? 1 : 1 - Math.exp(-dt * 14);
    for (const z of Object.values(zones)) {
      let changed = false;
      for (const key of ["glow", "dim", "lift"]) {
        const d = z.tgt[key] - z.cur[key];
        if (Math.abs(d) > 0.002) { z.cur[key] += d * k; busy = true; changed = true; }
        else if (d !== 0) { z.cur[key] = z.tgt[key]; changed = true; }
      }
      if (!changed) continue;
      for (const m of z.mats) {
        m.emissiveIntensity = z.cur.glow;
        m.opacity = m.userData.o * (1 - z.cur.dim * 0.75);
        m.transparent = m.userData.o < 1 || z.cur.dim > 0.01;
      }
      z.group.position.y = z.baseY + z.cur.lift;
    }
    return busy;
  }

  function frame(now) {
    raf = 0; if (disposed) return;
    const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000)); last = now;
    let again = stepTween(now);
    if (stepVisuals(dt)) again = true;
    if (controls.update(controls.autoRotate ? dt : undefined)) again = true;
    if (controls.autoRotate) again = true;
    renderer.render(scene, camera);
    if (again) invalidate();
  }
  controls.addEventListener("change", invalidate);

  /* ---- interacción ---- */
  const stopAuto = () => { controls.autoRotate = false; };
  const hideHint = () => { if (hint) hint.classList.add("gone"); };
  controls.addEventListener("start", () => { stopAuto(); hideHint(); tween = null; moved = true; });
  if (!calm()) controls.autoRotate = true;

  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  function pickAt(ev) {
    const r = canvas.getBoundingClientRect();
    ndc.set(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const h = ray.intersectObjects(pickables, false)[0];
    return h ? h.object.userData.zone : null;
  }

  let down = null;
  canvas.addEventListener("pointerdown", e => { down = { x: e.clientX, y: e.clientY, t: performance.now() }; });
  canvas.addEventListener("pointerup", e => {
    if (!down || e.button > 0) return;
    const click = Math.hypot(e.clientX - down.x, e.clientY - down.y) < 6 && performance.now() - down.t < 600; down = null;
    if (!click) return;
    const id = pickAt(e);
    if (id) openZone(id, null); else if (selected) closeZone();
  });
  let hoverQ = null, hoverBusy = false;
  canvas.addEventListener("pointermove", e => {
    if (!fine() || e.buttons) return;
    hoverQ = e; if (hoverBusy) return; hoverBusy = true;
    requestAnimationFrame(() => {
      hoverBusy = false; if (disposed || !hoverQ) return;
      const id = pickAt(hoverQ); hoverQ = null;
      canvas.classList.toggle("is-hover", !!id);
      if (id !== hover) { hover = id; refreshTargets(); }
    });
  });
  canvas.addEventListener("pointerleave", () => { if (hover) { hover = null; canvas.classList.remove("is-hover"); refreshTargets(); } });

  /* teclado: flechas giran, +/- acercan, Escape cierra */
  canvas.addEventListener("keydown", e => {
    const step = 0.2, s = sph(camera.position, controls.target);
    let used = true;
    if (e.key === "ArrowLeft") s.theta -= step; else if (e.key === "ArrowRight") s.theta += step;
    else if (e.key === "ArrowUp") s.phi -= step; else if (e.key === "ArrowDown") s.phi += step;
    else if (e.key === "+" || e.key === "=") s.radius *= 0.88; else if (e.key === "-" || e.key === "_") s.radius /= 0.88;
    else used = false;
    if (!used) return;
    e.preventDefault(); stopAuto(); hideHint(); moved = true; tween = null;
    s.phi = THREE.MathUtils.clamp(s.phi, controls.minPolarAngle, controls.maxPolarAngle); s.radius = THREE.MathUtils.clamp(s.radius, controls.minDistance, controls.maxDistance);
    camera.position.copy(controls.target).add(new THREE.Vector3().setFromSpherical(s)); invalidate();
  });
  const onKey = e => { if (e.key === "Escape" && selected) { e.preventDefault(); closeZone(); } };
  const onDocDown = e => { if (selected && !root.contains(e.target)) closeZone(); };
  document.addEventListener("keydown", onKey);
  document.addEventListener("pointerdown", onDocDown);

  /* ---- panel ---- */
  function fillPanel(id) {
    const z = data.get(id) || {};
    panel.innerHTML = `<button type="button" class="plate-close" aria-label="Cerrar">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>
      ${z.share ? `<span class="plate-share">${esc(z.share)}</span>` : ""}
      <h3 class="plate-title">${esc(z.title || z.name || "")}</h3>
      ${z.text ? `<p class="plate-text">${esc(z.text)}</p>` : ""}
      ${z.examples ? `<p class="plate-ex"><strong>Ejemplos</strong>${esc(z.examples)}</p>` : ""}
      ${z.tip ? `<p class="plate-tip"><strong>Consejo</strong>${esc(z.tip)}</p>` : ""}`;
    panel.querySelector(".plate-close").addEventListener("click", () => closeZone());
  }

  function openZone(id, chip) {
    const z = zones[id]; if (!z || !data.has(id)) return;
    stopAuto(); hideHint();
    if (!selected) saved = { t: controls.target.clone(), s: sph(camera.position, controls.target) };
    if (selected === id) { if (chip) panel.focus({ preventScroll: true }); return; }
    selected = id; openedBy = chip || null;
    fillPanel(id);
    panel.classList.add("open"); panel.removeAttribute("aria-hidden");
    chips.forEach(c => c.setAttribute("aria-expanded", String(c.dataset.zone === id)));
    refreshTargets();
    const dir = new THREE.Vector3(z.center.x, 0, z.center.z), theta = dir.length() > 0.5 ? Math.atan2(dir.x, dir.z) : sph(camera.position, controls.target).theta;
    flyTo(new THREE.Vector3(z.center.x * 0.9, Math.min(0.5, z.center.y * 0.6), z.center.z * 0.9), new THREE.Spherical(Math.min((FOCUS_DIST[id] || 5) * (stage.dataset.mode === "side" ? 1 : 1.25), controls.maxDistance), 0.95, theta), 1);
    if (chip) panel.focus({ preventScroll: true });
    if (phone()) stage.scrollIntoView({ behavior: calm() ? "auto" : "smooth", block: "start" });
  }
  function closeZone() {
    if (!selected) return;
    const back = openedBy; selected = null; openedBy = null;
    panel.classList.remove("open");
    chips.forEach(c => c.setAttribute("aria-expanded", "false"));
    refreshTargets();
    if (saved) flyTo(saved.t, saved.s, 0);
    saved = null;
    if (back && root.contains(document.activeElement)) back.focus({ preventScroll: true });
  }

  chips.forEach(c => { c.disabled = false; c.addEventListener("click", () => (selected === c.dataset.zone ? closeZone() : openZone(c.dataset.zone, c))); });

  /* ---- tamaño, visibilidad, primer fotograma ---- */
  const ro = new ResizeObserver(resize); ro.observe(stage);
  const io = new IntersectionObserver(es => { visible = es[0].isIntersecting; if (visible) invalidate(); }); io.observe(stage);
  canvas.addEventListener("webglcontextlost", e => e.preventDefault());
  canvas.addEventListener("webglcontextrestored", invalidate);
  resize(); placeOverview();
  if (loadMsg) loadMsg.remove();
  if (hint) hint.hidden = false;
  invalidate();

  /* ---- limpieza: libera memoria de la tarjeta gráfica al salir ---- */
  function dispose() {
    if (disposed) return; disposed = true;
    cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); controls.dispose();
    document.removeEventListener("keydown", onKey); document.removeEventListener("pointerdown", onDocDown);
    const seen = new Set();
    scene.traverse(o => {
      if (o.geometry && !seen.has(o.geometry)) { seen.add(o.geometry); o.geometry.dispose(); }
      const ms = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : [];
      ms.forEach(m => { if (!seen.has(m)) { seen.add(m); m.dispose(); } });
    });
    envRT.dispose(); renderer.dispose(); renderer.forceContextLoss(); canvas.remove();
  }
  return { dispose };
}
