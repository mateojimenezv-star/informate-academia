/* Guía interactiva del etiquetado nutricional.
   Se usa dentro de la Academia (bloque «label», textos editables) y en etiquetado.html (textos por defecto).
   window.academiaLabel.html(slides) devuelve el marcado; mount(root) le da vida y devuelve { dispose }.
   También exporta guy (el monigote) y fmt(slide): tamaño y color de letra elegidos en el editor (los usa también nutriscore.js). */
(() => {
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const R = t => window.academiaRich ? window.academiaRich.html(t) : esc(t); /* texto con formato (data.js) */
  const para = t => window.academiaRich ? window.academiaRich.paras(t, "lbl-text") : esc(t).split(/\n+/).filter(Boolean).map(x => `<p class="lbl-text">${x}</p>`).join("");
  const IMG = "assets/etiquetado/";

  /* Formato de letra de una diapositiva (tsize/tcolor = título, size/color = texto; tamaños en %). Solo se aceptan números y colores #rrggbb. */
  const hex = v => /^#[0-9a-f]{6}$/i.test(String(v || "")) ? v : null;
  const pct = v => { const n = parseFloat(v); return isFinite(n) && n >= 50 && n <= 250 ? n / 100 : null; };
  function fmt(s) {
    const o = [], tk = pct(s.tsize), xk = pct(s.size);
    if (tk) o.push(`--ft-k:${tk}`); if (hex(s.tcolor)) o.push(`--ft-color:${s.tcolor}`);
    if (xk) o.push(`--fx-k:${xk}`); if (hex(s.color)) o.push(`--fx-color:${s.color}`);
    const box = window.academiaCuadro ? window.academiaCuadro.parts(s) : { st: [], at: "" };   /* cuadro de texto a medida (cuadro.js) */
    o.push(...box.st);
    return (o.length ? ` style="${o.join(";")}"` : "") + (box.at ? " " + box.at : "");
  }

  /* zonas de la tabla (en % de la imagen tabla.png) que se iluminan con cada botón; g = gramos que representa */
  const COLS = [
    { id: "100", label: "Por 100 g", g: 100, x: 54.5, y: 9, w: 18.5, h: 58.5 },
    { id: "racion", label: "Por ración", g: 30, x: 73.5, y: 9, w: 22.5, h: 58.5 },
    { id: "ir", label: "% IR", x: 73.5, y: 67.8, w: 22.5, h: 28 }
  ];

  /* ingredientes de esta caja, de mayor a menor cantidad (porcentajes que figuran en la etiqueta) */
  const ING = [
    { n: "Harina de trigo integral", p: 35.1, c: "#C98B3C", t: "#2A1A10" },
    { n: "Chocolate en polvo", p: 22.5, c: "#5A3322", t: "#fff", note: "Lleva azúcar y cacao en polvo (7,2 %)" },
    { n: "Harina de trigo", p: 17, c: "#E2B867", t: "#3A2418" },
    { n: "Sémola de maíz", p: 15.3, c: "#F2D05C", t: "#3A2418" },
    { n: "El resto", p: 10.1, c: "#B9B2A4", t: "#2A2A2A", note: "Jarabe de glucosa, azúcar, extracto de malta, aceite de girasol, sal, aromas, vitaminas…" }
  ];

  /* valores por 100 g de la tabla de esta caja (para la calculadora de raciones) */
  const NUT = [["Energía", 328, "kcal", 0], ["Proteínas", 9.2, "g", 1], ["Azúcares totales", 1.5, "g", 1], ["Sodio", 376, "mg", 0]];
  const fmtN = (v, d) => (d ? v.toFixed(d) : String(Math.round(v))).replace(".", ",");

  /* el monigote: se rasca la cabeza con una caja de cereales en la mano */
  const guy = `<svg class="lbl-guy" viewBox="0 0 240 300" aria-hidden="true">
    <g class="lbl-q"><text x="176" y="58">?</text><text x="204" y="92">?</text></g>
    <ellipse cx="112" cy="288" rx="70" ry="8" class="g-shadow"/>
    <path d="M70 290 L76 214 H148 L154 290 Z" class="g-legs"/>
    <path d="M58 226 C58 168 76 140 112 140 C148 140 166 168 166 226 Z" class="g-body"/>
    <path d="M150 168 C172 150 182 120 168 94" class="g-arm" />
    <circle cx="166" cy="90" r="12" class="g-skin"/>
    <path d="M70 172 C50 190 46 214 58 232" class="g-arm"/>
    <g class="g-box"><rect x="36" y="214" width="40" height="54" rx="4"/><rect x="40" y="220" width="32" height="10" rx="2" class="g-box-band"/><circle cx="56" cy="250" r="9" class="g-box-bowl"/></g>
    <circle cx="112" cy="96" r="48" class="g-skin"/>
    <path d="M66 86 C66 54 92 40 116 42 C142 44 160 62 158 84 C146 70 128 64 112 66 C96 68 80 74 66 86 Z" class="g-hair"/>
    <g class="g-eyes"><ellipse cx="96" cy="100" rx="5" ry="6.5"/><ellipse cx="130" cy="100" rx="5" ry="6.5"/></g>
    <path d="M86 84 Q96 78 104 84" class="g-brow"/><path d="M122 80 Q132 76 140 82" class="g-brow"/>
    <path d="M104 124 Q114 118 124 124" class="g-mouth"/>
    <circle cx="84" cy="116" r="6" class="g-cheek"/><circle cx="142" cy="116" r="6" class="g-cheek"/>
  </svg>`;

  /* parte de atrás de la caja (ilustración): dos zonas que llevan a las diapositivas siguientes */
  const back = `<div class="lbl-face lbl-back" inert>
    <div class="lbl-back-top"><span class="lbl-back-logo">Cereales</span><span class="lbl-back-bar"></span></div>
    <button type="button" class="lbl-area" data-lbl-go="1"><b>Ingredientes</b><i></i><i></i><i class="s"></i></button>
    <button type="button" class="lbl-area" data-lbl-go="2"><b>Información nutricional</b><span class="lbl-skel"><i></i><i></i><i></i><i></i></span></button>
    <span class="lbl-back-flap"></span></div>`;

  const bowl = `<svg class="lbl-bowl" viewBox="0 0 100 72" aria-hidden="true">
    <ellipse cx="50" cy="68" rx="34" ry="3.5" class="g-shadow"/>
    <path class="lbl-pile" d="M14 40 C14 40 86 40 86 40 Z"/>
    <g class="lbl-bits"></g>
    <path d="M8 38 H92 C92 58 74 67 50 67 C26 67 8 58 8 38 Z" class="lbl-bowl-body"/>
    <path d="M14 44 C20 56 32 62 46 63" class="lbl-bowl-shine"/>
  </svg>`;

  function html(slides) {
    const s = Object.fromEntries(slides.map(x => [x.id, x]));
    const n = id => slides.findIndex(x => x.id === id) + 1;
    const S = (id, inner, cls = "") => `<div class="lbl-slide lbl-slide-${id} ${cls}" data-slide="${id}" role="group" aria-roledescription="diapositiva" aria-label="${n(id)} de ${slides.length}"${fmt(s[id])}>${inner}</div>`;
    const eyebrow = id => `<p class="lbl-eyebrow"><span>${String(n(id)).padStart(2, "0")}</span>${esc(String(s[id].name || "").split(" · ").pop())}</p>`;
    return `<section class="lbl" aria-roledescription="presentación" aria-label="Cómo leer la etiqueta nutricional" tabindex="-1">
      <div class="lbl-stage">
        ${S("portada", `<div class="lbl-copy"><h2 class="lbl-h lbl-h-xl">${R(s.portada.title)}</h2>${para(s.portada.text)}
            <div class="lbl-chips"><button type="button" class="lbl-chip lbl-flipbtn" data-lbl-flip aria-pressed="false">Dale la vuelta a la caja</button></div></div>
          <figure class="lbl-fig"><div class="lbl-sc" data-lbl-tilt>
            <span class="lbl-floor" aria-hidden="true"></span>
            <span class="lbl-qm lbl-qm1" aria-hidden="true">?</span><span class="lbl-qm lbl-qm2" aria-hidden="true">?</span><span class="lbl-qm lbl-qm3" aria-hidden="true">?</span>
            <div class="lbl-tilt"><div class="lbl-card3d">
              <div class="lbl-face lbl-front"><img src="${IMG}portada.png" alt="Caja de cereales Chocapic" width="447" height="447" draggable="false"></div>${back}
            </div></div></div></figure>`)}
        ${S("ingredientes", `<div class="lbl-copy">${eyebrow("ingredientes")}<h2 class="lbl-h">${R(s.ingredientes.title)}</h2>${para(s.ingredientes.text)}</div>
          <figure class="lbl-fig lbl-fig-ing"><div class="lbl-shot lbl-shot-ing"><img src="${IMG}ingredientes.png" alt="Lista de ingredientes de la caja de cereales" width="468" height="427" draggable="false"><i class="lbl-spot lbl-spot-ing" aria-hidden="true"></i></div>
            <div class="lbl-ings" data-lbl-ings>
              <div class="lbl-bar-ing" role="group" aria-label="Ingredientes de mayor a menor cantidad">${ING.map((g, i) => `<button type="button" class="lbl-seg" data-lbl-ing="${i}" aria-pressed="false" style="flex-grow:${g.p};--c:${g.c};--t:${g.t};--i:${i}" aria-label="${i + 1}.º: ${g.n}, ${String(g.p).replace(".", ",")} %"><span class="lbl-seg-n">${i + 1}</span><span class="lbl-seg-p">${String(g.p).replace(".", ",")}%</span></button>`).join("")}</div>
              <p class="lbl-ing-detail" role="status" aria-live="polite" data-lbl-ingd><span class="lbl-ing-hint">De mayor a menor: toca cada tramo</span></p>
            </div></figure>`)}
        ${S("valores", `<div class="lbl-copy">${eyebrow("valores")}<h2 class="lbl-h">${R(s.valores.title)}</h2>${para(s.valores.text)}
            <div class="lbl-chips" role="group" aria-label="Señalar en la tabla">${COLS.map(c => `<button type="button" class="lbl-chip" data-col="${c.id}" aria-pressed="false">${c.label}</button>`).join("")}</div>
            <div class="lbl-calc" data-lbl-calc>
              <div class="lbl-calc-top"><span>¿Cuánto te sirves?</span><output data-lbl-g>30 g</output></div>
              <div class="lbl-calc-mid">${bowl}<div class="lbl-tiles">${NUT.map(([name, v, u, d], i) => `<div class="lbl-tile" data-v="${v}" data-d="${d}"><b>0</b><span>${u}</span><i>${name}</i></div>`).join("")}</div></div>
              <input class="lbl-range" type="range" min="10" max="100" step="5" value="30" aria-label="Cantidad de cereales en gramos" data-lbl-range>
            </div></div>
          <figure class="lbl-fig"><div class="lbl-shot lbl-shot-tabla"><img src="${IMG}tabla.png" alt="Tabla de información nutricional de la caja de cereales" width="320" height="625" draggable="false">
            ${COLS.map(c => `<i class="lbl-spot" data-spot="${c.id}" style="left:${c.x}%;top:${c.y}%;width:${c.w}%;height:${c.h}%" aria-hidden="true"></i>`).join("")}</div></figure>`)}
        ${S("pregunta", `<div class="lbl-scene">${guy}<div class="lbl-bubble"><h2 class="lbl-h">${R(s.pregunta.title)}</h2></div></div>
          <div class="lbl-copy lbl-answer">${eyebrow("pregunta")}${para(s.pregunta.text)}
            <div class="lbl-bridge" data-lbl-bridge>
              <button type="button" class="lbl-node ok" data-lbl-node="0" aria-pressed="false"><span class="lbl-node-ico" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></span>Educación nutricional</button>
              <svg class="lbl-link" viewBox="0 0 60 20" aria-hidden="true"><path d="M2 10H50" pathLength="1"/><path d="M44 4l8 6-8 6" pathLength="1"/></svg>
              <button type="button" class="lbl-node maybe" data-lbl-node="1" aria-pressed="false"><span class="lbl-node-ico" aria-hidden="true">?</span>Mejores decisiones de salud</button>
              <p class="lbl-bridge-cap" role="status" aria-live="polite" data-lbl-cap>Toca cada paso</p>
            </div></div>`, "lbl-slide-end")}
      </div>
      <div class="lbl-bar">
        <button type="button" class="lbl-btn ghost" data-lbl="prev">Anterior</button>
        <div class="lbl-dots">${slides.map((x, i) => `<button type="button" class="lbl-dot" data-lbl-go="${i}" aria-label="Ir a la diapositiva ${i + 1}"></button>`).join("")}</div>
        <button type="button" class="lbl-btn solid" data-lbl="next">Siguiente</button>
      </div>
    </section>`;
  }

  function mount(root) {
    const $ = s => root.querySelector(s), $$ = s => [...root.querySelectorAll(s)];
    const slides = $$(".lbl-slide"), dots = $$(".lbl-dot"), prev = $('[data-lbl="prev"]'), next = $('[data-lbl="next"]');
    const G = window.gsap, calm = () => !G || matchMedia("(prefers-reduced-motion: reduce)").matches;
    /* curvas comunes de la plataforma (movimiento.js) */
    const MO = window.academiaMotion, EZ = MO ? MO.ease : { out: "power3.out" }, EC = MO ? MO.css.out : "ease-out";
    const stage = $(".lbl-stage");
    let cur = 0, busy = false, intro = null;

    function paint() {
      slides.forEach((s, i) => s.hidden = i !== cur);
      dots.forEach((d, i) => { if (i === cur) d.setAttribute("aria-current", "step"); else d.removeAttribute("aria-current"); d.classList.toggle("done", i < cur); });
      prev.disabled = cur === 0; next.disabled = cur === slides.length - 1;
      /* hojas que asoman bajo la cartulina (etiquetado.css): dos, una o ninguna en la última diapositiva */
      root.dataset.left = Math.max(0, Math.min(2, slides.length - 1 - cur));
    }
    /* entrada de una diapositiva: rótulo, título y texto llegan en cascada desde el lado hacia el que se avanza;
       después, la figura sube un poco desde la cartulina (profundidad) y su visualización empieza a moverse */
    function enter(s, d = 1, paused = false) {
      if (calm()) return null;
      const C = { clearProps: "transform,opacity,visibility" };
      const tl = G.timeline({ defaults: { ease: EZ.out }, paused });
      tl.from(s.querySelectorAll(".lbl-copy > *, .lbl-bubble"), { x: 14 * d, autoAlpha: 0, duration: .55, stagger: .06, ...C }, 0)
        .from(s.querySelectorAll(".lbl-fig, .lbl-guy"), { x: 20 * d, y: 10, scale: .985, transformOrigin: "50% 70%", autoAlpha: 0, duration: .7, ...C }, .08);
      const ing = s.querySelector(".lbl-spot-ing");
      if (ing) tl.fromTo(ing, { scale: 1.05, autoAlpha: 0 }, { scale: 1, autoAlpha: 1, duration: .5, clearProps: "transform" }, .55);
      return tl;
    }
    /* al cambiar de diapositiva, la altura del recuadro cambia suave (sin saltos de la barra)
       y, si su parte de arriba había quedado fuera de la pantalla (móvil), vuelve a verse el título */
    function keepInView() {
      const r = root.getBoundingClientRect(); let top = 0;
      document.querySelectorAll("#side, #topbar").forEach(el => {
        const cs = getComputedStyle(el), b = el.getBoundingClientRect();
        if ((cs.position === "sticky" || cs.position === "fixed") && b.top <= top + 1 && b.bottom > top && b.height < innerHeight / 2 && b.left < r.right && b.right > r.left) top = b.bottom;
      });
      if (r.top < top - 1) window.scrollBy({ top: r.top - top - 12, behavior: calm() ? "auto" : "smooth" });
    }
    function settle(h0) {
      const h1 = stage.offsetHeight, minH = parseFloat(getComputedStyle(stage).minHeight) || 0;
      if (!calm() && stage.animate && Math.abs(h1 - h0) > 6 && h1 > minH + 1) {
        stage.classList.add("is-sizing");
        const a = stage.animate([{ height: h0 + "px" }, { height: h1 + "px" }], { duration: 380, easing: EC });
        a.onfinish = a.oncancel = () => stage.classList.remove("is-sizing");
      }
      keepInView();
    }
    function go(i) {
      i = Math.max(0, Math.min(slides.length - 1, i));
      if (i === cur || busy) return;
      if (intro) { intro.progress(1).kill(); intro = null; }
      const dir = i > cur ? 1 : -1, out = slides[cur], h0 = stage.offsetHeight;
      const swap = () => { cur = i; paint(); settle(h0); enter(slides[cur], dir); busy = false; };
      if (calm()) return swap();
      busy = true;
      /* salida más rápida que la entrada (140 ms): la diapositiva se aparta hacia atrás y hacia el lado contrario */
      G.to(out, { autoAlpha: 0, x: -dir * 12, scale: .99, duration: .14, ease: EZ.out, onComplete: () => { G.set(out, { clearProps: "transform,opacity,visibility" }); swap(); } });
    }
    /* la primera diapositiva entra cuando el recuadro aparece en pantalla (si está más abajo, al llegar a él con el scroll);
       whenSeen deja a cada recurso esperar a ese momento para animar su primera visualización */
    let seen = false; const seenQ = [];
    const whenSeen = fn => { if (seen) fn(); else seenQ.push(fn); };
    const io = !calm() && "IntersectionObserver" in window ? new IntersectionObserver(es => {
      if (!es.some(e => e.isIntersecting)) return;
      seen = true; io.disconnect();
      const t = intro; if (t) G.delayedCall(.2, () => { if (intro === t) t.play(); });
      seenQ.splice(0).forEach(f => f());
    }, { rootMargin: "0px 0px -12% 0px" }) : null;

    /* 1 · la caja: se inclina con el puntero y se le da la vuelta */
    const sc = $("[data-lbl-tilt]"), card = $(".lbl-card3d"), flipBtn = $("[data-lbl-flip]"), backFace = $(".lbl-back"), frontFace = $(".lbl-front");
    function flip(on) {
      if (on === undefined) on = !sc.classList.contains("flipped");
      sc.classList.toggle("flipped", on); flipBtn.setAttribute("aria-pressed", on);
      flipBtn.textContent = on ? "Volver a la parte de delante" : "Dale la vuelta a la caja";
      backFace.inert = !on; frontFace.inert = on;
    }
    const onMove = e => {
      if (e.pointerType === "touch") return;
      const r = sc.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
      sc.style.setProperty("--ry", (x * 20).toFixed(1) + "deg"); sc.style.setProperty("--rx", (-y * 16).toFixed(1) + "deg");
    };
    const onLeave = () => { sc.style.setProperty("--ry", "0deg"); sc.style.setProperty("--rx", "0deg"); };
    if (sc) { sc.addEventListener("pointermove", onMove); sc.addEventListener("pointerleave", onLeave); }

    /* 2 · ingredientes */
    const ingd = $("[data-lbl-ingd]");
    function ingredient(i) {
      const segs = $$(".lbl-seg"), on = segs[i].getAttribute("aria-pressed") !== "true";
      segs.forEach((b, k) => b.setAttribute("aria-pressed", on && k === i));
      const g = ING[i];
      ingd.innerHTML = on ? `<b style="--c:${g.c};--t:${g.t}">${i + 1}.º</b><span><strong>${esc(g.n)}</strong> · ${String(g.p).replace(".", ",")} %${g.note ? `<em>${esc(g.note)}</em>` : ""}</span>` : `<span class="lbl-ing-hint">De mayor a menor: toca cada tramo</span>`;
      if (on && !calm()) G.from(ingd, { y: 6, autoAlpha: 0, duration: .3, ease: EZ.out, clearProps: "transform,opacity,visibility" });
    }

    /* 3 · valores: columnas de la tabla y calculadora de raciones */
    const range = $("[data-lbl-range]"), tiles = $$(".lbl-tile"), pile = $(".lbl-pile"), bits = $(".lbl-bits");
    function calc(g) {
      g = +g; $("[data-lbl-g]").textContent = g + " g" + (g === 30 ? " · una ración" : g === 100 ? " · 100 g" : "");
      range.style.setProperty("--p", ((g - 10) / 90 * 100).toFixed(1) + "%");
      tiles.forEach(t => { t.querySelector("b").textContent = fmtN(+t.dataset.v * g / 100, +t.dataset.d); });
      const h = 3 + g / 100 * 27;
      pile.setAttribute("d", `M14 40 C16 ${40 - h * 1.35} 84 ${40 - h * 1.35} 86 40 Z`);
      bits.innerHTML = [[30, .5], [44, .85], [58, .55], [70, .75], [38, .25], [52, .3], [64, .28], [24, .18], [76, .2]].map(([x, f], i) => `<ellipse cx="${x + 6}" cy="${40 - h * f * 1.05}" rx="${4.2 + (i % 3)}" ry="${2.6 + (i % 2)}" class="lbl-bit${i % 2 ? " b2" : ""}" transform="rotate(${(i * 37) % 70 - 30} ${x + 6} ${40 - h * f})"/>`).join("");
    }
    function setCol(id) {
      $$(".lbl-chip[data-col]").forEach(c => c.setAttribute("aria-pressed", c.dataset.col === id));
      $$("[data-spot]").forEach(sp => {
        const on = sp.dataset.spot === id; sp.classList.toggle("on", on);
        if (on && !calm()) G.fromTo(sp, { scale: 1.06, autoAlpha: 0 }, { scale: 1, autoAlpha: 1, duration: .3, ease: EZ.out, clearProps: "transform,opacity,visibility" });
      });
      $(".lbl-shot-tabla").classList.toggle("dim", !!id);
      const col = COLS.find(c => c.id === id);
      if (col && col.g) { range.value = col.g; calc(col.g); }
    }

    /* 4 · el puente entre entender la etiqueta y decidir mejor */
    const CAP = ["Es relevante en términos de educación nutricional.", "No se traduce necesariamente en mejores decisiones: lo veremos más adelante."];
    function node(i) {
      const nodes = $$(".lbl-node"), on = nodes[i].getAttribute("aria-pressed") !== "true";
      nodes.forEach((b, k) => b.setAttribute("aria-pressed", on && k === i));
      const cap = $("[data-lbl-cap]"); cap.textContent = on ? CAP[i] : "Toca cada paso"; cap.dataset.k = on ? i : "";
      if (on && !calm()) G.from(cap, { y: 6, autoAlpha: 0, duration: .3, ease: EZ.out, clearProps: "transform,opacity,visibility" });
    }

    const onClick = e => {
      const b = e.target.closest("button"); if (!b || !root.contains(b)) return;
      const d = b.dataset;
      if (d.lbl === "prev") go(cur - 1);
      else if (d.lbl === "next") go(cur + 1);
      else if (d.lblGo) go(+d.lblGo);
      else if ("lblFlip" in d) flip();
      else if (d.lblIng) ingredient(+d.lblIng);
      else if (d.lblNode) node(+d.lblNode);
      else if (d.col) setCol(b.getAttribute("aria-pressed") === "true" ? null : d.col);
    };
    const onCard = e => { if (!e.target.closest("button") && !sc.classList.contains("flipped")) flip(true); };
    const onRange = e => calc(e.target.value);
    const onKey = e => {
      if (e.altKey || e.ctrlKey || e.metaKey || e.target.matches("input")) return;
      if (e.key === "ArrowRight") { e.preventDefault(); go(cur + 1); }
      if (e.key === "ArrowLeft") { e.preventDefault(); go(cur - 1); }
    };
    root.addEventListener("click", onClick);
    if (card) card.addEventListener("click", onCard);
    if (range) range.addEventListener("input", onRange);
    root.addEventListener("keydown", onKey);
    paint(); if (range) calc(30); if (frontFace) frontFace.inert = false;
    if (io) { intro = enter(slides[cur], 1, true); io.observe(root); } else seen = true;
    return { go, whenSeen, dispose() {
      if (io) io.disconnect(); if (intro) { intro.kill(); intro = null; }
      root.removeEventListener("click", onClick); root.removeEventListener("keydown", onKey);
      if (card) card.removeEventListener("click", onCard); if (range) range.removeEventListener("input", onRange);
      if (sc) { sc.removeEventListener("pointermove", onMove); sc.removeEventListener("pointerleave", onLeave); }
      if (G) G.killTweensOf(root.querySelectorAll("*"));
    } };
  }

  window.academiaLabel = { html, mount, guy, fmt };
})();
