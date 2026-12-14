/* Recurso «¿Nos interesa un alimento por ser natural?» (bloque «natural»): diapositivas interactivas.
   Se usa dentro de la Academia (textos editables) y en natural.html (textos por defecto).
   Reutiliza la navegación de etiquetado.js (window.academiaLabel) y las clases de etiquetado.css, nutriscore.css y proteina.css.
   window.academiaNatural.html(slides) devuelve el marcado; mount(root) le da vida y devuelve { go, dispose }.
   Los textos vienen de data.js (naturalSlides); las fuentes (SRC) y los rótulos de los dibujos están aquí. */
(() => {
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const R = t => window.academiaRich ? window.academiaRich.html(t) : esc(t);
  const para = t => window.academiaRich ? window.academiaRich.paras(t, "lbl-text") : esc(t).split(/\n+/).filter(Boolean).map(x => `<p class="lbl-text">${x}</p>`).join("");

  /* Fuentes: EFSA 2016 (huesos de albaricoque: la amigdalina libera cianuro al masticar o moler) y EFSA 2019
     (glucósidos cianogénicos en otros alimentos: almendra amarga, yuca, semillas de linaza…). */
  const SRC = {
    a: `EFSA. <i>EFSA Journal</i> 2016;14(4):4424. <a href="https://doi.org/10.2903/j.efsa.2016.4424" target="_blank" rel="noopener">doi:10.2903/j.efsa.2016.4424</a>`,
    b: `EFSA. <i>EFSA Journal</i> 2019;17(4):5662. <a href="https://doi.org/10.2903/j.efsa.2019.5662" target="_blank" rel="noopener">doi:10.2903/j.efsa.2019.5662</a>`
  };

  /* dibujos (decorativos), todos en una caja de 80×64 */
  const ART = {
    albaricoque: `<path class="nt-apricot" d="M38 14C20 10 8 22 10 37s14 24 28 21c16 3 28-8 28-23S54 10 38 14z"/><ellipse class="nt-pit" cx="38" cy="37" rx="12" ry="15"/><path class="nt-seed" d="M38 27c6 4 7 14 0 20-7-6-6-16 0-20z"/><path class="nt-leaf" d="M40 14c4-10 14-12 22-9-3 9-13 13-22 9z"/>`,
    almendra: `<path class="nt-shell" d="M40 4c16 12 24 26 22 38-2 11-11 18-22 18s-20-7-22-18C16 30 24 16 40 4z"/><path class="nt-line" d="M40 12v42M30 26q-4 12 2 24M50 26q4 12-2 24"/>`,
    manzana: `<path class="nt-apple" d="M40 16c10-9 30-4 30 17 0 17-12 29-19 27-4-2-7-2-11-2s-7 0-11 2c-7 2-19-10-19-27 0-21 20-26 30-17z"/><path class="nt-flesh" d="M40 22c9-6 22-1 22 13 0 11-8 20-13 19-3-1-6-2-9-2s-6 1-9 2c-5 1-13-8-13-19 0-14 13-19 22-13z"/><path class="nt-seed" d="M34 32c4 2 5 8 1 11-4-2-5-8-1-11zM46 32c-4 2-5 8-1 11 4-2 5-8 1-11z"/><path class="nt-stem" d="M40 17q0-9 6-13"/>`,
    yuca: `<path class="nt-root" d="M8 20c8-9 20-6 34 4s28 20 32 32c-12 4-30-6-44-16S8 28 8 20z"/><ellipse class="nt-flesh" cx="13" cy="21" rx="7" ry="10" transform="rotate(-48 13 21)"/><path class="nt-line" d="M32 26l-5 9M46 34l-5 10M59 45l-4 7"/>`
  };
  const FOODS = [
    { k: "albaricoque", b: "Hueso de albaricoque", t: "La semilla de dentro tiene amigdalina, que libera cianuro al masticarla." },
    { k: "almendra", b: "Almendra amarga", t: "Es una almendra, y también libera cianuro. Las de comer son las dulces." },
    { k: "manzana", b: "Pepitas de manzana", t: "Contienen amigdalina. Tragarte alguna entera sin querer no es motivo de alarma." },
    { k: "yuca", b: "Yuca cruda", t: "Libera cianuro. Por eso se pela y se cocina bien antes de comerla." }
  ];

  const cnFig = () => `<div class="ns-panel pr-panel" style="--tint:#8E1B4C" data-nt>
      <p class="ns-cap nt-head">Todo esto es 100 % natural. Toca cada uno.</p>
      <div class="nt-cards">${FOODS.map((f, i) => `<button type="button" class="nt-card" data-nt-food="${i}" aria-pressed="false">
          <svg viewBox="0 0 80 64" aria-hidden="true" focusable="false">${ART[f.k]}</svg>
          <span class="nt-name">${esc(f.b)}</span>
          <span class="nt-tags"><span class="nt-tag nt-nat">Natural</span><span class="nt-tag nt-cn">Cianuro</span></span>
        </button>`).join("")}</div>
      <p class="pr-out ns-cap" role="status" aria-live="polite" data-nt-out>Natural, sí. ¿Te lo recomendaría alguien por eso?</p>
      <p class="ns-fine pr-ref">Fuente: ${SRC.a} · ${SRC.b}</p>
    </div>`;

  /* 1 · la pregunta: un hombre recolectando zanahorias al sol */
  const rays = Array.from({ length: 12 }, (_, i) => `<path d="M262 14v11" transform="rotate(${i * 30} 262 48)"/>`).join("");
  const carrot = (x, y, r = 0) => `<g transform="translate(${x} ${y}) rotate(${r})"><path class="nt-f-greens" d="M0 0c-9-6-11-14-8-18 6 3 9 9 8 18zM0 0c-1-11 2-18 6-20 3 7 0 14-6 20zM0 0c6-9 13-11 17-9-2 6-9 10-17 9z"/><path class="nt-f-carrot" d="M-6 0q6-4 12 0L1 25q-1 2-2 0z"/><path class="nt-f-ridge" d="M-3 6h4M-1 13h3"/></g>`;
  const farmFig = () => `<div class="nt-open">
      <svg class="nt-farm" data-mv="nt-hombre" viewBox="0 0 320 240" role="img" aria-label="Un hombre recolectando zanahorias en la tierra, con el sol dándole">
        <g class="nt-f-rays">${rays}</g><circle class="nt-f-sun" cx="262" cy="48" r="22"/>
        <rect class="nt-f-trunk" x="34" y="104" width="11" height="72" rx="3"/>
        <g class="nt-f-leaves"><circle cx="40" cy="86" r="30"/><circle cx="20" cy="104" r="20"/><circle cx="62" cy="104" r="21"/></g>
        <g class="nt-f-fruit"><circle cx="28" cy="88" r="4"/><circle cx="52" cy="74" r="4"/><circle cx="60" cy="104" r="4"/></g>
        <path class="nt-f-soil" d="M6 204c0-18 50-28 154-28s154 10 154 28-50 34-154 34S6 222 6 204z"/>
        <path class="nt-f-furrow" d="M12 200q148-14 296 0M24 220q136-12 272 0"/>
        ${carrot(70, 184)}${carrot(98, 182)}
        <!-- hombre agachado, tirando de una zanahoria -->
        <path class="nt-f-pants" d="M205 151l-10 25 3 22M205 151l21 20-4 28"/>
        <path class="nt-f-boot" d="M197 199h-11M222 200h-11"/>
        <path class="nt-f-shirt" d="M206 149q-4-30-38-31"/>
        <circle class="nt-f-skin" cx="153" cy="112" r="13"/>
        <path class="nt-f-hat" d="M135 108q18-8 38-1M143 106q1-17 14-16t11 16z"/>
        <path class="nt-f-face" d="M148 114h.5M147 121q3 2 6 1"/>
        <g class="nt-f-pull"><path class="nt-f-arm" d="M176 123l-25 24-10 12M186 128l-24 30-17 3"/><circle class="nt-f-hand" cx="141" cy="161" r="5"/>${carrot(140, 165, 8)}</g>
        <!-- cesta con la recogida -->
        ${carrot(258, 176, -24)}${carrot(274, 174, 6)}${carrot(288, 178, 28)}
        <path class="nt-f-basket" d="M248 188h52l-7 26q-1 4-5 4h-28q-4 0-5-4z"/>
        <path class="nt-f-weave" d="M252 198h44M255 208h38M262 190l3 26M274 190v26M286 190l-3 26"/>
      </svg>
      <p class="ns-cap nt-center">¿Es mejor solo por ser natural?</p>
    </div>`;

  /* paisaje de fondo (decorativo): tierra, árboles, arbustos, flores, setas y hojas */
  const PLANT = {
    roble: `<svg viewBox="0 0 80 100"><path class="nt-l-trunk" d="M35 100l2-42h6l2 42zM40 70l-13-12M40 66l13-12"/><g class="nt-l-crown"><circle cx="40" cy="32" r="26"/><circle cx="20" cy="50" r="17"/><circle cx="60" cy="50" r="17"/><circle class="nt-l-light" cx="32" cy="26" r="12"/></g><g class="nt-l-fruit"><circle cx="26" cy="46" r="3.5"/><circle cx="51" cy="28" r="3.5"/><circle cx="59" cy="53" r="3.5"/></g></svg>`,
    pino: `<svg viewBox="0 0 60 100"><path class="nt-l-trunk" d="M26 100V80h8v20z"/><g class="nt-l-pine"><path d="M30 2l20 34H10z"/><path d="M30 22l24 36H6z"/><path d="M30 44l28 40H2z"/></g></svg>`,
    arbusto: `<svg viewBox="0 0 80 40"><g class="nt-l-bush"><circle cx="18" cy="28" r="14"/><circle cx="40" cy="20" r="19"/><circle cx="62" cy="28" r="15"/><path d="M4 30h72v10H4z"/></g><g class="nt-l-fruit"><circle cx="30" cy="22" r="3"/><circle cx="52" cy="28" r="3"/><circle cx="44" cy="12" r="3"/></g></svg>`,
    flor: `<svg viewBox="0 0 30 44"><path class="nt-l-stem" d="M15 44V16M15 34q-9-1-10-9 9 0 10 9z"/><g class="nt-l-petal"><circle cx="15" cy="7" r="6"/><circle cx="23" cy="13" r="6"/><circle cx="20" cy="22" r="6"/><circle cx="10" cy="22" r="6"/><circle cx="7" cy="13" r="6"/></g><circle class="nt-l-core" cx="15" cy="15" r="5"/></svg>`,
    seta: `<svg viewBox="0 0 30 30"><path class="nt-l-stalk" d="M11 30V16h8v14z"/><path class="nt-l-cap" d="M2 17Q3 3 15 3t13 14z"/><g class="nt-l-dot"><circle cx="10" cy="11" r="2"/><circle cx="19" cy="8" r="2"/><circle cx="21" cy="14" r="1.6"/></g></svg>`,
    hierba: `<svg viewBox="0 0 40 24"><path class="nt-l-stem" d="M20 24q-2-14-12-20M20 24q0-16 2-23M20 24q3-12 14-17M20 24q-8-8-18-9M20 24q9-7 18-7"/></svg>`,
    zanahoria: `<svg viewBox="0 0 30 36"><path class="nt-l-stem" d="M15 22q-8-10-10-18M15 22V2M15 22q8-10 10-17"/><path class="nt-l-carrot" d="M8 22q7-5 14 0l-6 14h-2z"/></svg>`,
    hojas: `<svg viewBox="0 0 120 40"><path class="nt-l-stem" d="M0 4q50 4 112 14"/><g class="nt-l-leaf"><path d="M14 6q2 18 18 20-1-17-18-20z"/><path d="M40 9q10-14 28-7-10 12-28 7z"/><path d="M55 11q0 18 17 23 2-17-17-23z"/><path d="M84 14q11-12 27-5-11 11-27 5z"/><path d="M94 16q-1 14 13 19 3-13-13-19z"/></g></svg>`
  };
  /* [planta, posición horizontal %, ancho en rem, se oculta en móvil, hundida en rem] */
  const LAND = [["pino", -1, 4.6], ["roble", 5, 7], ["arbusto", 15, 5.5, 1], ["flor", 14, 1.4], ["seta", 24, 1.6], ["hierba", 28, 2.4, 1], ["pino", 33, 3, 1], ["zanahoria", 41, 1.6], ["zanahoria", 45, 1.6, 1], ["flor", 51, 1.2, 1], ["arbusto", 55, 4.4], ["hierba", 64, 2.4], ["roble", 68, 5.2, 1], ["seta", 72, 1.3, 1], ["flor", 77, 1.5], ["pino", 81, 4], ["roble", 88, 7], ["arbusto", 84, 4.2, 1], ["hierba", 97, 2.2], ["pino", 10, 3.8], ["roble", 24, 5.4], ["pino", 45, 4.4, 1], ["roble", 56, 5.6, 1], ["pino", 63, 3.6], ["roble", 36, 4.6, 1], ["pino", 94, 3.8]];
  /* fila del fondo: un bosque más claro detrás de la primera fila */
  const BACK = [["roble", 1, 7.5], ["pino", 11, 5.5], ["roble", 19, 6], ["pino", 27, 6.5], ["roble", 37, 5.5], ["pino", 47, 4.8], ["roble", 56, 6.8], ["pino", 62, 5], ["pino", 74, 6.2], ["roble", 78, 5.8], ["pino", 92, 6]];
  const back = () => BACK.map(([k, x, w], i) => `<span class="nt-pl nt-far" style="left:${x}%;width:${w}rem;--i:${i}">${PLANT[k]}</span>`).join("");
  const land = () => `<div class="nt-land" aria-hidden="true">${back()}${LAND.map(([k, x, w, hide], i) => `<span class="nt-pl nt-pl-${k}${hide ? " nt-wide" : ""}" style="left:${x}%;width:${w}rem;--i:${i}">${PLANT[k]}</span>`).join("")}<span class="nt-ground"></span></div>
    <span class="nt-hang nt-hang-l" aria-hidden="true">${PLANT.hojas}</span><span class="nt-hang nt-hang-r" aria-hidden="true">${PLANT.hojas}</span>`;

  /* 3 · lo que importa: la pregunta que sobra y la que sirve */
  const healthFig = () => `<div class="ns-panel pr-panel" style="--tint:#2F8F5B">
      <div class="nt-old"><span class="ns-fine">La pregunta que no sirve</span><p class="ns-cap"><s>¿Es natural?</s></p></div>
      <div class="nt-new"><span class="ns-fine">La pregunta útil</span><p class="ns-cap">¿Se relaciona con mayores beneficios para mi salud?</p></div>
    </div>`;

  /* 4 · falacia naturalista: el hombre de la 1 llega a un cruce; un camino se pierde en la maleza y el otro lleva a la salud */
  const WAYS = [
    { b: "¿Es natural?", k: "neg", t: "Por aquí el camino se pierde entre la maleza. Saber que algo es natural no te dice si te conviene." },
    { b: "¿Me beneficia?", k: "pos", t: "Este camino sí lleva a la salud: mirar qué efecto tiene ese alimento en ti." }
  ];
  const bush = (x, y, k = 1) => `<g class="nt-w-bush" transform="translate(${x} ${y}) scale(${k})"><circle cx="-13" cy="0" r="12"/><circle cx="3" cy="-7" r="16"/><circle cx="18" cy="1" r="11"/></g>`;
  const wayFig = () => `<div class="nt-open" data-nt-way data-on="-1">
      <svg class="nt-farm" data-mv="nt-cruce" viewBox="0 0 320 240" role="img" aria-label="Un hombre ante un cruce con dos carteles: ¿Es natural?, que se pierde en la maleza, y ¿Me beneficia?, que lleva a la salud">
        <path class="nt-w-path" d="M160 232C160 190 120 176 62 120M160 232C160 190 200 176 262 134"/>
        ${bush(40, 112, 1.3)}${bush(78, 100)}${bush(56, 134, .9)}${bush(26, 140, .8)}
        <g class="nt-w-goal" transform="translate(0 24)"><circle class="nt-w-glow" cx="268" cy="88" r="32"/><path class="nt-w-heart" d="M268 108c-30-18-26-42-11-42 6 0 10 4 11 8 1-4 5-8 11-8 15 0 19 24-11 42z"/><text class="nt-w-salud" x="268" y="136" text-anchor="middle">Salud</text></g>
        <path class="nt-w-post" d="M160 170V12"/>
        <g class="nt-w-sign"><path d="M168 18H44L30 32l14 14h124z"/><text x="103" y="37" text-anchor="middle">¿Es natural?</text></g>
        <g class="nt-w-sign nt-w-sign-b"><path d="M152 54h124l14 14-14 14H152z"/><text x="217" y="73" text-anchor="middle">¿Me beneficia?</text></g>
        <g class="nt-w-man"><g transform="translate(160 214)">
          <path class="nt-f-pants" d="M0-26l-9 26M0-26l9 26"/>
          <path class="nt-f-shirt" d="M0-28v-26"/>
          <path class="nt-f-arm" d="M-4-50l-14 20M4-50l14 20"/>
          <circle class="nt-f-skin" cx="0" cy="-70" r="12"/>
          <path class="nt-f-hat" d="M-18-75h36M-10-77q1-15 10-15t10 15z"/>
        </g></g>
        ${bush(70, 146, 1.1)}${bush(46, 152, .8)}
      </svg>
      <div class="pr-seg" role="group" aria-label="Elige un camino">${WAYS.map((w, i) => `<button type="button" data-nt-way-b="${i}" aria-pressed="false">${esc(w.b)}</button>`).join("")}</div>
      <p class="pr-out ns-cap" role="status" aria-live="polite" data-nt-way-out>Elige un camino.</p>
    </div>`;

  const RENDER = { pregunta: farmFig, cianuro: cnFig, salud: healthFig, falacia: wayFig };

  function html(slides) {
    const fmt = x => (window.academiaLabel ? window.academiaLabel.fmt(x) : "");
    return `<section class="lbl ns pr nt" aria-roledescription="presentación" aria-label="¿Nos interesa un alimento por ser natural?" tabindex="-1">
      <div class="lbl-stage">
        ${slides.map((x, i) => {
          const fig = RENDER[x.id] ? RENDER[x.id]() : "";
          const note = x.note ? `<p class="ns-fine pr-note"><span>${R(x.note)}</span></p>` : "";
          return `<div class="lbl-slide ns-slide pr-slide nt-slide-${x.id}" data-slide="${x.id}" role="group" aria-roledescription="diapositiva" aria-label="${i + 1} de ${slides.length}"${fmt(x)}>
            <div class="lbl-copy"><p class="ns-eyebrow"><span>${String(i + 1).padStart(2, "0")}</span>${esc(String(x.name || "").split(" · ").pop())}</p><h2 class="lbl-h">${R(x.title)}</h2>${para(x.text)}${note}</div>
            ${fig ? `<figure class="lbl-fig">${fig}</figure>` : ""}</div>`;
        }).join("")}
        ${land()}
      </div>
      <div class="lbl-bar"${slides.length < 2 ? " hidden" : ""}>
        <button type="button" class="lbl-btn ghost" data-lbl="prev">Anterior</button>
        <div class="lbl-dots">${slides.map((x, i) => `<button type="button" class="lbl-dot" data-lbl-go="${i}" aria-label="Ir a la diapositiva ${i + 1}"></button>`).join("")}</div>
        <button type="button" class="lbl-btn solid" data-lbl="next">Siguiente</button>
      </div>
    </section>`;
  }

  function mount(root) {
    const base = window.academiaLabel.mount(root);
    const onClick = e => {
      const t = e.target.closest("button[data-nt-food]"); if (!t || !root.contains(t)) return;
      t.setAttribute("aria-pressed", "true");
      const o = root.querySelector("[data-nt-out]");
      o.dataset.k = "neg"; o.textContent = FOODS[+t.dataset.ntFood].t;
    };
    const onWay = e => {
      const t = e.target.closest("button[data-nt-way-b]"); if (!t || !root.contains(t)) return;
      const i = +t.dataset.ntWayB, box = root.querySelector("[data-nt-way]");
      box.dataset.on = i;
      box.querySelectorAll("[data-nt-way-b]").forEach((b, j) => b.setAttribute("aria-pressed", String(j === i)));
      const o = box.querySelector("[data-nt-way-out]"); o.dataset.k = WAYS[i].k; o.textContent = WAYS[i].t;
    };
    root.addEventListener("click", onClick);
    root.addEventListener("click", onWay);
    return { go: base.go, dispose() { root.removeEventListener("click", onClick); root.removeEventListener("click", onWay); base.dispose(); } };
  }

  window.academiaNatural = { html, mount };
})();
