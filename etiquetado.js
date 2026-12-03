/* Guía interactiva del etiquetado nutricional.
   Se usa dentro de la Academia (bloque «label», textos editables) y en etiquetado.html (textos por defecto).
   window.academiaLabel.html(slides) devuelve el marcado; mount(root) le da vida y devuelve { dispose }. */
(() => {
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const para = t => esc(t).split(/\n+/).filter(Boolean).map(x => `<p class="lbl-text">${x}</p>`).join("");
  const IMG = "assets/etiquetado/";

  /* zonas de la tabla (en % de la imagen tabla.png) que se iluminan con cada botón */
  const COLS = [
    { id: "100", label: "Por 100 g", x: 54.5, y: 9, w: 18.5, h: 58.5 },
    { id: "racion", label: "Por ración", x: 73.5, y: 9, w: 22.5, h: 58.5 },
    { id: "ir", label: "% IR", x: 73.5, y: 67.8, w: 22.5, h: 28 }
  ];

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

  function html(slides) {
    const s = Object.fromEntries(slides.map(x => [x.id, x]));
    const S = (id, inner, cls = "") => `<div class="lbl-slide ${cls}" data-slide="${id}" role="group" aria-roledescription="diapositiva" aria-label="${slides.findIndex(x => x.id === id) + 1} de ${slides.length}">${inner}</div>`;
    return `<section class="lbl" aria-roledescription="presentación" aria-label="Cómo leer la etiqueta nutricional" tabindex="-1">
      <div class="lbl-stage">
        ${S("portada", `<div class="lbl-copy"><h2 class="lbl-h lbl-h-xl">${esc(s.portada.title)}</h2>${para(s.portada.text)}</div>
          <figure class="lbl-fig"><div class="lbl-shot"><img src="${IMG}portada.png" alt="Caja de cereales Chocapic" width="447" height="447"></div></figure>`)}
        ${S("ingredientes", `<div class="lbl-copy"><h2 class="lbl-h">${esc(s.ingredientes.title)}</h2>${para(s.ingredientes.text)}</div>
          <figure class="lbl-fig"><div class="lbl-shot lbl-shot-ing"><img src="${IMG}ingredientes.png" alt="Lista de ingredientes de la caja de cereales" width="468" height="427"><i class="lbl-spot lbl-spot-ing" aria-hidden="true"></i></div></figure>`)}
        ${S("valores", `<div class="lbl-copy"><h2 class="lbl-h">${esc(s.valores.title)}</h2>${para(s.valores.text)}
            <div class="lbl-chips" role="group" aria-label="Señalar en la tabla">${COLS.map(c => `<button type="button" class="lbl-chip" data-col="${c.id}" aria-pressed="false">${c.label}</button>`).join("")}</div></div>
          <figure class="lbl-fig"><div class="lbl-shot lbl-shot-tabla"><img src="${IMG}tabla.png" alt="Tabla de información nutricional de la caja de cereales" width="320" height="625">
            ${COLS.map(c => `<i class="lbl-spot" data-spot="${c.id}" style="left:${c.x}%;top:${c.y}%;width:${c.w}%;height:${c.h}%" aria-hidden="true"></i>`).join("")}</div></figure>`)}
        ${S("pregunta", `<div class="lbl-scene">${guy}<div class="lbl-bubble"><h2 class="lbl-h">${esc(s.pregunta.title)}</h2></div></div>
          <div class="lbl-copy lbl-answer">${para(s.pregunta.text)}</div>`, "lbl-slide-end")}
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
    let cur = 0, busy = false;

    function paint() {
      slides.forEach((s, i) => s.hidden = i !== cur);
      dots.forEach((d, i) => { if (i === cur) d.setAttribute("aria-current", "step"); else d.removeAttribute("aria-current"); d.classList.toggle("done", i < cur); });
      prev.disabled = cur === 0; next.disabled = cur === slides.length - 1;
    }
    function enter(s) {
      if (calm()) return;
      const tl = G.timeline({ defaults: { ease: "power3.out" } });
      tl.from(s.querySelectorAll(".lbl-copy > *, .lbl-bubble"), { y: 12, autoAlpha: 0, duration: .45, stagger: .07, clearProps: "all" }, 0)
        .from(s.querySelectorAll(".lbl-fig, .lbl-guy"), { y: 16, autoAlpha: 0, duration: .55, clearProps: "all" }, .05);
      const ing = s.querySelector(".lbl-spot-ing");
      if (ing) tl.fromTo(ing, { scale: 1.05, autoAlpha: 0 }, { scale: 1, autoAlpha: 1, duration: .5, clearProps: "transform" }, .55);
    }
    function go(i) {
      i = Math.max(0, Math.min(slides.length - 1, i));
      if (i === cur || busy) return;
      const dir = i > cur ? 1 : -1, out = slides[cur];
      const swap = () => { cur = i; paint(); enter(slides[cur]); busy = false; };
      if (calm()) return swap();
      busy = true;
      G.to(out, { autoAlpha: 0, x: -dir * 14, duration: .16, ease: "power2.in", onComplete: () => { G.set(out, { clearProps: "all" }); swap(); } });
    }
    function setCol(id) {
      $$(".lbl-chip").forEach(c => c.setAttribute("aria-pressed", c.dataset.col === id));
      $$("[data-spot]").forEach(sp => {
        const on = sp.dataset.spot === id; sp.classList.toggle("on", on);
        if (on && !calm()) G.fromTo(sp, { scale: 1.06, autoAlpha: 0 }, { scale: 1, autoAlpha: 1, duration: .3, ease: "power3.out", clearProps: "transform,opacity,visibility" });
      });
      $(".lbl-shot-tabla").classList.toggle("dim", !!id);
    }

    const onClick = e => {
      const b = e.target.closest("button"); if (!b || !root.contains(b)) return;
      if (b.dataset.lbl === "prev") go(cur - 1);
      else if (b.dataset.lbl === "next") go(cur + 1);
      else if (b.dataset.lblGo) go(+b.dataset.lblGo);
      else if (b.dataset.col) setCol(b.getAttribute("aria-pressed") === "true" ? null : b.dataset.col);
    };
    const onKey = e => {
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      if (e.key === "ArrowRight") { e.preventDefault(); go(cur + 1); }
      if (e.key === "ArrowLeft") { e.preventDefault(); go(cur - 1); }
    };
    root.addEventListener("click", onClick);
    root.addEventListener("keydown", onKey);
    paint();
    return { go, dispose() { root.removeEventListener("click", onClick); root.removeEventListener("keydown", onKey); if (G) G.killTweensOf(root.querySelectorAll("*")); } };
  }

  window.academiaLabel = { html, mount, guy };
})();
