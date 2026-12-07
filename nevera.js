/* Inicio con nevera: abrir y cerrar (GSAP), calendario del mes, fotos de los alimentos y modo claro/oscuro.
   GSAP 3.12.5 llega de cdnjs antes que este archivo. Si no carga, la nevera se abre igual con las transiciones de nevera.css. */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const fr = $("#fr"), magnet = $("#fr-magnet"), inside = $("#fr-inside"), closeBtn = $("#fr-close");
  const hintClosed = $(".fr-hint-closed"), hintOpen = $(".fr-hint-open");
  const reduceMQ = matchMedia("(prefers-reduced-motion: reduce)");
  let calm = reduceMQ.matches;

  /* Los alimentos son dibujos propios (SVG en index.html), a escala real respecto a la nevera: sin fotos externas. */

  /* ---------- abrir y cerrar ---------- */
  const doorL = $("#fr-door-l"), doorR = $("#fr-door-r");
  const g = window.gsap;
  const openAngle = () => parseFloat(getComputedStyle(fr).getPropertyValue("--fr-open")) || 120;
  let tl = null;
  if (g) {
    fr.classList.add("is-gsap");
    const q = g.utils.selector(fr); // selectores limitados a la nevera
    tl = g.timeline({ paused: true, defaults: { ease: "power3.out" },
      onReverseComplete: () => g.set(inside, { visibility: "hidden" }) });
    tl.set(inside, { visibility: "visible" }, 0)
      // la puerta del imán se despega primero; la otra la sigue un instante después
      // el ángulo sale de --fr-open (nevera.css): más abierto en ordenador que en el móvil
      .to(doorR, { rotationY: () => openAngle(), duration: 1.1, ease: "power3.inOut" }, 0)
      .to(doorL, { rotationY: () => -openAngle(), duration: 1.1, ease: "power3.inOut" }, 0.08)
      // la luz se enciende con un pequeño parpadeo, como un LED de verdad
      .to(q(".fr-led"), { keyframes: { opacity: [0, 1, .45, 1] }, duration: .28, ease: "none" }, 0.2)
      .to(q(".fr-dark"), { opacity: 0, duration: .5, ease: "power2.out" }, 0.2)
      .to(q(".fr-spill"), { opacity: 1, duration: .8, ease: "power2.out" }, 0.25)
      // los alimentos aparecen balda a balda, de arriba abajo
      .from(q(".fr-pop"), { yPercent: 10, opacity: 0, scale: .96, duration: .6, stagger: .08 }, 0.5)
      .from(q(".fr-crisper"), { opacity: 0, y: 6, duration: .5 }, 0.62);
  }

  let open = false;
  function setOpen(v, focus = true) {
    if (v === open) return;
    open = v;
    fr.dataset.open = String(v);
    magnet.setAttribute("aria-expanded", String(v));
    if (v) inside.removeAttribute("inert"); else inside.setAttribute("inert", "");
    closeBtn.hidden = !v;
    hintClosed.hidden = v; hintOpen.hidden = !v;
    const hf = $(".fr-hint-food"); if (hf && !v) hf.hidden = true;
    magnet.classList.remove("is-nudging");
    if (tl) {
      if (calm) tl.progress(v ? 1 : 0).pause();
      else if (v) tl.timeScale(1).play();
      else tl.timeScale(1.7).reverse(); // cerrar, más rápido que abrir
      if (calm && !v) g.set(inside, { visibility: "hidden" });
    }
    if (v && focus) setTimeout(() => { if (open) $(".fr-food", inside)?.focus({ preventScroll: true }); }, calm ? 0 : 900);
    if (!v && focus) magnet.focus({ preventScroll: true });
  }
  magnet.addEventListener("click", () => setOpen(!open));
  closeBtn.addEventListener("click", () => setOpen(false));
  document.addEventListener("keydown", e => { if (e.key === "Escape" && open) setOpen(false); });
  $$("[data-open-fridge]").forEach(b => b.addEventListener("click", () => {
    const stacked = innerWidth < 1000;
    if (stacked) fr.scrollIntoView({ behavior: calm ? "auto" : "smooth", block: "center" });
    if (open) { $(".fr-food", inside)?.focus({ preventScroll: true }); return; }
    setTimeout(() => setOpen(true), stacked && !calm ? 480 : 0);
  }));

  /* al pasar de ordenador a móvil (o girar la pantalla) cambia el ángulo de las puertas: se recalcula */
  let rz = 0;
  addEventListener("resize", () => { clearTimeout(rz); rz = setTimeout(() => { if (!tl) return; const p = tl.progress(); tl.invalidate(); tl.progress(p); }, 150); });

  /* el nombre de la guía va en la etiqueta de la balda; la pregunta completa, en la línea de arriba de la nevera
     (así ningún texto se sale de su etiqueta ni queda tapado por una puerta) */
  const hintFood = $(".fr-hint-food");
  const showFood = a => {
    if (!hintFood) return;
    const b = $(".fr-tag b", a), i = $(".fr-tag i", a);
    if (a && b) { hintFood.textContent = b.textContent + (i ? " · " + i.textContent : ""); hintFood.hidden = false; hintOpen.hidden = true; }
    else { hintFood.hidden = true; hintOpen.hidden = !open; }
  };
  $$(".fr-food", inside).forEach(a => {
    a.addEventListener("pointerenter", () => showFood(a));
    a.addEventListener("pointerleave", () => showFood(null));
    a.addEventListener("focus", () => showFood(a));
    a.addEventListener("blur", () => showFood(null));
  });

  /* movimiento reducido: se puede cambiar con la página abierta */
  if (g) {
    g.matchMedia().add({ reduce: "(prefers-reduced-motion: reduce)", full: "(prefers-reduced-motion: no-preference)" }, ctx => {
      calm = ctx.conditions.reduce;
      if (tl) tl.progress(open ? 1 : 0).pause();
    });
  } else reduceMQ.addEventListener?.("change", e => { calm = e.matches; });

  /* un guiño al imán la primera vez, para que se vea que se puede pulsar */
  if (!calm) setTimeout(() => { if (open) return; magnet.classList.add("is-nudging"); setTimeout(() => magnet.classList.remove("is-nudging"), 900); }, 2600);
  if (location.hash === "#abierta") setTimeout(() => setOpen(true, false), 300);
  addEventListener("hashchange", () => { if (location.hash === "#abierta") setOpen(true, false); });

  /* ---------- calendario: días del mes actual, sin nombre de mes ---------- */
  const grid = $("#fr-cal-grid");
  if (grid) {
    const now = new Date(), y = now.getFullYear(), m = now.getMonth();
    const first = (new Date(y, m, 1).getDay() + 6) % 7, days = new Date(y, m + 1, 0).getDate();
    let h = ["L", "M", "X", "J", "V", "S", "D"].map(d => `<b>${d}</b>`).join("");
    for (let i = 0; i < first; i++) h += `<span class="out">0</span>`;
    for (let d = 1; d <= days; d++) {
      const col = (first + d - 1) % 7;
      h += `<span class="${[col > 4 ? "we" : "", d === now.getDate() ? "today" : ""].join(" ").trim()}">${d}</span>`;
    }
    grid.innerHTML = h;
  }

  /* ---------- modo claro / oscuro (misma clave que la Academia) ---------- */
  const tb = $("#nv-theme"), root = document.documentElement;
  const dark = () => root.dataset.theme ? root.dataset.theme === "dark" : matchMedia("(prefers-color-scheme: dark)").matches;
  const syncTheme = () => { const d = dark(); tb.setAttribute("aria-label", d ? "Cambiar a modo claro" : "Cambiar a modo oscuro"); tb.title = tb.getAttribute("aria-label"); };
  tb.addEventListener("click", () => { const n = dark() ? "light" : "dark"; root.dataset.theme = n; try { localStorage.setItem("academia-tema", n); } catch (e) {} syncTheme(); });
  syncTheme();
})();
