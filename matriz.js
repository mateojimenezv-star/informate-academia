/* Recurso «¿Nos interesa un alimento por tener muchos nutrientes?» (bloque «matriz»): diapositivas interactivas.
   Se usa dentro de la Academia (textos editables) y en matriz.html (textos por defecto).
   Reutiliza la navegación de etiquetado.js (window.academiaLabel) y las clases de etiquetado.css, nutriscore.css
   y proteina.css (pr-panel, pr-out, pr-seg, pr-ico, pr-num, pr-note, pr-ref, pr-cond, pr-bar).
   window.academiaMatriz.html(slides) devuelve el marcado; mount(root) le da vida y devuelve { go, dispose }.
   Los textos (título, texto y nota de cada diapositiva) vienen de data.js (matrizSlides).
   Aquí están, en un solo sitio, las cifras con su fuente (DATA, SRC) y los rótulos de las visualizaciones. */
(() => {
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const R = t => window.academiaRich ? window.academiaRich.html(t) : esc(t);
  const para = t => window.academiaRich ? window.academiaRich.paras(t, "lbl-text") : esc(t).split(/\n+/).filter(Boolean).map(x => `<p class="lbl-text">${x}</p>`).join("");
  const fmtN = n => Math.round(n).toLocaleString("es-ES");

  /* ================= datos (un solo sitio) =================
     Plátano crudo, por 100 g: USDA FoodData Central, SR Legacy 173944 (Bananas, raw): agua 74,9 g; azúcares 12,2 g; fibra 2,6 g;
       fósforo 22 mg; potasio 358 mg.
     Guano de murciélago comercial (fertilizante), expresado como óxidos: 8-5-1,5 (Oregon State University, vía University of Washington
       Hortlib) y 13-5-2 (UCANR, «Average analysis of organic materials»). P₂O₅ 5 % → P = 5 × 0,436 = 2,18 % = 2.180 mg/100 g.
       K₂O 1,5–2 % → K = × 0,830 = 1,245–1,66 % = 1.245–1.660 mg/100 g. Son cálculos a partir de cifras de fertilizante, no un análisis
       de laboratorio; la composición varía mucho según la especie, la edad del depósito y el procesado. Comprobar con una ficha técnica. */
  const DATA = {
    banana: { water: 74.9, sugar: 12.2, fiber: 2.6, P: 22, K: 358 },
    guano: { P: 2180, K: [1245, 1660] }
  };
  const SRC = {
    usda: `USDA FoodData Central, plátano crudo (SR Legacy 173944). <a href="https://fdc.nal.usda.gov/food-details/173944/nutrients" target="_blank" rel="noopener">fdc.nal.usda.gov</a>`,
    guano: `Guano: cálculo propio a partir de su composición como fertilizante (5 % P₂O₅ y 1,5–2 % K₂O; P × 0,436, K × 0,830). UCANR, <i>Average analysis of organic materials</i>, <a href="https://ucanr.edu/media/304255" target="_blank" rel="noopener">ucanr.edu</a> · Oregon State University, vía University of Washington Hortlib`,
    fardet: `Fardet A, Rock E. <i>Adv Nutr.</i> 2014;5(4):430-446. <a href="https://doi.org/10.3945/an.114.006122" target="_blank" rel="noopener">doi:10.3945/an.114.006122</a>`,
    aguilera: `Aguilera JM. <i>Crit Rev Food Sci Nutr.</i> 2019;59(22):3612-3629. <a href="https://doi.org/10.1080/10408398.2018.1502743" target="_blank" rel="noopener">doi:10.1080/10408398.2018.1502743</a>`
  };
  const ICO = {
    check: '<path d="M6 12.5l4 4L18 8"/>',
    info: '<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5M12 8h.01"/>'
  };
  const ico = (k, c = "") => `<svg class="pr-ico ${c}" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${ICO[k]}</svg>`;
  const ref = (...ks) => `<p class="ns-fine pr-ref">Fuente: ${ks.map(k => SRC[k]).join(" · ")}</p>`;

  /* ================= dibujos (decorativos, sin datos) ================= */
  const banana = (cls = "", mv = "") => `<svg class="mx-banana ${cls}"${mv && ` data-mv="${mv}"`} viewBox="0 0 120 90" aria-hidden="true" focusable="false">
      <path class="mx-bn-body" d="M14 18c4 34 30 56 66 54 12-1 22-5 30-12 3-3 7 0 5 4-10 16-30 25-52 24C28 86 4 58 6 20c0-6 7-8 8-2z"/>
      <path class="mx-bn-shade" d="M12 28c8 30 32 48 64 48 12 0 24-4 34-11-9 11-27 19-48 18C34 82 14 60 12 28z"/>
      <path class="mx-bn-line" d="M14 26c8 26 28 42 56 44"/>
      <path class="mx-bn-stem" d="M8 20l-3-12 7-2 4 12z"/>
      <path class="mx-bn-tip" d="M111 63l6-4 2 4-5 4z"/>
    </svg>`;
  const guano = (cls = "", mv = "") => `<svg class="mx-guano ${cls}"${mv && ` data-mv="${mv}"`} viewBox="0 0 120 90" aria-hidden="true" focusable="false">
      <g class="mx-bat">
        <path d="M60 22c-3-6-3-10-1-13l3 5 3-5c2 3 2 7-1 13 7 0 12-3 18-9 6 2 14 1 22-4-2 9-7 14-13 16 2 4 1 7-3 9-4-4-9-5-15-3-5 2-8 6-10 10-2-4-5-8-10-10-6-2-11-1-15 3-4-2-5-5-3-9-6-2-11-7-13-16 8 5 16 6 22 4 6 6 11 9 17 9z"/>
        <circle class="mx-bat-eye" cx="58" cy="17" r="1.2"/><circle class="mx-bat-eye" cx="64" cy="17" r="1.2"/>
      </g>
      <path class="mx-pile" d="M26 86c-2-8 4-12 10-12-2-7 5-12 12-10 0-8 9-12 15-8 6-6 16-2 15 6 7-1 12 5 9 11 7 1 10 8 7 13z"/>
      <path class="mx-pile-hi" d="M40 74c4-2 8-1 10 1M58 62c3-2 7-2 9 0M70 76c4-1 8 0 10 2"/>
      <g class="mx-drop"><circle cx="60" cy="46" r="2.4"/><circle cx="54" cy="54" r="1.8"/></g>
    </svg>`;
  /* plátano pequeño para la cuadrícula de equivalencias */
  const miniBanana = '<svg viewBox="0 0 24 18" aria-hidden="true"><path d="M3 4c1 7 6 11 13 11 2 0 4-1 6-2 1-1 2 0 1 1-2 3-6 5-10 5C6 19 1 12 1 4c0-1 2-2 2 0z"/></svg>';

  /* persona pensando (diapositiva 1): mano en la barbilla y burbujas */
  const thinker = () => `<svg class="mx-think" data-mv="mx-pensando" viewBox="0 0 100 96" aria-hidden="true" focusable="false">
      <path class="mx-th-body" d="M12 94c0-24 12-38 30-38s30 14 30 38z"/>
      <circle class="mx-th-skin" cx="42" cy="34" r="19"/>
      <path class="mx-th-face" d="M42 31h.5M53 31h.5M46 43h8"/>
      <path class="mx-th-arm" d="M22 90l40-8-9-27"/>
      <circle class="mx-th-skin" cx="52" cy="53" r="6"/>
      <g class="mx-th-dots"><circle cx="69" cy="30" r="3" style="--i:0"/><circle cx="77" cy="20" r="4.5" style="--i:1"/><circle cx="87" cy="10" r="7" style="--i:2"/></g>
    </svg>`;
  /* dibujos de la pregunta útil (diapositiva 5), todos en una caja de 96×76 */
  const OLD_MAN = `<g class="mx-old-man">
      <path class="mx-cane" d="M39 46v22M39 46q0-4 4-3"/>
      <path class="mx-fig" d="M19 50l-4 18M20 50l8 18"/>
      <path class="mx-fig mx-fig-torso" d="M27 31q-8 7-7 19"/>
      <path class="mx-fig" d="M25 36l14 10"/>
      <circle class="mx-head" cx="30" cy="22" r="8"/>
      <path class="mx-hair" d="M22 23c-2-8 4-12 10-11-5 2-7 5-7 11z"/>
      <path class="mx-hair" d="M31 27q4-2 8 0-4 3-8 0z"/>
      <circle class="mx-eye" cx="34" cy="21" r="1.2"/>
    </g>`;
  const KID = `<g class="mx-kid"><g class="mx-kid-bob">
      <path class="mx-speed" d="M86 44h8M88 52h7M86 60h6"/>
      <path class="mx-kid-line mx-leg mx-leg-a" d="M72 55l-7 6 1 7"/>
      <path class="mx-kid-line mx-leg mx-leg-b" d="M72 55l8 6 6-4"/>
      <path class="mx-kid-line" d="M69 45l3 10M69 47l-13-3M70 48l-11 4"/>
      <circle class="mx-kid-head" cx="66" cy="37" r="7"/>
      <circle class="mx-eye" cx="62.5" cy="36" r="1.1"/>
    </g></g>`;
  const JUMPER = `<circle class="mx-ic-sun" cx="78" cy="14" r="8"/>
    <ellipse class="mx-shadow" cx="44" cy="70" rx="18" ry="3"/>
    <g class="mx-jump">
      <path class="mx-ic-man" d="M44 28v18M44 32L30 16M44 32l14-16M44 46l-12 6 2 11M44 46l12 6-2 11"/>
      <circle class="mx-ic-leaf" cx="44" cy="18" r="8"/>
    </g>
    <path class="mx-lines" d="M26 60l-5 5M62 60l5 5M44 63v6"/>`;
  /* dinero que cae: [x, y donde se ve, retraso]; monedas y billetes, con un montón abajo */
  const coin = (x, y, d) => `<g transform="translate(${x} ${y})"><g class="mx-fall" style="--d:${d}ms"><circle class="mx-coin" r="6.5"/><path class="mx-euro" d="M2.5-2.6C-.5-4.6-3-2.4-3 0s2.5 4.6 5.5 2.6M-4.2-1h5M-4.2 1.2h5"/></g></g>`;
  const bill = (x, y, d, r) => `<g transform="translate(${x} ${y}) rotate(${r})"><g class="mx-fall" style="--d:${d}ms"><rect class="mx-bill" x="-10" y="-6" width="20" height="12" rx="2"/><circle class="mx-bill-dot" r="3"/></g></g>`;
  const MONEY = [coin(16, 16, 0), bill(44, 12, 500, -18), coin(76, 22, 900), bill(24, 40, 1300, 22), coin(54, 36, 300), bill(78, 46, 700, -12), coin(36, 56, 1100)].join("")
    + `<g class="mx-pile-money">${[[30, 70], [48, 70], [66, 70], [39, 66], [57, 66]].map(([x, y]) => `<ellipse class="mx-coin" cx="${x}" cy="${y}" rx="10" ry="3.6"/>`).join("")}</g>`;
  const GOAL_ART = [OLD_MAN + KID, JUMPER, MONEY];

  /* ================= 1 · la pregunta ================= */
  const ANS = [
    { b: "Sí", t: "Apúntatelo. Ahora lo vemos con un ejemplo y al final lo comparamos." },
    { b: "No", t: "Puede que ya lo tengas claro. Aun así, mira el ejemplo: te servirá para explicarlo." },
    { b: "No lo tengo claro", t: "Normal. Para eso está el ejemplo de la siguiente diapositiva." }
  ];
  const askFig = () => `<div class="ns-panel pr-panel" style="--tint:#8E1B4C" data-mx-ask>
      <div class="mx-ask">${thinker()}<p class="ns-cap">¿Te quedarías con un alimento solo porque tiene muchos nutrientes?</p></div>
      <div class="pr-seg pr-seg3" role="group" aria-label="Tu respuesta">${ANS.map((a, i) => `<button type="button" data-mx-askb="${i}" aria-pressed="false">${esc(a.b)}</button>`).join("")}</div>
      <p class="pr-out ns-cap" role="status" aria-live="polite" data-mx-askout>Elige una respuesta. No hay trampa.</p>
    </div>`;

  /* ================= 2 · plátano frente a guano ================= */
  const kMid = (DATA.guano.K[0] + DATA.guano.K[1]) / 2;
  const NUT = [
    { b: "Potasio", ban: DATA.banana.K, gu: kMid, guTxt: `${fmtN(DATA.guano.K[0])}–${fmtN(DATA.guano.K[1])} mg`,
      x: `${fmtN(DATA.guano.K[0] / DATA.banana.K)}–${fmtN(DATA.guano.K[1] / DATA.banana.K)}`, xs: "veces más potasio" },
    { b: "Fósforo", ban: DATA.banana.P, gu: DATA.guano.P, guTxt: `${fmtN(DATA.guano.P)} mg`,
      x: fmtN(DATA.guano.P / DATA.banana.P), xs: "veces más fósforo" }
  ];
  const GRID = 100;
  const guanoFig = () => `<div class="ns-panel pr-panel" style="--tint:#8E1B4C" data-mx-gu data-on="0">
      <div class="mx-duo">
        <figure class="mx-who">${banana("", "mx-platano")}<figcaption class="ns-cap">Plátano</figcaption></figure>
        <span class="mx-vs" data-mv="mx-vs">VS</span>
        <figure class="mx-who">${guano("", "mx-guano")}<figcaption class="ns-cap">Heces de murciélago (guano)</figcaption></figure>
      </div>
      <div class="pr-seg" role="group" aria-label="Nutriente">${NUT.map((n, i) => `<button type="button" data-mx-gub="${i}" aria-pressed="${i === 0}">${esc(n.b)}</button>`).join("")}</div>
      <div class="mx-bars">
        <div class="mx-row mx-row-b"><span class="ns-cap">Plátano</span><div class="pr-bar"><i data-mx-barb></i></div><b class="ns-fine" data-mx-vb></b></div>
        <div class="mx-row mx-row-g"><span class="ns-cap">Guano</span><div class="pr-bar"><i data-mx-barg></i></div><b class="ns-fine" data-mx-vg></b></div>
      </div>
      <p class="mx-x"><b class="pr-num" data-mx-x></b><span class="ns-cap" data-mx-xs></span></p>
      <div class="mx-eq">
        <p class="ns-fine" data-mx-eqt></p>
        <div class="mx-grid" aria-hidden="true">${Array.from({ length: GRID }, (_, i) => `<span style="--i:${i}">${miniBanana}</span>`).join("")}</div>
      </div>
      <p class="ns-fine">Por cada 100 g.</p>
      ${ref("usda", "guano")}
    </div>`;

  /* ================= 3 · reduccionismo: el plátano se encoge hasta quedarse en dos cifras ================= */
  const reduceFig = () => `<div class="ns-panel pr-panel" style="--tint:#8E1B4C" data-mx-red data-st="0">
      <div class="mx-stage" role="img" aria-label="Un plátano que se va reduciendo hasta quedarse en dos cifras: potasio y fósforo">
        ${banana("mx-shrink", "mx-platano-reduce")}
        <div class="mx-chips">
          <span class="mx-chip" style="--d:0ms"><b>Potasio</b> ${fmtN(DATA.banana.K)} mg</span>
          <span class="mx-chip" style="--d:140ms"><b>Fósforo</b> ${fmtN(DATA.banana.P)} mg</span>
        </div>
      </div>
      <p class="pr-out ns-cap" role="status" aria-live="polite" data-mx-redout></p>
      <p><button type="button" class="lbl-btn ghost" data-mx-redb>Reducir otra vez</button></p>
    </div>`;

  /* ================= 4 · la matriz del alimento ================= */
  const MAT = [
    { b: "Agua", t: `Unos ${fmtN(DATA.banana.water)} g de cada 100 g de plátano son agua.` },
    { b: "Fibra", t: `${String(DATA.banana.fiber).replace(".", ",")} g por 100 g. Forma las paredes de las células: la digestión tiene que romperlas para llegar a lo que hay dentro.` },
    { b: "Azúcares", t: `${String(DATA.banana.sugar).replace(".", ",")} g por 100 g, pero dentro de las células, no sueltos como en un zumo.` },
    { b: "Y más", t: "Potasio, vitaminas y otros compuestos que no salen en ninguna etiqueta. Llegan juntos, no por separado." }
  ];
  /* células de la pulpa, colocadas a mano (x, y, radio) */
  const CELLS = [[36, 34, 22], [80, 28, 20], [122, 36, 22], [164, 30, 19], [204, 38, 21], [22, 76, 18], [62, 74, 21], [104, 78, 20], [146, 74, 22], [188, 80, 19], [226, 76, 14], [40, 114, 20], [84, 116, 19], [126, 116, 21], [170, 118, 20], [212, 114, 18]];
  const DOTS = [[-6, -4], [5, -7], [7, 5], [-4, 7], [0, 0]];
  /* desplazamiento fijo (pseudoaleatorio) de cada punto cuando se queda «suelto» */
  const scat = (n, k) => Math.round(((Math.sin(n * 12.9898 + k * 78.233) * 43758.5453) % 1) * 18);
  const matFig = () => `<div class="ns-panel pr-panel" style="--tint:#2F8F5B" data-mx-mat data-on="0" data-whole="1">
      <div class="pr-seg" role="group" aria-label="Cómo mirarlo">
        <button type="button" data-mx-wb="1" aria-pressed="true">Alimento entero</button>
        <button type="button" data-mx-wb="0" aria-pressed="false">Solo nutrientes</button>
      </div>
      <svg class="mx-cells" viewBox="0 0 248 148" role="img" aria-label="Dibujo de la pulpa del plátano: células con azúcares y minerales dentro, paredes de fibra y agua alrededor">
        <rect class="mx-water" x="2" y="2" width="244" height="144" rx="14"/>
        ${CELLS.map(([x, y, r], i) => `<g class="mx-cell" style="--i:${i}"><circle class="mx-wall" cx="${x}" cy="${y}" r="${r}"/>${DOTS.map(([dx, dy], j) => `<circle class="${j < 3 ? "mx-sug" : "mx-min"}" cx="${x + dx * r / 20}" cy="${y + dy * r / 20}" r="${j < 3 ? 3 : 2.2}" style="--sx:${scat(i * 5 + j, 0)}px;--sy:${scat(i * 5 + j, 1)}px"/>`).join("")}</g>`).join("")}
      </svg>
      <div class="pr-seg mx-seg4" role="group" aria-label="Qué mirar">${MAT.map((m, i) => `<button type="button" data-mx-matb="${i}" aria-pressed="${i === 0}">${esc(m.b)}</button>`).join("")}</div>
      <p class="pr-out ns-cap" role="status" aria-live="polite" data-mx-matout></p>
      ${ref("usda", "aguilera")}
    </div>`;

  /* ================= 5 · la pregunta que importa ================= */
  const GOOD = ["Vivir más", "Vivir mejor", "A un coste razonable"];
  const finalFig = () => `<div class="ns-panel pr-panel" style="--tint:#2F8F5B" data-mx-fin>
      <div class="mx-old"><span class="ns-fine">La pregunta de siempre</span><p class="ns-cap"><s>¿Qué alimento tiene más nutrientes?</s></p></div>
      <div class="mx-new"><span class="ns-fine">La pregunta útil: ¿qué alimentos me harán…?</span>
        <ul class="mx-goals">${GOOD.map((c, i) => `<li style="--i:${i}"><svg viewBox="0 0 96 76" aria-hidden="true" focusable="false" data-mv="mx-meta-${i + 1}">${GOAL_ART[i]}</svg><span class="ns-cap">${esc(c)}</span></li>`).join("")}</ul>
      </div>
      <p class="pr-out ns-cap" role="status" aria-live="polite" data-mx-finout></p>
      ${ref("fardet")}
    </div>`;

  const RENDER = { pregunta: askFig, guano: guanoFig, reduccion: reduceFig, matriz: matFig, final: finalFig };

  function html(slides) {
    const fmt = x => (window.academiaLabel ? window.academiaLabel.fmt(x) : "");
    return `<section class="lbl ns pr mx" aria-roledescription="presentación" aria-label="¿Nos interesa un alimento por tener muchos nutrientes?" tabindex="-1">
      <div class="lbl-stage">
        ${slides.map((x, i) => {
          const fig = RENDER[x.id] ? RENDER[x.id]() : "";
          const note = x.note ? `<p class="ns-fine pr-note">${ico("info")}<span>${R(x.note)}</span></p>` : "";
          return `<div class="lbl-slide ns-slide pr-slide mx-slide-${x.id}" data-slide="${x.id}" role="group" aria-roledescription="diapositiva" aria-label="${i + 1} de ${slides.length}"${fmt(x)}>
            <div class="lbl-copy"><p class="ns-eyebrow"><span>${String(i + 1).padStart(2, "0")}</span>${esc(String(x.name || "").split(" · ").pop())}</p><h2 class="lbl-h">${R(x.title)}</h2>${para(x.text)}${note}</div>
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

    let answer = -1;
    function ask(k) {
      if (!$("[data-mx-ask]")) return; answer = k; press("[data-mx-askb]", k);
      const o = $("[data-mx-askout]"); o.dataset.k = "0"; o.textContent = ANS[k].t; pop(o); fin();
    }
    function nut(k) {
      const p = $("[data-mx-gu]"); if (!p) return; p.dataset.on = k; press("[data-mx-gub]", k);
      const n = NUT[k], max = n.gu;
      $("[data-mx-barb]").style.setProperty("--v", Math.max(.012, n.ban / max)); $("[data-mx-barg]").style.setProperty("--v", 1);
      $("[data-mx-vb]").textContent = fmtN(n.ban) + " mg"; $("[data-mx-vg]").textContent = n.guTxt;
      $("[data-mx-x]").textContent = "×" + n.x; $("[data-mx-xs]").textContent = n.xs;
      const need = Math.round(n.gu / n.ban);
      $("[data-mx-eqt]").textContent = `Para llegar a ese ${n.b.toLowerCase()} necesitarías unos ${need} plátanos de 100 g.`;
      $$(".mx-grid span").forEach((s, i) => s.classList.toggle("on", i < need));
    }
    /* «tu-tun»: dos golpes de reducción y quedan las cifras */
    let redT = [];
    const RED_TXT = ["Un plátano.", "Un plátano…", "Potasio y fósforo. Del plátano no queda nada más."];
    function redState(st) { const p = $("[data-mx-red]"); if (!p) return; p.dataset.st = st; const o = $("[data-mx-redout]"); o.textContent = RED_TXT[st]; o.dataset.k = st === 2 ? "neg" : "0"; }
    function reduce() {
      redT.forEach(clearTimeout); redT = [];
      if (calm() || opts.still) { redState(2); return; }
      redState(0);
      redT.push(setTimeout(() => redState(1), 700), setTimeout(() => redState(2), 1250));
    }
    function whole(v) { const p = $("[data-mx-mat]"); if (!p) return; p.dataset.whole = v; press("[data-mx-wb]", v); mat(+p.dataset.on); }
    function mat(k) {
      const p = $("[data-mx-mat]"); if (!p) return; p.dataset.on = k; press("[data-mx-matb]", k);
      const o = $("[data-mx-matout]");
      o.dataset.k = p.dataset.whole === "1" ? "pos" : "neg";
      o.textContent = p.dataset.whole === "1" ? MAT[k].t : "Así lo mira el reduccionismo: cifras sueltas, sin paredes, sin agua, sin estructura. Pero eso no es lo que comes.";
      pop(o);
    }
    function fin() {
      const o = $("[data-mx-finout]"); if (!o) return;
      o.dataset.k = "pos";
      o.textContent = answer < 0 ? "Muchos nutrientes no implican, por sí solos, más salud. Lo que cuenta es el alimento entero y lo que hace por ti."
        : `Al principio respondiste «${ANS[answer].b}». ¿Lo mantienes? Muchos nutrientes no implican, por sí solos, más salud.`;
    }

    const redraw = id => { const s = root.querySelector(".mx-slide-" + id); if (!s) return; s.classList.remove("drawn"); void s.offsetWidth; requestAnimationFrame(() => s.classList.add("drawn")); };
    const ENTER = {
      guano: () => redraw("guano"),
      reduccion: () => reduce(),
      final: () => { fin(); redraw("final"); }
    };
    const mo = new MutationObserver(ms => ms.forEach(m => {
      if (m.oldValue !== null && !m.target.hidden) (ENTER[m.target.dataset.slide] || (() => {}))();
    }));
    $$(".lbl-slide").forEach(sl => mo.observe(sl, { attributes: true, attributeFilter: ["hidden"], attributeOldValue: true }));

    const onClick = e => {
      const t = e.target.closest("button"); if (!t || !root.contains(t)) return;
      const d = t.dataset;
      if (d.mxAskb !== undefined) ask(+d.mxAskb);
      else if (d.mxGub !== undefined) { nut(+d.mxGub); redraw("guano"); }
      else if (d.mxRedb !== undefined) reduce();
      else if (d.mxWb !== undefined) whole(d.mxWb);
      else if (d.mxMatb !== undefined) mat(+d.mxMatb);
    };
    root.addEventListener("click", onClick);
    nut(0); redState(0); mat(0); fin();
    if (calm()) { $$(".lbl-slide").forEach(s => s.classList.add("drawn")); redState(2); }
    (base.whenSeen || (f => f()))(() => { const first = $$(".lbl-slide").find(x => !x.hidden); if (first && ENTER[first.dataset.slide]) ENTER[first.dataset.slide](); });

    return { go: base.go, dispose() { redT.forEach(clearTimeout); mo.disconnect(); root.removeEventListener("click", onClick); base.dispose(); } };
  }

  window.academiaMatriz = { html, mount, DATA };
})();
