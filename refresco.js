/* Recurso «¿Refresco cero o azucarado?» (bloque «refresco»): diapositivas interactivas.
   Se usa dentro de la Academia (textos editables) y en refresco.html (textos por defecto).
   Reutiliza la navegación de etiquetado.js (window.academiaLabel) y las clases de etiquetado.css, nutriscore.css
   y proteina.css (pr-panel, pr-out, pr-seg, pr-ico, pr-num, pr-stats, pr-note, pr-ref, pr-sl, pr-cond, pr-bar).
   window.academiaRefresco.html(slides) devuelve el marcado; mount(root) le da vida y devuelve { go, dispose }.
   Los textos (título, texto y nota de cada diapositiva) vienen de data.js (refrescoSlides).
   Aquí están, en un solo sitio, las cifras con su fuente (DATA, SRC) y los rótulos de las visualizaciones. */
(() => {
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const R = t => window.academiaRich ? window.academiaRich.html(t) : esc(t);
  const para = t => window.academiaRich ? window.academiaRich.paras(t, "lbl-text") : esc(t).split(/\n+/).filter(Boolean).map(x => `<p class="lbl-text">${x}</p>`).join("");
  const dec = (v, d = 1) => (Math.round(v * 10 ** d) / 10 ** d).toFixed(d).replace(".", ",").replace(/,0+$/, "");
  const fmtN = n => Math.round(n).toLocaleString("es-ES");

  /* ================= datos (un solo sitio) =================
     Refresco de cola azucarado en España: 10,6 g de azúcares por 100 ml → 35 g y 139 kcal por lata de 330 ml (información del fabricante).
     OMS. Guideline: sugars intake for adults and children. 2015: azúcares libres < 10 % de la energía (unos 50 g con 2.000 kcal); mejor < 5 % (unos 25 g).
     McGlynn ND, Khan TA, et al. JAMA Netw Open. 2022;5(3):e222092: 17 ensayos; cambiar bebidas azucaradas por bebidas con edulcorantes
       → −1,06 kg de peso de media (IC 95 % −1,71 a −0,41), algo menos de grasa corporal, sin señales de daño.
     EFSA. Scientific opinion on the re-evaluation of aspartame (E 951). EFSA J. 2013;11(12):3496: IDA 40 mg/kg/día
       (dosis sin efecto adverso en animales, 4.000 mg/kg/día, dividida entre 100).
     OMS/IARC/JECFA. Aspartame hazard and risk assessment results released. 14-7-2023: se mantiene la IDA de 40 mg/kg;
       con 200-300 mg por lata, un adulto de 70 kg tendría que beber más de 9-14 latas al día para pasarla. */
  const DATA = { can: 35, kcal: 139, who: [25, 50], ida: 40, noael: 4000, perCan: [200, 300], kg: -1.06, trials: 17 };
  const SRC = {
    label: `Información nutricional del fabricante (refresco de cola, España): 10,6 g de azúcares por 100 ml.`,
    who15: `OMS. <i>Guideline: sugars intake for adults and children</i>. 2015. <a href="https://www.who.int/publications/i/item/9789241549028" target="_blank" rel="noopener">who.int</a>`,
    mcglynn: `McGlynn ND, et al. <i>JAMA Netw Open.</i> 2022;5(3):e222092. <a href="https://doi.org/10.1001/jamanetworkopen.2022.2092" target="_blank" rel="noopener">doi:10.1001/jamanetworkopen.2022.2092</a>`,
    efsa: `EFSA. <i>EFSA J.</i> 2013;11(12):3496. <a href="https://doi.org/10.2903/j.efsa.2013.3496" target="_blank" rel="noopener">doi:10.2903/j.efsa.2013.3496</a>`,
    who23: `OMS. Evaluación del aspartamo (IARC y JECFA). 14 de julio de 2023. <a href="https://www.who.int/news/item/14-07-2023-aspartame-hazard-and-risk-assessment-results-released" target="_blank" rel="noopener">who.int</a>`
  };
  const ICO = {
    check: '<path d="M6 12.5l4 4L18 8"/>',
    info: '<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5M12 8h.01"/>'
  };
  const ico = (k, c = "") => `<svg class="pr-ico ${c}" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${ICO[k]}</svg>`;
  const ref = (...ks) => `<p class="ns-fine pr-ref">Fuente: ${ks.map(k => SRC[k]).join(" · ")}</p>`;
  const can = (cls = "") => `<svg class="rf-can ${cls}" viewBox="0 0 40 64" aria-hidden="true"><path d="M8 6h24l2 4v44l-2 4H8l-2-4V10z" class="rf-can-b"/><path d="M6 20h28M6 46h28" class="rf-can-l"/><path d="M12 3h16" class="rf-can-t"/></svg>`;

  /* ================= lata genérica (sin marca): se abre en la 1.ª diapositiva y se vacía en la última ================= */
  const bigCan = (cls = "", names = ["REFRESCO"], mv = "") => `<svg class="rf-bigcan ${cls}"${mv && ` data-mv="${mv}"`} viewBox="0 0 120 190" aria-hidden="true" focusable="false">
      <path class="rf-bc-body" d="M22 30h76l8 12v128l-9 12H23l-9-12V42z"/>
      <path class="rf-bc-shine" d="M28 46v120"/>
      <path class="rf-bc-band" d="M14 80c30-14 62 14 92 0v44c-30 14-62-14-92 0z"/>
      ${names.map((n, i) => `<text class="rf-bc-name" x="60" y="${108 - (names.length - 1) * 8 + i * 17}" text-anchor="middle">${n}</text>`).join("")}
      <ellipse class="rf-bc-lid" cx="60" cy="30" rx="38" ry="9"/>
      <ellipse class="rf-bc-hole" cx="60" cy="33" rx="12" ry="4"/>
      <g class="rf-bc-tab"><rect x="51" y="18" width="18" height="14" rx="7"/><circle cx="60" cy="29" r="2.5"/></g>
    </svg>`;
  const FIZZ = [[-30, -70, 7, 0], [-12, -96, 5, 60], [6, -80, 9, 20], [24, -92, 5, 110], [36, -60, 6, 40], [-40, -44, 4, 130], [14, -116, 4, 170], [-20, -122, 6, 220], [30, -108, 3, 260], [0, -60, 4, 90]];
  const openBox = () => `<div class="rf-open" data-rf-open>
      <div class="rf-big" aria-hidden="true">${bigCan()}<div class="rf-fizz">${FIZZ.map(([x, y, r, d]) => `<i style="--x:${x}px;--y:${y}px;--r:${r}px;--d:${d}ms"></i>`).join("")}</div></div>
      <button type="button" class="lbl-btn ghost" data-rf-openb aria-pressed="false">Abrir la lata</button>
    </div>`;
  const pourBtn = () => `<p class="rf-pourbar"><button type="button" class="lbl-btn ghost" data-rf-pourb>Vaciar la lata</button></p>`;
  /* diapositiva 2: «1 lata normal VS 1 lata zero zero», dentro del panel */
  const zeroCan = mv => bigCan("rf-zero", ["ZERO", "ZERO"], mv);
  const duo = () => `<div class="rf-duo" role="img" aria-label="1 lata de refresco normal frente a 1 lata zero zero">
      <span class="rf-one"><b class="pr-num" data-mv="rf-uno-normal">1</b>${bigCan("", undefined, "rf-lata-normal")}</span><span class="rf-vs" data-mv="rf-vs">VS</span><span class="rf-one"><b class="pr-num" data-mv="rf-uno-zero">1</b>${zeroCan("rf-lata-zero")}</span></div>`;

  /* diapositiva 4: latas colocadas como bolos (1, 2, 3…); caben hasta 28 (7 filas), más que las 26 del peso máximo */
  const PIN_ROWS = 7;
  const pins = () => `<div class="rf-pins" aria-hidden="true">
      <div class="rf-tri" data-mv="rf-latas-fondo">${Array.from({ length: PIN_ROWS }, (_, r) => `<div class="rf-trow">${Array.from({ length: r + 1 }, (_, c) => `<span class="rf-pin" style="--i:${r * (r + 1) / 2 + c}">${zeroCan()}</span>`).join("")}</div>`).join("")}</div>
    </div>`;
  const EXTRA = { azucar: openBox, latas: pins, final: pourBtn };

  /* el refresco se derrama por encima de la página, se acumula abajo y se va. Es decorativo: no tapa los clics. */
  const POUR_MS = 5600;
  function spill() {
    const d = document.createElement("div");
    d.className = "rf-spill"; d.setAttribute("aria-hidden", "true");
    const wave = "M0 24" + " q50 -24 100 0 t100 0".repeat(12) + " V400 H0Z";
    d.innerHTML = `<div class="rf-sp-can">${bigCan()}</div><div class="rf-sp-stream"><i></i></div>
      <div class="rf-sp-pool"><svg viewBox="0 0 2400 400" preserveAspectRatio="none"><path d="${wave}"/></svg>
      ${[8, 19, 31, 44, 57, 68, 79, 91].map((x, i) => `<b style="left:${x}%;--d:${(i * 270) % 1100}ms;--r:${5 + (i % 3) * 3}px"></b>`).join("")}</div>`;
    document.body.appendChild(d);
    return d;
  }

  /* ================= 1 · cuánto azúcar ================= */
  const MAXG = 150;
  const sugarFig = () => `<div class="ns-panel pr-panel" style="--tint:#8E1B4C" data-rf-sg>
      <label class="pr-sl"><span class="ns-cap">Latas al día <output data-rf-n></output></span>
        <input class="lbl-range" type="range" min="0" max="4" step="1" value="1" aria-label="Latas al día" data-rf-range="n"></label>
      <div class="rf-cans" data-rf-cans aria-hidden="true">${[0, 1, 2, 3].map(i => can("i" + i)).join("")}</div>
      <div class="rf-chart">
        <div class="rf-lim" style="--x:${DATA.who[0] / MAXG}"><span class="ns-fine">${DATA.who[0]} g</span></div>
        <div class="rf-lim rf-lim-max" style="--x:${DATA.who[1] / MAXG}"><span class="ns-fine">${DATA.who[1]} g</span></div>
        <div class="rf-row"><span class="ns-cap">Azucarado</span><div class="pr-bar rf-bar"><i data-rf-bar></i></div><b class="ns-cap rf-g" data-rf-g></b></div>
        <div class="rf-row rf-row-0"><span class="ns-cap">Cero</span><div class="pr-bar rf-bar"><i style="--v:0"></i></div><b class="ns-cap rf-g">0 g</b></div>
      </div>
      <p class="ns-fine">Líneas: lo que la OMS considera mejor (${DATA.who[0]} g de azúcares libres al día) y el máximo (${DATA.who[1]} g).</p>
      <p class="pr-out ns-cap" role="status" aria-live="polite" data-rf-sgout></p>
      ${ref("label", "who15")}
    </div>`;

  /* ================= 2 · el cambio ayuda ================= */
  const swapFig = () => `<div class="ns-panel pr-panel" style="--tint:#2F8F5B">
      ${duo()}
      <div class="pr-stats">
        <div><b class="pr-num">${DATA.trials}</b><span class="ns-fine">ensayos con personas</span></div>
        <div><b class="pr-num">${dec(DATA.kg, 2)} kg</b><span class="ns-fine">de peso de media al cambiar azucarado por cero</span></div>
        <div><b class="pr-num">0</b><span class="ns-fine">señales de daño</span></div>
      </div>
      <ul class="pr-cond">${["Menos peso y algo menos de grasa corporal", "Mejoras pequeñas, pero en la buena dirección", "Resultados parecidos a cambiarlo por agua"].map(c => `<li>${ico("check")}<span class="ns-cap">${esc(c)}</span></li>`).join("")}</ul>
      ${ref("mcglynn")}
    </div>`;

  /* ================= 3 · ¿son seguros? (la dosis del laboratorio frente a la de una lata) ================= */
  const KG0 = 70;
  const SAFE = [
    { b: "Laboratorio", mg: DATA.noael * KG0, t: `En animales, ni con ${fmtN(DATA.noael)} mg por kilo al día se vio daño. En una persona de ${KG0} kg serían unos ${fmtN(DATA.noael * KG0 / 1000)} g de aspartamo al día.` },
    { b: "Límite seguro", mg: DATA.ida * KG0, t: `Esa dosis se divide entre 100 para tener margen: así sale la ingesta diaria admisible (IDA), ${DATA.ida} mg por kilo. Para ${KG0} kg, ${fmtN(DATA.ida * KG0)} mg al día, toda la vida.` },
    { b: "Una lata", mg: 250, t: `Una lata de refresco cero lleva entre ${DATA.perCan[0]} y ${DATA.perCan[1]} mg. Es una pequeña parte del límite, y el límite ya está muy lejos de la dosis del laboratorio.` }
  ];
  const LOGMAX = Math.log10(SAFE[0].mg), LOGMIN = 1;
  const lw = mg => Math.max(0.02, (Math.log10(mg) - LOGMIN) / (LOGMAX - LOGMIN));
  const safeFig = () => `<div class="ns-panel pr-panel" style="--tint:#8E1B4C" data-rf-sf data-on="0">
      <p class="ns-cap pr-cap">Aspartamo, persona de ${KG0} kg</p>
      <div class="rf-safe">${SAFE.map((s, i) => `<div class="rf-srow rf-srow-${i}"><span class="ns-cap">${esc(s.b)}</span><div class="pr-bar rf-sbar"><i style="--w:${lw(s.mg).toFixed(3)}"></i></div><b class="ns-fine rf-mg">${i === 2 ? `${DATA.perCan[0]}–${DATA.perCan[1]} mg` : `${fmtN(s.mg)} mg`}</b></div>`).join("")}</div>
      <p class="ns-fine">Escala logarítmica: cada salto es 10 veces más.</p>
      <div class="pr-seg pr-seg3" role="group" aria-label="Qué mirar">${SAFE.map((s, i) => `<button type="button" data-rf-sfb="${i}" aria-pressed="${i === 0}">${esc(s.b)}</button>`).join("")}</div>
      <p class="pr-out ns-cap" role="status" aria-live="polite" data-rf-sfout></p>
      ${ref("efsa", "who23")}
    </div>`;

  /* ================= 4 · ¿cuántas latas? ================= */
  const calcFig = () => `<div class="ns-panel pr-panel" style="--tint:#2F8F5B" data-rf-calc>
      <label class="pr-sl"><span class="ns-cap">Tu peso <output data-rf-kg></output></span>
        <input class="lbl-range" type="range" min="40" max="130" step="1" value="70" aria-label="Peso en kilos" data-rf-range="kg"></label>
      <div class="pr-stats pr-stats2">
        <div><b class="pr-num" data-rf-ida></b><span class="ns-fine">de aspartamo al día: tu límite seguro (IDA)</span></div>
        <div><b class="pr-num" data-rf-cans2></b><span class="ns-fine">latas al día, todos los días, para llegar a él</span></div>
      </div>
      <p class="ns-fine">Latas del fondo: las enteras son el mínimo para llegar al límite; las tenues, hasta el máximo.</p>
      <p class="ns-fine">Calculado con ${DATA.perCan[0]}–${DATA.perCan[1]} mg por lata y sin contar otros alimentos con aspartamo. En 2023 la IARC lo clasificó como «posiblemente cancerígeno» (2B) por pruebas limitadas, y el comité de expertos de la OMS y la FAO mantuvo este límite.</p>
      ${ref("who23")}
    </div>`;

  /* ================= 5 · ¿como el agua? ================= */
  const POD = [
    { b: "Agua", c: "best", t: "La referencia. Hidrata y no aporta nada que no necesites. Nada la supera." },
    { b: "Refresco cero", c: "mid", t: "Sin azúcar ni calorías, pero no es una bebida saludable: no aporta nada bueno. Mejor que el azucarado, peor que el agua." },
    { b: "Azucarado", c: "low", t: "Unos 35 g de azúcar por lata. Es la opción que más se asocia a obesidad, diabetes tipo 2 y enfermedad del corazón." }
  ];
  const podFig = () => `<div class="ns-panel pr-panel" style="--tint:#2F8F5B" data-rf-pod>
      <div class="rf-pod" role="group" aria-label="Bebidas">${POD.map((p, i) => `<button type="button" class="rf-step rf-step-${p.c}" data-rf-podb="${i}" aria-pressed="${i === 0}"><span class="rf-place">${i + 1}.º</span><span class="ns-cap">${esc(p.b)}</span></button>`).join("")}</div>
      <p class="pr-out ns-cap" role="status" aria-live="polite" data-rf-podout></p>
    </div>`;

  /* ================= 6 · en definitiva ================= */
  const NOW = [
    { b: "Varios al día", k: "neg", t: "Pasarte al cero es una decisión inteligente: quitas de golpe mucho azúcar. Después, ve cambiando alguno por agua, con gas o con limón." },
    { b: "Alguno a la semana", k: "0", t: "Si es azucarado, el cero es mejor opción. Y si te apetece, que sea un rato de disfrute, no una costumbre." },
    { b: "Casi nunca", k: "pos", t: "Vas muy bien. Tu bebida de cada día ya es el agua." }
  ];
  const finalFig = () => `<div class="ns-panel pr-panel" style="--tint:#2F8F5B" data-rf-fin>
      <p class="ns-cap">¿Cuántos refrescos azucarados tomas?</p>
      <div class="pr-seg pr-seg3" role="group" aria-label="Cuántos tomas">${NOW.map((n, i) => `<button type="button" data-rf-finb="${i}" aria-pressed="${i === 0}">${esc(n.b)}</button>`).join("")}</div>
      <p class="pr-out ns-cap" role="status" aria-live="polite" data-rf-finout></p>
      <ul class="pr-cond">${["Cero mejor que azucarado", "Agua mejor que cualquier refresco", "A las dosis habituales, los edulcorantes autorizados se consideran seguros"].map(c => `<li>${ico("check")}<span class="ns-cap">${esc(c)}</span></li>`).join("")}</ul>
    </div>`;

  const RENDER = { azucar: sugarFig, cambio: swapFig, seguro: safeFig, latas: calcFig, agua: podFig, final: finalFig };

  function html(slides) {
    const fmt = x => (window.academiaLabel ? window.academiaLabel.fmt(x) : "");
    return `<section class="lbl ns pr rf" aria-roledescription="presentación" aria-label="¿Refresco cero o azucarado?" tabindex="-1">
      <div class="lbl-stage">
        ${slides.map((x, i) => {
          const fig = RENDER[x.id] ? RENDER[x.id]() : "";
          const note = x.note ? `<p class="ns-fine pr-note">${ico("info")}<span>${R(x.note)}</span></p>` : "";
          return `<div class="lbl-slide ns-slide pr-slide rf-slide-${x.id}" data-slide="${x.id}" role="group" aria-roledescription="diapositiva" aria-label="${i + 1} de ${slides.length}"${fmt(x)}>
            <div class="lbl-copy"><p class="ns-eyebrow"><span>${String(i + 1).padStart(2, "0")}</span>${esc(String(x.name || "").split(" · ").pop())}</p><h2 class="lbl-h">${R(x.title)}</h2>${para(x.text)}${note}${EXTRA[x.id] ? EXTRA[x.id]() : ""}</div>
            ${fig ? `<figure class="lbl-fig">${fig}</figure>` : ""}</div>`;
        }).join("")}
      </div>
      <div class="lbl-bar">
        <button type="button" class="lbl-btn ghost" data-lbl="prev">Anterior</button>
        <div class="lbl-dots">${slides.map((x, i) => `<button type="button" class="lbl-dot" data-lbl-go="${i}" aria-label="Ir a la diapositiva ${i + 1}"></button>`).join("")}</div>
        <button type="button" class="lbl-btn solid" data-lbl="next">Siguiente</button>
      </div>
    </section>`;
  }

  function mount(root, opts = {}) {
    const base = window.academiaLabel.mount(root);
    const $ = q => root.querySelector(q), $$ = q => [...root.querySelectorAll(q)];
    const G = window.gsap, calm = () => !G || matchMedia("(prefers-reduced-motion: reduce)").matches;
    const MO = window.academiaMotion, EZ = MO ? MO.ease : { out: "power3.out" };
    const pop = el => { if (el && !calm()) G.fromTo(el, { y: 4, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: .3, ease: EZ.out, clearProps: "transform,opacity,visibility" }); };
    const press = (sel, v) => $$(sel).forEach(b => b.setAttribute("aria-pressed", String(b.dataset[Object.keys(b.dataset)[0]] === String(v))));
    const setP = el => el && el.style.setProperty("--p", ((el.value - el.min) / (el.max - el.min) * 100).toFixed(1) + "%");

    function cans(v) {
      const r = $('[data-rf-range="n"]'); if (!r) return; v = +v; setP(r);
      const g = v * DATA.can;
      $("[data-rf-n]").textContent = v === 1 ? "1 lata" : v + " latas";
      $$("[data-rf-cans] .rf-can").forEach((c, i) => c.classList.toggle("on", i < v));
      $("[data-rf-bar]").style.setProperty("--v", Math.min(1, g / MAXG)); $("[data-rf-g]").textContent = g + " g";
      const o = $("[data-rf-sgout]"); o.dataset.k = g === 0 ? "pos" : g > DATA.who[1] ? "neg" : g > DATA.who[0] ? "neg" : "0";
      o.textContent = g === 0 ? "Sin refrescos azucarados, ese azúcar no está." : g > DATA.who[1] ? `${g} g de azúcar: pasas el máximo de la OMS solo con lo que bebes.` : g > DATA.who[0] ? `${g} g de azúcar: ya pasas lo que la OMS considera mejor para todo el día, y sin haber comido nada.` : `${g} g de azúcar.`;
    }
    function safe(k) { const p = $("[data-rf-sf]"); if (!p) return; p.dataset.on = k; press("[data-rf-sfb]", k); const o = $("[data-rf-sfout]"); o.textContent = SAFE[k].t; pop(o); }
    function kg(v) {
      const r = $('[data-rf-range="kg"]'); if (!r) return; v = +v; setP(r);
      const ida = v * DATA.ida;
      $("[data-rf-kg]").textContent = v + " kg"; $("[data-rf-ida]").textContent = fmtN(ida) + " mg";
      const lo = Math.floor(ida / DATA.perCan[1]), hi = Math.floor(ida / DATA.perCan[0]);
      $("[data-rf-cans2]").textContent = `${lo}–${hi}`;
      $$(".rf-pin").forEach((p, i) => { p.classList.toggle("on", i < lo); p.classList.toggle("maybe", i >= lo && i < hi); });
    }
    function pod(k) { if (!$("[data-rf-pod]")) return; press("[data-rf-podb]", k); const o = $("[data-rf-podout]"); o.dataset.k = ["pos", "0", "neg"][k]; o.textContent = POD[k].t; pop(o); }
    function fin(k) { if (!$("[data-rf-fin]")) return; press("[data-rf-finb]", k); const o = $("[data-rf-finout]"); o.dataset.k = NOW[k].k; o.textContent = NOW[k].t; pop(o); }

    let pourEl = null, pourT = 0, autoT = 0, poured = false;
    const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
    function stopPour() { clearTimeout(pourT); clearTimeout(autoT); if (pourEl) pourEl.remove(); pourEl = null; }
    function pour() {
      if (opts.still || reduced()) return;
      stopPour(); poured = true; pourEl = spill(); pourT = setTimeout(stopPour, POUR_MS);
    }
    function openCan() {
      const box = $("[data-rf-open]"); if (!box) return;
      const on = !box.classList.contains("on"), b = box.querySelector("[data-rf-openb]");
      box.classList.toggle("on", on); b.setAttribute("aria-pressed", String(on)); b.textContent = on ? "Cerrar la lata" : "Abrir la lata";
    }

    /* vuelve a dibujar la visualización de una diapositiva cada vez que se entra en ella */
    const redraw = id => { const s = root.querySelector(".rf-slide-" + id); s.classList.remove("drawn"); void s.offsetWidth; requestAnimationFrame(() => s.classList.add("drawn")); };
    const ENTER = {
      final: () => { if (!poured && !opts.still) autoT = setTimeout(pour, 700); },
      seguro: () => redraw("seguro"),
      latas: () => redraw("latas")
    };
    const mo = new MutationObserver(ms => ms.forEach(m => {
      if (m.oldValue !== null && !m.target.hidden) (ENTER[m.target.dataset.slide] || (() => {}))();
      else if (m.target.hidden && m.target.dataset.slide === "final") stopPour();
    }));
    $$(".lbl-slide").forEach(sl => mo.observe(sl, { attributes: true, attributeFilter: ["hidden"], attributeOldValue: true }));

    const onClick = e => {
      const t = e.target.closest("button"); if (!t || !root.contains(t)) return;
      const d = t.dataset;
      if (d.rfSfb !== undefined) safe(+d.rfSfb);
      else if (d.rfPodb !== undefined) pod(+d.rfPodb);
      else if (d.rfFinb !== undefined) fin(+d.rfFinb);
      else if (d.rfOpenb !== undefined) openCan();
      else if (d.rfPourb !== undefined) pour();
    };
    const FN = { n: cans, kg };
    const onInput = e => { const k = e.target.dataset && e.target.dataset.rfRange; if (FN[k]) FN[k](e.target.value); };
    root.addEventListener("click", onClick);
    root.addEventListener("input", onInput);
    cans(1); safe(0); kg(70); pod(0); fin(0);
    if (calm()) $$(".lbl-slide").forEach(s => s.classList.add("drawn"));
    (base.whenSeen || (f => f()))(() => { const first = $$(".lbl-slide").find(x => !x.hidden); if (first && ENTER[first.dataset.slide]) ENTER[first.dataset.slide](); });

    return { go: base.go, dispose() { stopPour(); mo.disconnect(); root.removeEventListener("click", onClick); root.removeEventListener("input", onInput); base.dispose(); } };
  }

  window.academiaRefresco = { html, mount, DATA };
})();
