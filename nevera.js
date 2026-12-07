/* Inicio con nevera: abrir y cerrar (GSAP), calendario del mes, fotos de los alimentos y modo claro/oscuro.
   GSAP 3.12.5 llega de cdnjs antes que este archivo. Si no carga, la nevera se abre igual con las transiciones de nevera.css. */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const fr = $("#fr"), magnet = $("#fr-magnet"), inside = $("#fr-inside"), closeBtn = $("#fr-close");
  const hintClosed = $(".fr-hint-closed"), hintOpen = $(".fr-hint-open");
  const reduceMQ = matchMedia("(prefers-reduced-motion: reduce)");
  let calm = reduceMQ.matches;

  /* ---------- fotos de los alimentos ----------
     Fotos de Pexels (licencia de Pexels: uso libre, también comercial, sin atribución obligatoria; la damos en el pie igualmente).
     Se enlazan desde su CDN, no están descargadas. Cada foto se recorta con «vb» (zona de la foto, en píxeles de la versión de
     1200 px de ancho) y «clip» (silueta del alimento, mismas coordenadas). Si una foto no carga, se queda la ilustración vectorial.
       hummus   https://www.pexels.com/photo/bowl-of-food-with-fresh-mint-herbs-14774987/                         Shameel Mukkath
       carne    https://www.pexels.com/photo/raw-beef-meat-on-white-background-112781/                           Markus Spiske
       yogur    https://www.pexels.com/photo/bottle-container-cream-creamy-373882/                               Burst
       cereales https://www.pexels.com/photo/six-fruit-cereals-in-clear-glass-mason-jars-on-white-surface-1640768/ Ella Olsson
       cajón    https://www.pexels.com/photo/red-tomatoes-and-green-vegetables-on-white-table-3987343/            ready made
     Para usar fotos propias: guárdalas en assets/nevera/alimentos/ y cambia «src» (y, si cambia el encuadre, «vb» y «clip»). */
  const PX = (id, w = 800) => `https://images.pexels.com/photos/${id}/pexels-photo-${id}.jpeg?auto=compress&cs=tinysrgb&w=${w}`;
  const FOTOS = {
    hummus: { src: PX(14774987), w: 1200, h: 1200, vb: "222 436 714 496",
      clip: "M228,604 A351,160 0 0 1 930,604 C926,690 884,784 824,850 C780,900 728,925 625,927 C520,925 462,900 408,862 C330,792 236,700 228,604 Z" },
    carne: { src: PX(112781), w: 1200, h: 762, vb: "294 340 804 404",
      clip: "M302,600 C300,522 398,470 518,440 C600,402 700,352 780,350 C900,350 1048,380 1088,450 C1104,520 1088,640 1040,700 C900,738 600,734 422,720 C342,710 304,670 302,600 Z" },
    yogur: { src: PX(373882), w: 1200, h: 1800, vb: "380 772 432 742",
      clip: "M410,792 C410,782 418,778 432,778 L758,778 C772,778 782,782 782,792 L782,880 C795,900 805,925 806,960 L806,1475 C806,1498 792,1508 770,1508 L420,1508 C398,1508 385,1498 385,1475 L385,960 C386,925 396,900 410,880 Z" },
    cereales: { src: PX(1640768), w: 1200, h: 900, vb: "792 146 294 596",
      clip: "M797,162 Q797,151 810,151 L1068,151 Q1081,151 1081,162 L1081,192 Q1068,205 1066,225 L1063,400 Q1074,410 1075,428 L1075,445 Q1064,458 1063,475 L1061,722 Q1060,737 1045,737 L845,737 Q831,737 830,722 L828,475 Q818,458 817,445 L817,428 Q818,410 828,400 L825,225 Q810,205 797,192 Z" },
  };
  const CAJON = PX(3987343, 600); // verduras del cajón (decorativo)

  let uid = 0;
  const photoSVG = f => {
    const id = "fr-clip-" + (++uid);
    return `<svg class="fr-photo" viewBox="${f.vb}" aria-hidden="true" focusable="false"><defs><clipPath id="${id}"><path d="${f.clip}"/></clipPath></defs><image href="${f.src}" width="${f.w}" height="${f.h}" clip-path="url(#${id})" preserveAspectRatio="none"/></svg>`;
  };
  // miniaturas de la lista: mientras llega la foto, la ilustración de la nevera
  $$(".nv-thumb[data-food]").forEach(t => { const s = $(`.fr-food[data-food="${t.dataset.food}"] .fr-art svg`); if (s) t.append(s.cloneNode(true)); });
  Object.entries(FOTOS).forEach(([food, f]) => {
    const img = new Image();
    img.decoding = "async";
    img.onload = () => {
      $$(`.fr-food[data-food="${food}"] .fr-art`).forEach(art => { art.insertAdjacentHTML("afterbegin", photoSVG(f)); art.classList.add("has-photo"); });
      $$(`.nv-thumb[data-food="${food}"]`).forEach(t => { t.innerHTML = photoSVG(f); });
    };
    img.src = f.src;
  });
  const crisper = $("#fr-crisper");
  if (crisper) { const img = new Image(); img.onload = () => { crisper.style.setProperty("--cajon", `url("${CAJON}")`); crisper.classList.add("has-photo"); }; img.src = CAJON; }

  /* ---------- abrir y cerrar ---------- */
  const doorL = $("#fr-door-l"), doorR = $("#fr-door-r");
  const g = window.gsap;
  let tl = null;
  if (g) {
    fr.classList.add("is-gsap");
    const q = g.utils.selector(fr); // selectores limitados a la nevera
    tl = g.timeline({ paused: true, defaults: { ease: "power3.out" },
      onReverseComplete: () => g.set(inside, { visibility: "hidden" }) });
    tl.set(inside, { visibility: "visible" }, 0)
      // la puerta del imán se despega primero; la otra la sigue un instante después
      .to(doorR, { rotationY: 100, duration: 1.05, ease: "power3.inOut" }, 0)
      .to(doorL, { rotationY: -100, duration: 1.05, ease: "power3.inOut" }, 0.08)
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
