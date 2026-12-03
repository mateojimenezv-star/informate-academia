/* Apartado Nutri-Score: 5 diapositivas con visualización.
   Se usa dentro de la Academia (bloque «nutri», textos editables) y en nutriscore.html (textos por defecto).
   Reutiliza la navegación y el monigote de etiquetado.js (window.academiaLabel) y sus estilos (etiquetado.css).
   window.academiaNutri.html(slides) devuelve el marcado; mount(root) le da vida y devuelve { dispose }. */
(() => {
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const para = t => esc(t).split(/\n+/).filter(Boolean).map(x => `<p class="lbl-text">${x}</p>`).join("");
  const IMG = "assets/nutriscore/";
  const LET = ["A", "B", "C", "D", "E"];

  /* la escala A–E: act = letra resaltada (0–4) o -1 */
  const scale = (act = -1, cls = "") => `<div class="ns-scale ${cls}" role="img" aria-label="Escala Nutri-Score de la A a la E${act >= 0 ? ", nota " + LET[act] : ""}">${LET.map((l, i) => `<span class="ns-l ns-${l.toLowerCase()}${i === act ? " on" : ""}" aria-hidden="true">${l}</span>`).join("")}</div>`;

  /* factores del ejemplo interactivo de la diapositiva 2 */
  const NEG = ["Calorías", "Grasas saturadas", "Azúcares", "Sal"];
  const POS = ["Fibra", "Proteína", "Frutas y verduras", "Legumbres y frutos secos"];

  const ICO = {
    balanza: `<svg viewBox="0 0 48 48" aria-hidden="true"><rect x="6" y="8" width="36" height="34" rx="9" class="ns-i-fill"/><path d="M14 22a10 10 0 0 1 20 0" class="ns-i-stroke"/><path d="M24 22l5-6" class="ns-i-needle"/><circle cx="24" cy="22" r="2"/></svg>`,
    gota: `<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M24 5C24 5 10 21 10 31a14 14 0 0 0 28 0C38 21 24 5 24 5z" class="ns-i-fill"/><path d="M17 32a7 7 0 0 0 6 7" class="ns-i-stroke ns-i-light"/></svg>`,
    corazon: `<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M24 41C8 29 5 19 11 12a9.5 9.5 0 0 1 13 2 9.5 9.5 0 0 1 13-2c6 7 3 17-13 29z" class="ns-i-fill"/><path d="M12 26h7l3-6 4 11 3-5h7" class="ns-i-stroke ns-i-light"/></svg>`,
    yogur: `<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M14 22h36l-4 34H18z" fill="#F4F1EA" stroke="#B9B2A4" stroke-width="2.5" stroke-linejoin="round"/><path d="M13 22h38" stroke="#B9B2A4" stroke-width="5" stroke-linecap="round"/><path d="M16 32h32l-1 9H17z" fill="#8FB8E8"/><circle cx="32" cy="48" r="4" fill="#fff" opacity=".8"/></svg>`,
    galletas: `<svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="22" fill="#D9A25B" stroke="#B57C35" stroke-width="2.5"/><circle cx="24" cy="25" r="3.5" fill="#5A3322"/><circle cx="39" cy="27" r="3" fill="#5A3322"/><circle cx="27" cy="38" r="3" fill="#5A3322"/><circle cx="40" cy="40" r="3.5" fill="#5A3322"/><circle cx="33" cy="32" r="2" fill="#5A3322"/></svg>`,
    refresco: `<svg viewBox="0 0 64 64" aria-hidden="true"><rect x="19" y="10" width="26" height="46" rx="6" fill="#D93B30"/><rect x="19" y="10" width="26" height="6" rx="3" fill="#B9B2A4"/><rect x="19" y="50" width="26" height="6" rx="3" fill="#B9B2A4"/><path d="M19 28c8-5 18 5 26 0v10c-8 5-18-5-26 0z" fill="#fff" opacity=".9"/></svg>`,
    pizza: `<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M32 56L8 16a40 40 0 0 1 48 0z" fill="#F0C45A" stroke="#C8923A" stroke-width="2.5" stroke-linejoin="round"/><path d="M8 16a40 40 0 0 1 48 0" fill="none" stroke="#C8923A" stroke-width="6" stroke-linecap="round"/><circle cx="26" cy="26" r="4.5" fill="#C9473B"/><circle cx="38" cy="30" r="4.5" fill="#C9473B"/><circle cx="32" cy="42" r="4" fill="#C9473B"/></svg>`,
    manzana: `<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M32 20c-6-5-20-3-20 14 0 12 9 22 15 22 3 0 3-1.5 5-1.5S35 56 38 56c6 0 14-10 14-22 0-17-14-19-20-14z" fill="#D9473B"/><path d="M32 20c0-6 3-11 8-13" stroke="#5A3322" stroke-width="3" stroke-linecap="round" fill="none"/><path d="M36 14c4-5 10-4 12-3-1 5-6 8-12 3z" fill="#3E8E4B"/></svg>`,
    zanahoria: `<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M44 18c4 4 3 9 0 13L22 56c-3 3-6 1-5-2l5-24c1-6 8-14 22-12z" fill="#EE8A24"/><path d="M26 30l6 2M24 40l7 2M32 24l5 2" stroke="#C9691A" stroke-width="2.5" stroke-linecap="round"/><path d="M42 18c-1-6 1-9 4-11M44 20c3-4 7-5 11-4M45 22c5-1 8 1 10 4" stroke="#3E8E4B" stroke-width="4" stroke-linecap="round" fill="none"/></svg>`,
    brocoli: `<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M28 36h8l3 20H25z" fill="#8FB86A"/><circle cx="22" cy="30" r="10" fill="#3E8E4B"/><circle cx="42" cy="30" r="10" fill="#3E8E4B"/><circle cx="32" cy="22" r="11" fill="#4FA05B"/><circle cx="32" cy="34" r="9" fill="#3E8E4B"/></svg>`,
    huevo: `<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M32 8C22 8 14 26 14 38a18 18 0 0 0 36 0C50 26 42 8 32 8z" fill="#F6EEDC" stroke="#D8CCB0" stroke-width="2.5"/><path d="M24 40a9 9 0 0 0 8 8" stroke="#D8CCB0" stroke-width="3" stroke-linecap="round" fill="none"/></svg>`
  };

  const PACK = [["yogur", "Yogur natural", 0], ["galletas", "Galletas", 3], ["refresco", "Refresco", 4], ["pizza", "Pizza congelada", 2]];
  const FRESH = [["manzana", "Manzana"], ["zanahoria", "Zanahoria"], ["brocoli", "Brócoli"], ["huevo", "Huevo"]];
  const chk = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>`;

  function html(slides) {
    const s = Object.fromEntries(slides.map(x => [x.id, x]));
    const S = (id, inner, cls = "") => `<div class="lbl-slide ns-slide-${id} ${cls}" data-slide="${id}" role="group" aria-roledescription="diapositiva" aria-label="${slides.findIndex(x => x.id === id) + 1} de ${slides.length}">${inner}</div>`;
    const copy = (id, extra = "") => `<div class="lbl-copy"><h2 class="lbl-h">${esc(s[id].title)}</h2>${para(s[id].text)}${extra}</div>`;
    const chips = (list, kind) => list.map((n, i) => `<button type="button" class="lbl-chip ns-chip ns-chip-${kind}" data-ns-chip="${kind}" aria-pressed="false"><b aria-hidden="true">${kind === "neg" ? "−" : "+"}</b>${esc(n)}</button>`).join("");

    return `<section class="lbl ns" aria-roledescription="presentación" aria-label="Nutri-Score: ¿debería fijarme en él?" tabindex="-1">
      <div class="lbl-stage">
        ${S("objetivo", `${copy("objetivo")}
          <figure class="lbl-fig"><div class="ns-card ns-goal">
            <img class="ns-logo" src="${IMG}logo.png" alt="Logotipo del Nutri-Score" width="250" height="136">
            <p class="ns-born"><span>Francia</span><span class="ns-year">2017</span></p>
            <ul class="ns-targets">
              <li style="--i:0">${ICO.balanza}<span>Obesidad</span></li>
              <li style="--i:1">${ICO.gota}<span>Diabetes</span></li>
              <li style="--i:2">${ICO.corazon}<span>Enfermedades cardiovasculares</span></li>
            </ul></div></figure>`)}
        ${S("como", `${copy("como")}
          <figure class="lbl-fig"><div class="ns-card ns-calc" data-ns-calc>
            <p class="ns-cap">Pulsa y mira cómo se mueve la nota</p>
            <div class="ns-group"><p class="ns-gh ns-gh-neg">Restan puntos</p><div class="ns-chips">${chips(NEG, "neg")}</div></div>
            <div class="ns-group"><p class="ns-gh ns-gh-pos">Suman puntos</p><div class="ns-chips">${chips(POS, "pos")}</div></div>
            <div class="ns-meter">${scale(2)}<i class="ns-needle" aria-hidden="true"></i></div>
            <p class="ns-result" role="status" aria-live="polite">Nota: <b data-ns-note>C</b></p>
            <p class="ns-fine">Ejemplo simplificado: el cálculo real compara las cantidades por 100 g de producto.</p>
          </div></figure>`)}
        ${S("chocapic", `${copy("chocapic", `<div class="lbl-chips"><button type="button" class="lbl-chip" data-ns-spot aria-pressed="false">Señalar su Nutri-Score</button></div>
            <div class="ns-call" hidden>${scale(1, "ns-mini")}<p>Nota B: muy buena nota para unos cereales de chocolate.</p></div>`)}
          <figure class="lbl-fig"><div class="lbl-shot ns-box"><img src="${IMG}chocapic.png" alt="Caja de cereales Chocapic con su Nutri-Score" width="447" height="447"><i class="lbl-spot ns-spot" aria-hidden="true"></i></div></figure>`)}
        ${S("procesados", `${copy("procesados")}
          <figure class="lbl-fig"><div class="ns-card ns-shelf">
            <p class="ns-gh">Envasados y procesados</p>
            <div class="ns-items">${PACK.map(([k, n, a], i) => `<button type="button" class="ns-item" style="--i:${i}" data-ns-item><span class="ns-pic">${ICO[k]}</span><span class="ns-name">${n}</span>${scale(a, "ns-mini")}</button>`).join("")}</div>
            <p class="ns-gh">Sin procesar</p>
            <div class="ns-items">${FRESH.map(([k, n], i) => `<button type="button" class="ns-item ns-fresh" style="--i:${i + 4}" data-ns-item><span class="ns-pic">${ICO[k]}</span><span class="ns-name">${n}</span><span class="ns-none">Sin Nutri-Score</span></button>`).join("")}</div>
            <p class="ns-fine">Notas de los envasados a modo de ejemplo.</p>
          </div></figure>`)}
        ${S("utiles", `<div class="lbl-scene">${window.academiaLabel ? window.academiaLabel.guy : ""}<div class="lbl-bubble"><h2 class="lbl-h">${esc(s.utiles.question)}</h2></div></div>
          <div class="lbl-copy lbl-answer"><h2 class="lbl-h">${esc(s.utiles.title)}</h2>${para(s.utiles.text)}
            <ul class="ns-tags" aria-label="Lo que te ayuda a vigilar de un vistazo">${["Sal", "Grasas saturadas", "Kcal", "Azúcar"].map(t => `<li>${chk}${t}</li>`).join("")}</ul></div>`, "lbl-slide-end")}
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
    const $ = s => root.querySelector(s), $$ = s => [...root.querySelectorAll(s)];
    const G = window.gsap, calm = () => !G || matchMedia("(prefers-reduced-motion: reduce)").matches;

    /* diapositiva 2: la nota se mueve con los factores marcados */
    function calc() {
      const n = $$('[data-ns-chip="neg"][aria-pressed="true"]').length, p = $$('[data-ns-chip="pos"][aria-pressed="true"]').length;
      const idx = Math.max(0, Math.min(4, 2 + (n - p) * 0.5)), L = Math.round(idx);
      const box = $("[data-ns-calc]");
      box.style.setProperty("--p", ((idx + .5) / 5).toFixed(3));
      $$("[data-ns-calc] .ns-l").forEach((el, i) => el.classList.toggle("on", i === L));
      $("[data-ns-note]").textContent = LET[L];
    }
    /* diapositiva 3: señalar el Nutri-Score de la caja */
    function spot(on) {
      $("[data-ns-spot]").setAttribute("aria-pressed", on);
      $(".ns-spot").classList.toggle("on", on);
      const call = $(".ns-call"); call.hidden = !on;
      if (on && !calm()) G.from(call, { y: 8, autoAlpha: 0, duration: .35, ease: "power3.out", clearProps: "all" });
    }
    const onClick = e => {
      const chip = e.target.closest("[data-ns-chip]");
      if (chip && root.contains(chip)) { chip.setAttribute("aria-pressed", chip.getAttribute("aria-pressed") !== "true"); calc(); return; }
      const sp = e.target.closest("[data-ns-spot]");
      if (sp && root.contains(sp)) { spot(sp.getAttribute("aria-pressed") !== "true"); return; }
      const it = e.target.closest("[data-ns-item]");
      if (it && root.contains(it)) { it.classList.remove("again"); void it.offsetWidth; it.classList.add("again"); }
    };
    root.addEventListener("click", onClick);
    calc();
    return { go: base.go, dispose() { root.removeEventListener("click", onClick); base.dispose(); } };
  }

  window.academiaNutri = { html, mount };
})();
