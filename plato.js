/* Visor 3D del plato de Harvard (Three.js). Se carga solo al abrir el recurso: app.js hace import("./plato.js").
   Todo el contenido (textos) llega por datos; aquí solo hay geometría, cámara e interacción.
   Para sustituir una pieza por un modelo .glb: en buildScene(), cambia el builder de ese alimento por una carga con
   GLTFLoader (three/addons/loaders/GLTFLoader.js) y añade el resultado al grupo de su zona. */
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { buildScene } from "./plato-escena.js";

const esc = (s = "") => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
/* texto con formato (data.js): color, negrita, tamaño, letra y alineación */
const rich = s => window.academiaRich ? window.academiaRich.html(s) : esc(s);
const fine = () => matchMedia("(hover: hover) and (pointer: fine)").matches;
const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const phone = () => matchMedia("(max-width: 760px)").matches;
const FOCUS_DIST = { verduras: 8.4, proteina: 6.4, cereales: 6.4, aceite: 6.0, agua: 5.6 };
const HALF_EXTENT = 5.3;   /* medio ancho que debe caber en pantalla en la vista general */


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
  scene.add(new THREE.HemisphereLight(0xfff6ea, 0xcfd6dc, 0.45));
  const sun = new THREE.DirectionalLight(0xfff3e2, 2.6); sun.position.set(4, 9, 5); sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048); sun.shadow.radius = 5; sun.shadow.bias = -0.0003; sun.shadow.normalBias = 0.02;
  Object.assign(sun.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6, near: 1, far: 24 }); scene.add(sun);
  const fillLight = new THREE.DirectionalLight(0xdbe8ff, 0.7); fillLight.position.set(-6, 4, -3); scene.add(fillLight);   /* luz de relleno suave, sin sombra */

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
    const x = side ? shift * (panel.offsetWidth + 28) / 2.6 : 0, y = bottom ? shift * H * 0.15 : 0;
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
    placeLabels();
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
      ${z.share ? `<span class="plate-share">${rich(z.share)}</span>` : ""}
      <h3 class="plate-title">${rich(z.title || z.name || "")}</h3>
      ${z.text ? `<p class="plate-text">${rich(z.text)}</p>` : ""}
      ${z.examples ? `<p class="plate-ex"><strong>Ejemplos</strong>${rich(z.examples)}</p>` : ""}
      ${z.tip ? `<p class="plate-tip"><strong>Consejo</strong>${rich(z.tip)}</p>` : ""}`;
    panel.querySelector(".plate-close").addEventListener("click", () => closeZone());
  }

  function openZone(id, chip) {
    const z = zones[id]; if (!z || !data.has(id)) return;
    stopAuto(); hideHint();
    if (!selected) saved = { t: controls.target.clone(), s: sph(camera.position, controls.target) };
    if (selected === id) { if (chip) panel.focus({ preventScroll: true }); return; }
    selected = id; openedBy = chip || null;
    fillPanel(id);
    panel.classList.add("open"); panel.removeAttribute("aria-hidden"); stage.classList.add("has-sel");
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
    panel.classList.remove("open"); stage.classList.remove("has-sel");
    chips.forEach(c => c.setAttribute("aria-expanded", "false"));
    refreshTargets();
    if (saved) flyTo(saved.t, saved.s, 0);
    saved = null;
    if (back && root.contains(document.activeElement)) back.focus({ preventScroll: true });
  }

  chips.forEach(c => { c.disabled = false; c.addEventListener("click", () => (selected === c.dataset.zone ? closeZone() : openZone(c.dataset.zone, c))); });

  /* ---- etiquetas sobre cada zona (como los rótulos de la infografía); siguen al objeto al girar ----
     Son un atajo visual con el ratón o el dedo; para teclado y lectores de pantalla están los botones de debajo. */
  const labels = Object.values(zones).filter(z => data.has(z.id)).map(z => {
    const b = document.createElement("button");
    b.type = "button"; b.className = "plate-label"; b.tabIndex = -1; b.setAttribute("aria-hidden", "true");
    b.textContent = data.get(z.id).name || data.get(z.id).title || "";
    b.addEventListener("click", () => openZone(z.id, null));
    stage.appendChild(b);
    return { z, b, p: new THREE.Vector3() };
  });
  function placeLabels() {
    for (const L of labels) {
      L.p.set(L.z.center.x, L.z.top + L.z.cur.lift + 0.25, L.z.center.z).project(camera);
      const off = L.p.z > 1 || Math.abs(L.p.x) > 1.05 || Math.abs(L.p.y) > 1.05;
      L.b.classList.toggle("off", off);
      if (!off) L.b.style.transform = `translate(${((L.p.x + 1) / 2 * W).toFixed(1)}px, ${((1 - L.p.y) / 2 * H).toFixed(1)}px) translate(-50%, -100%)`;
    }
  }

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
      ms.forEach(m => {
        if (seen.has(m)) return; seen.add(m);
        for (const v of Object.values(m)) if (v && v.isTexture && !seen.has(v)) { seen.add(v); v.dispose(); }   /* texturas pintadas en canvas */
        m.dispose();
      });
    });
    envRT.dispose(); renderer.dispose(); renderer.forceContextLoss(); canvas.remove();
    labels.forEach(L => L.b.remove());
  }
  return { dispose };
}
