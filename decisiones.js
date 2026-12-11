/* Recurso «Toma de decisiones en salud»: 5 diapositivas interactivas (bloque «decide»).
   Se usa dentro de la Academia (textos editables) y en decisiones.html (textos por defecto).
   Reutiliza la navegación de etiquetado.js (window.academiaLabel) y los estilos de etiquetado.css y nutriscore.css.
   window.academiaDecide.html(slides) devuelve el marcado; mount(root) le da vida y devuelve { dispose }.
   Los textos de cada diapositiva vienen de data.js (decideSlides); aquí solo están los datos del estudio y las ilustraciones. */
(() => {
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const R = t => window.academiaRich ? window.academiaRich.html(t) : esc(t); /* texto con formato (data.js) */
  const para = t => window.academiaRich ? window.academiaRich.paras(t, "lbl-text") : esc(t).split(/\n+/).filter(Boolean).map(x => `<p class="lbl-text">${x}</p>`).join("");

  /* ---------- ilustraciones ---------- */
  const shadow = (rx = 20) => `<ellipse cx="32" cy="58.5" rx="${rx}" ry="3" fill="#000" opacity=".13"/>`;
  const STEAK = `${shadow(22)}<path d="M13.5 27c4-10.5 20.5-14.5 32.5-9.3 9.2 4 12.3 14.3 7.2 22.6-5.2 9.2-18.5 13.4-29.6 10.2C12.8 47.4 9.6 36 13.5 27z" fill="#C8434B"/><path d="M13.5 27c4-10.5 20.5-14.5 32.5-9.3 9.2 4 12.3 14.3 7.2 22.6" stroke="#F4DCCD" stroke-width="4.2" fill="none" stroke-linecap="round"/><path d="M21 31c5 2.2 9-1 13.5 1M25 40c4 1.2 7.5-2 11.5 0M38.5 27.5c3 0 5.2 2 8.4 1M30 46c3 .5 6-1 8-.2" stroke="#EFB0AA" stroke-width="1.9" fill="none" stroke-linecap="round"/><path d="M42 39c3-2 5.5-5 6-8.5" stroke="#000" stroke-opacity=".14" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M19 36c.8-4.2 3.6-7.4 7.8-8.6" stroke="#fff" stroke-opacity=".32" stroke-width="2.6" fill="none" stroke-linecap="round"/>`;
  const LENTILS = `${shadow(22)}<path d="M13.5 30.5c2.5-8 10.5-12.5 18.5-12.5s16 4.5 18.5 12.5z" fill="#B8682C"/>${[[20, 27], [26, 23], [32, 21.5], [38, 23], [44, 27], [23, 29.5], [29, 26.5], [35, 26.5], [41, 29.5], [32, 29.8], [17, 30], [47, 30]].map(([x, y], i) => `<ellipse cx="${x}" cy="${y}" rx="2.6" ry="1.7" fill="${i % 3 ? "#D08236" : "#9A5220"}"/>`).join("")}<path d="M9 31h46c0 12.5-10.3 22.5-23 22.5S9 43.5 9 31z" fill="#F4EEE2" stroke="#DDD0B9" stroke-width="1.5"/><path d="M13 39.5h38" stroke="#2E8B3E" stroke-width="2.2" stroke-linecap="round" opacity=".55"/><path d="M14 33.5c1 5 3.5 9 7.5 11.5" stroke="#fff" stroke-width="2.4" fill="none" stroke-linecap="round" opacity=".8"/>`;
  const SAUSAGE = `${shadow(22)}<path d="M10 40c-3-7 2-15 10-18l24-9c6-2 11 3 9 9s-6 8-12 11L24 44c-6 3-12 1-14-4z" fill="#B5503A"/><path d="M14 36c3-6 8-9 13-11M26 30c3-5 8-8 13-9" stroke="#fff" stroke-opacity=".3" stroke-width="2.4" fill="none" stroke-linecap="round"/><path d="M8 41c-2 2-1 5 2 6M52 17c3-1 5 1 4 4" stroke="#8C3626" stroke-width="2.6" fill="none" stroke-linecap="round"/>`;
  const art = (k, cls = "") => `<svg class="dc-art ${cls}" viewBox="0 0 64 64" aria-hidden="true">${{ steak: STEAK, lentils: LENTILS, sausage: SAUSAGE }[k]}</svg>`;

  /* iconos de trazo de la evidencia (diapositiva 1) */
  const EV = [
    ["Cáncer colorrectal", '<path d="M7 5h10a3 3 0 0 1 0 6H8a3 3 0 0 0 0 6h9a2 2 0 0 1 0 4H7"/><path d="M5 5h.01M19 21h.01"/>'],
    ["Enfermedad cardiovascular", '<path d="M12 20C5 15 3.5 10.5 6 7.5a4.3 4.3 0 0 1 6 .9 4.3 4.3 0 0 1 6-.9c2.5 3 1 7.5-6 12.5z"/><path d="M6 12.5h3l1.3-2.5 2 5 1.4-2.5H18"/>'],
    ["Otras enfermedades crónicas", '<circle cx="6" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="18" cy="12" r="1.6"/>']
  ];
  const ei = d => `<svg viewBox="0 0 24 24" class="dc-ei" aria-hidden="true">${d}</svg>`;
  const heart = '<svg viewBox="0 0 24 24" class="dc-heart" aria-hidden="true"><path d="M12 20.5C5 15.5 3 11 5.6 7.8a4.5 4.5 0 0 1 6.4.9 4.5 4.5 0 0 1 6.4-.9c2.6 3.2.6 7.7-6.4 12.7z"/></svg>';

  /* datos del estudio OMNIVEG (López-Moreno et al., 2024). d = cambio al pasar a la versión vegana; dec = decimales */
  const METRICS = [
    { k: "ldl", n: "Colesterol LDL", u: "mg/dl", d: -12.8, dec: 1, good: 1 },
    { k: "tc", n: "Colesterol total", u: "mg/dl", d: -22.6, dec: 1, good: 1 },
    { k: "sbp", n: "Tensión sistólica", u: "mmHg", d: -7.3, dec: 1, good: 1 },
    { k: "dbp", n: "Tensión diastólica", u: "mmHg", d: -4.9, dec: 1, good: 1 },
    { k: "fib", n: "Fibra", u: "g al día", d: 10.4, dec: 1, good: 1 },
    { k: "nlr", n: "Inflamación (cociente neutrófilos/linfocitos)", u: "", d: -0.9, dec: 1, good: 1 }
  ];
  const fnum = (v, dec) => (v < 0 ? "−" : "+") + Math.abs(v).toFixed(dec).replace(".", ",");
  const PA = { trad: 62.9, veg: 0 }; /* % de la proteína que era animal */

  /* diapositiva final: raciones a la semana, lo recomendado frente a la media española (Cerrillo et al., 2023).
     f = cuánto se rellena cada icono (0 a 1); n = rótulo; x = multiplicador frente a lo recomendado */
  const ROWS = [
    /* «rec» = recomendación (0–3 de carne, al menos 4 de legumbres); «esp» = consumo por persona: kilos al año ÷ 52 semanas,
       en raciones (125 g de carne; 70 g de legumbres).
       Carne: 110 kg ÷ 52 ≈ 2.115 g ≈ 16,9 raciones. Legumbres: 3,36 kg ÷ 52 ≈ 65 g ≈ 0,9 raciones (MAPA, hogares, 2024). */
    { k: "meat", art: "steak", t: "Carne", icons: 17, rec: { f: [1, 1, 1], n: "≤ 375 g" }, esp: { f: [...Array(16).fill(1), .9], n: "2.115 g", x: "×5,6 del máximo" } },
    { k: "leg", art: "lentils", t: "Legumbres", icons: 4, rec: { f: [1, 1, 1, 1], n: "≥ 280 g" }, esp: { f: [.9, 0, 0, 0], n: "65 g", x: "×0,2 del mínimo" } }
  ];

  function html(slides) {
    const s = Object.fromEntries(slides.map(x => [x.id, x]));
    const n = id => slides.findIndex(x => x.id === id) + 1;
    const fmt = x => (window.academiaLabel ? window.academiaLabel.fmt(x) : "");
    const S = (id, inner) => `<div class="lbl-slide ns-slide dc-slide dc-slide-${id}" data-slide="${id}" role="group" aria-roledescription="diapositiva" aria-label="${n(id)} de ${slides.length}"${fmt(s[id])}>${inner}</div>`;
    const eyebrow = id => `<p class="ns-eyebrow"><span>${String(n(id)).padStart(2, "0")}</span>${esc(String(s[id].name || "").split(" · ").pop())}</p>`;
    const copy = (id, extra = "") => `<div class="lbl-copy">${eyebrow(id)}<h2 class="lbl-h">${R(s[id].title)}</h2>${para(s[id].text)}${extra}</div>`;
    /* relación carne:legumbres de la diapositiva 2 (editable; entero de 1 a 40) */
    const ratio = Math.max(1, Math.min(40, Math.round(parseFloat(String((s.espana || {}).ratio || "33").replace(",", "."))) || 33));
    const week = ["L", "M", "X", "J", "V", "S", "D"].map(d => `<b class="dc-wd">${d}</b>`).join("");
    const note = id => (s[id].note ? `<p class="ns-fine dc-note">${R(s[id].note)}</p>` : "");

    return `<section class="lbl ns dc" aria-roledescription="presentación" aria-label="Toma de decisiones en salud" tabindex="-1">
      <div class="lbl-stage">
        ${S("relevancia", `${copy("relevancia")}
          <figure class="lbl-fig"><div class="ns-panel dc-panel" style="--tint:#C8434B" data-dc-flip>
            <div class="dc-card" data-dc-card>
              <div class="dc-face dc-front">
                <div class="dc-post-top"><span class="dc-ava" aria-hidden="true"></span><span class="dc-who"><b>@usuario_fit</b><i>Ejemplo ilustrativo</i></span></div>
                <p class="dc-quote">«La carne es la mejor fuente de proteína. Punto.»</p>
                <div class="dc-post-art">${art("steak", "dc-big")}${art("sausage", "dc-big dc-sec")}</div>
                <div class="dc-post-foot">${heart}<b data-dc-likes>12.480</b><span>Me gusta</span></div>
              </div>
              <div class="dc-face dc-back" inert>
                <p class="ns-cap dc-back-t">Lo que dice la evidencia</p>
                <ul class="dc-ev">${EV.map(([t, d], i) => `<li style="--i:${i}">${ei(d)}<span>${t}</span><b class="dc-up"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 19V6M6 11l6-6 6 6"/></svg>Más riesgo</b></li>`).join("")}</ul>
                <p class="ns-fine">Asociación observada con el consumo de carne roja y, sobre todo, de carne procesada.</p>
              </div>
            </div>
            <button type="button" class="ns-pill dc-toggle" data-dc-toggle aria-pressed="false">Contrastar con la evidencia</button>
          </div></figure>`)}
        ${S("espana", `${copy("espana")}
          <figure class="lbl-fig"><div class="ns-panel dc-panel dc-ratio" style="--tint:#D08236" data-dc-ratio>
            <p class="ns-cap">Consumo anual en España</p>
            <div class="dc-lane dc-lane-meat"><span class="dc-lane-l">Carne</span><div class="dc-tokens" data-dc-meat>${Array.from({ length: ratio }, (_, i) => `<span class="dc-tok" style="--i:${i}">${art("steak")}</span>`).join("")}</div></div>
            <div class="dc-lane dc-lane-leg"><span class="dc-lane-l">Legumbres</span><div class="dc-tokens" data-dc-leg><span class="dc-tok" style="--i:6">${art("lentils")}</span></div></div>
            <button type="button" class="dc-badge" data-dc-replay aria-label="Repetir la animación: relación de ${ratio} a 1" data-ratio="${ratio}"><b data-dc-n>${ratio}</b><i>:</i><b>1</b></button>
            ${note("espana")}
          </div></figure>`)}
        ${s.mes ? S("mes", `${copy("mes")}
          <figure class="lbl-fig"><div class="ns-panel dc-panel dc-month" style="--tint:#D08236">
            <div class="dc-cal dc-cal-meat" role="img" aria-label="Calendario de un mes: unos 280 gramos de carne cada día">
              <p class="dc-cal-h"><span>Carne</span><b>≈ 280 g <small>cada día</small></b></p>
              <div class="dc-days" aria-hidden="true">${week}${Array.from({ length: 30 }, (_, i) => `<span class="dc-day${i ? "" : " on"}"><i>${i + 1}</i>${art("steak")}</span>`).join("")}</div>
            </div>
            <div class="dc-cal dc-cal-leg" role="img" aria-label="Calendario de un mes: unos 280 gramos de legumbres en total">
              <p class="dc-cal-h"><span>Legumbres</span><b>≈ 280 g <small>en todo el mes</small></b></p>
              <div class="dc-days" aria-hidden="true">${week}${Array.from({ length: 30 }, (_, i) => `<span class="dc-day${i ? "" : " on"}"><i>${i + 1}</i>${i ? "" : art("lentils")}</span>`).join("")}</div>
            </div>
            <p class="dc-eq">1&nbsp;día de carne ≈ 1&nbsp;mes de&nbsp;legumbres</p>
            ${note("mes")}
            <div class="dc-next"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h13M13 6l6 6-6 6"/></svg><span><span>A continuación: qué pasa si cambiamos la fuente de la proteína</span><em>The OMNIVEG study: health outcomes of shifting from a traditional to a vegan Mediterranean diet in healthy men</em></span></span></div>
          </div></figure>`) : ""}
        ${S("estudio", `${copy("estudio")}
          <figure class="lbl-fig"><div class="ns-panel dc-panel dc-study" style="--tint:#2F8F5B" data-dc-study data-on="trad">
            <p class="dc-cite"><b><span>Estudio OMNIVEG</span></b><span> · 14 hombres sanos · 4 semanas</span></p>
            <div class="ns-seg dc-seg" role="group" aria-label="Fuente de la proteína"><i class="ns-seg-ind" aria-hidden="true"></i>
              <button type="button" data-dc-mode="trad" aria-pressed="true">Mediterránea tradicional</button><button type="button" data-dc-mode="veg" aria-pressed="false">Mediterránea vegana</button></div>
            <div class="dc-prot" role="img" aria-label="Proteína animal frente a vegetal">
              <div class="dc-prot-bar"><i class="dc-prot-veg"></i><i class="dc-prot-an" data-dc-an></i></div>
              <p class="dc-prot-leg"><span><i class="dot an"></i><span>Animal</span> <b data-dc-pa>63 %</b></span><span><i class="dot veg"></i><span>Vegetal</span> <b data-dc-pv>37 %</b></span></p>
            </div>
            <ul class="dc-metrics">${METRICS.map((m, i) => `<li class="dc-m" data-dc-m="${m.k}" style="--i:${i}"><span class="dc-m-n">${m.n}</span><b class="dc-m-v"><span data-dc-val>—</span><small>${m.u}</small></b></li>`).join("")}</ul>
            <p class="dc-same" data-dc-same><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 12.5l4 4L18 8"/></svg><span>Misma cantidad de proteína y grasa · sin cambios en el rendimiento físico</span></p>
            ${note("estudio")}
            <p class="ns-fine dc-ref"><span>López-Moreno M, et al.</span> <a href="https://doi.org/10.1016/j.numecd.2024.08.008" target="_blank" rel="noopener"><span>Nutr Metab Cardiovasc Dis. 2024;34(12):2680-2689</span></a></p>
          </div></figure>`)}
        ${s.conclusion ? S("conclusion", `${copy("conclusion")}
          <figure class="lbl-fig"><div class="ns-panel dc-panel dc-end" style="--tint:#2F8F5B" data-dc-end data-on="rec">
            <div class="dc-base"><div class="dc-donut" role="img" aria-label="60 % de proteína animal"><svg viewBox="0 0 36 36" aria-hidden="true"><circle cx="18" cy="18" r="15.9" class="dc-donut-bg"/><circle cx="18" cy="18" r="15.9" class="dc-donut-fg" pathLength="100"/></svg><b>60 %</b></div>
              <p><b>Punto de partida del estudio: dieta mediterránea tradicional</b><span>Proteína animal ≈ 60 % del total, con muy poca carne roja y procesada</span></p></div>
            <div class="ns-seg dc-seg dc-seg-end" role="group" aria-label="Qué comparar"><i class="ns-seg-ind" aria-hidden="true"></i>
              <button type="button" data-dc-end-mode="rec" aria-pressed="true">Lo recomendado</button><button type="button" data-dc-end-mode="esp" aria-pressed="false">Media española</button></div>
            <p class="ns-cap dc-week">Consumo por persona y semana, en gramos</p>
            ${ROWS.map(r => `<div class="dc-row dc-row-${r.k}" data-dc-row="${r.k}">
              <div class="dc-row-top"><span class="dc-row-l">${r.t}</span><b class="dc-row-n" data-dc-rn>${r.rec.n}</b><span class="dc-x" data-dc-x hidden>${r.esp.x}</span></div>
              <div class="dc-icons">${Array.from({ length: r.icons }, (_, i) => `<span class="dc-ic" style="--i:${i};--f:0"><span class="dc-ic-g">${art(r.art)}</span><span class="dc-ic-c">${art(r.art)}</span></span>`).join("")}</div>
            </div>`).join("")}
            ${note("conclusion")}
            <p class="dc-verdict"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 12.5l4 4L18 8"/></svg><span>Sí, esta toma de decisiones influye en tu salud</span></p>
            <p class="ns-fine dc-ref"><span>Cerrillo I, et al.</span> <a href="https://doi.org/10.3390/ijerph20021642" target="_blank" rel="noopener"><span>Int J Environ Res Public Health. 2023;20(2):1642</span></a> · <span>Guasch-Ferré M, Willett WC.</span> <a href="https://doi.org/10.1111/joim.13333" target="_blank" rel="noopener"><span>J Intern Med. 2021;290:549-566</span></a></p>
          </div></figure>`) : ""}
      </div>
      <div class="lbl-bar">
        <button type="button" class="lbl-btn ghost" data-lbl="prev">Anterior</button>
        <div class="lbl-dots">${slides.map((x, i) => `<button type="button" class="lbl-dot" data-lbl-go="${i}" aria-label="Ir a la diapositiva ${i + 1}"></button>`).join("")}</div>
        <button type="button" class="lbl-btn solid" data-lbl="next">Siguiente</button>
      </div>
    </section>`;
  }

  function mount(root) {
    const base = window.academiaLabel.mount(root);
    const $ = q => root.querySelector(q), $$ = q => [...root.querySelectorAll(q)];
    const G = window.gsap, calm = () => !G || matchMedia("(prefers-reduced-motion: reduce)").matches;
    /* curvas comunes (movimiento.js): «settle» asienta con un rebote mínimo, sin muelles exagerados */
    const MO = window.academiaMotion, EZ = MO ? MO.ease : { out: "power3.out", inOut: "power3.inOut", settle: "back.out(1.3)" };
    const timers = new Set();
    const later = (fn, ms) => { const t = setTimeout(() => { timers.delete(t); fn(); }, ms); timers.add(t); return t; };
    const clearTimers = () => { timers.forEach(clearTimeout); timers.clear(); };

    /* ---------- 1 · el mito en redes y la evidencia al darle la vuelta ---------- */
    const flipBox = $("[data-dc-flip]"), toggle = $("[data-dc-toggle]"), front = $(".dc-front"), back = $(".dc-back");
    function setFlip(on) {
      flipBox.classList.toggle("flipped", on);
      toggle.setAttribute("aria-pressed", on);
      toggle.textContent = on ? "Volver a la publicación" : "Contrastar con la evidencia";
      front.inert = on; back.inert = !on;
      if (on && !calm()) G.from($$(".dc-ev li"), { x: -14, autoAlpha: 0, duration: .5, stagger: .12, delay: .35, ease: EZ.out, clearProps: "transform,opacity,visibility" });
    }
    function enterMyth() {
      setFlip(false);
      if (calm()) return;
      G.from($$(".dc-big"), { y: -14, rotate: -4, autoAlpha: 0, duration: .6, stagger: .12, ease: EZ.out, delay: .2, clearProps: "transform,opacity,visibility" });
    }

    /* ---------- 2 · relación carne : legumbres ---------- */
    const nEl = $("[data-dc-n]");
    function enterRatio() {
      const N = +$("[data-dc-replay]").dataset.ratio || 33, toks = $$(".dc-tok"), c = { v: calm() ? N : 1 };
      nEl.textContent = Math.round(c.v);
      if (calm()) return;
      G.from(toks, { y: -18, autoAlpha: 0, scale: .85, duration: .5, stagger: { amount: .9 }, delay: .2, ease: EZ.settle, clearProps: "transform,opacity,visibility" });
      G.to(c, { v: N, duration: 1, delay: .25, ease: EZ.out, onUpdate: () => { nEl.textContent = Math.round(c.v); } });
      G.from($(".dc-badge"), { scale: .9, autoAlpha: 0, duration: .55, delay: .15, ease: EZ.out, clearProps: "transform,opacity,visibility" });
    }

    /* ---------- 3 · un mes: los días de carne van cayendo; las legumbres, una sola vez ---------- */
    function enterMonth() {
      if (calm()) return;
      G.from($$(".dc-cal-meat .dc-art"), { scale: .4, autoAlpha: 0, duration: .35, stagger: { amount: 1.2 }, delay: .2, ease: EZ.out, clearProps: "transform,opacity,visibility" });
      G.from($$(".dc-cal-leg .dc-art"), { scale: .4, autoAlpha: 0, duration: .5, delay: 1.6, ease: EZ.settle, clearProps: "transform,opacity,visibility" });
      G.from($$(".dc-eq"), { y: 8, autoAlpha: 0, duration: .5, delay: 2, ease: EZ.out, clearProps: "transform,opacity,visibility" });
    }

    /* ---------- 4 · el estudio: se cambia la fuente de la proteína y se ven los efectos ---------- */
    const study = $("[data-dc-study]"), an = $("[data-dc-an]"), cnt = {};
    const paTxt = v => Math.round(v) + " %";
    function paint(v) {
      an.style.transform = `scaleX(${(v / 100).toFixed(4)})`;
      $("[data-dc-pa]").textContent = paTxt(v); $("[data-dc-pv]").textContent = paTxt(100 - v);
    }
    const pa = { v: PA.trad };
    function setMode(m, instant) {
      const veg = m === "veg";
      study.dataset.on = m;
      $$("[data-dc-mode]").forEach(b => b.setAttribute("aria-pressed", b.dataset.dcMode === m));
      const from = pa.v, to = veg ? PA.veg : PA.trad;
      if (instant || calm()) { pa.v = to; paint(to); } else G.to(pa, { v: to, duration: .9, ease: EZ.inOut, onUpdate: () => paint(pa.v) });
      METRICS.forEach((mt, i) => {
        const el = $(`[data-dc-m="${mt.k}"]`), out = el.querySelector("[data-dc-val]");
        el.classList.toggle("on", veg);
        if (cnt[mt.k]) cnt[mt.k].kill();
        if (!veg) { out.textContent = "—"; return; }
        if (calm() || instant) { out.textContent = fnum(mt.d, mt.dec); return; }
        const o = { v: 0 };
        cnt[mt.k] = G.to(o, { v: mt.d, duration: 1.1, delay: .25 + i * .09, ease: EZ.out, onUpdate: () => { out.textContent = fnum(o.v, mt.dec); } });
      });
      if (!calm() && !instant && veg) G.fromTo($$(".dc-m"), { y: 8, autoAlpha: .4 }, { y: 0, autoAlpha: 1, duration: .5, stagger: .07, ease: EZ.out, clearProps: "transform,opacity,visibility" });
    }
    const seg = $(".dc-seg");
    const enterStudy = () => { Object.values(cnt).forEach(t => t.kill()); setMode("trad", true); };

    /* ---------- 5 · en definitiva: lo recomendado frente a la media española ---------- */
    const end = $("[data-dc-end]");
    function setEnd(m) {
      if (!end) return;
      end.dataset.on = m;
      $$("[data-dc-end-mode]").forEach(b => b.setAttribute("aria-pressed", b.dataset.dcEndMode === m));
      ROWS.forEach(r => {
        const row = $(`[data-dc-row="${r.k}"]`), v = r[m];
        row.querySelector("[data-dc-rn]").textContent = v.n;
        const x = row.querySelector("[data-dc-x]"); x.hidden = !v.x;
        row.querySelectorAll(".dc-ic").forEach((ic, i) => ic.style.setProperty("--f", v.f[i] || 0));
        if (!calm()) {
          G.fromTo(row.querySelector("[data-dc-rn]"), { scale: .85, autoAlpha: 0 }, { scale: 1, autoAlpha: 1, duration: .45, ease: EZ.out, clearProps: "transform,opacity,visibility" });
          if (v.x) G.fromTo(x, { scale: .8, autoAlpha: 0 }, { scale: 1, autoAlpha: 1, duration: .45, delay: .5, ease: EZ.settle, clearProps: "transform,opacity,visibility" });
        }
      });
    }
    function enterEnd() {
      if (!end) return;
      end.classList.remove("drawn"); setEnd("rec");
      if (calm()) { end.classList.add("drawn"); return; }
      later(() => end.classList.add("drawn"), 120);
      G.from($(".dc-verdict"), { y: 10, autoAlpha: 0, duration: .55, delay: 2.2, ease: EZ.out, clearProps: "transform,opacity,visibility" });
      later(() => setEnd("esp"), 1500); /* se muestra la comparación una vez; luego se alterna con el interruptor */
    }

    /* ---------- eventos ---------- */
    const enters = { relevancia: enterMyth, espana: enterRatio, mes: enterMonth, estudio: enterStudy, conclusion: enterEnd };
    const mo = new MutationObserver(ms => ms.forEach(m => { if (m.oldValue !== null && !m.target.hidden) { clearTimers(); (enters[m.target.dataset.slide] || (() => {}))(); } }));
    $$(".lbl-slide").forEach(sl => mo.observe(sl, { attributes: true, attributeFilter: ["hidden"], attributeOldValue: true }));

    const onClick = e => {
      const t = e.target.closest("button"); if (!t || !root.contains(t)) return;
      const d = t.dataset;
      if ("dcToggle" in d) setFlip(!flipBox.classList.contains("flipped"));
      else if ("dcReplay" in d) { clearTimers(); enterRatio(); }
      else if (d.dcMode) setMode(d.dcMode);
      else if (d.dcEndMode) { clearTimers(); setEnd(d.dcEndMode); }
    };
    root.addEventListener("click", onClick);
    paint(PA.trad);
    /* la primera visualización se anima cuando la presentación aparece en pantalla */
    (base.whenSeen || (f => f()))(() => { const first = $$(".lbl-slide").find(x => !x.hidden); if (first && enters[first.dataset.slide]) enters[first.dataset.slide](); });

    return {
      go: base.go,
      dispose() {
        clearTimers(); mo.disconnect(); root.removeEventListener("click", onClick);
        Object.values(cnt).forEach(t => t.kill()); if (G) G.killTweensOf(pa);
        base.dispose();
      }
    };
  }

  window.academiaDecide = { html, mount, art };
})();
