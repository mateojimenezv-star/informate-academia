/* Recurso «¿Azúcar, edulcorantes o miel?» (bloque «azucar»): diapositivas interactivas.
   Se usa dentro de la Academia (textos editables) y en azucar.html (textos por defecto).
   Reutiliza la navegación de etiquetado.js (window.academiaLabel) y las clases de etiquetado.css, nutriscore.css
   y proteina.css (pr-panel, pr-out, pr-seg, pr-ico, pr-num, pr-stats, pr-note, pr-ex, pr-ref, pr-sl, pr-cond).
   window.academiaAzucar.html(slides) devuelve el marcado; mount(root) le da vida y devuelve { go, dispose }.
   Los textos (título, texto y nota de cada diapositiva) vienen de data.js (azucarSlides).
   Aquí están, en un solo sitio, las cifras con su fuente (DATA, SRC) y los rótulos de las visualizaciones.
   Lo marcado «Ejemplo ilustrativo» (pasos de la escalera, cucharaditas del efecto halo) no son datos: explica la idea. */
(() => {
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const R = t => window.academiaRich ? window.academiaRich.html(t) : esc(t);
  const para = t => window.academiaRich ? window.academiaRich.paras(t, "lbl-text") : esc(t).split(/\n+/).filter(Boolean).map(x => `<p class="lbl-text">${x}</p>`).join("");
  const dec = (v, d = 1) => (Math.round(v * 10 ** d) / 10 ** d).toFixed(d).replace(".", ",").replace(/,0+$/, "");

  /* ================= datos (un solo sitio) =================
     Malik VS, Popkin BM, Bray GA, Després JP, Willett WC, Hu FB. Diabetes Care. 2010;33(11):2477-2483:
       1-2 bebidas azucaradas al día → 26 % más riesgo de diabetes tipo 2 que menos de una al mes (estudios de cohortes).
     Malik VS, Hu FB. Sugar-sweetened beverages and cardiometabolic health: an update of the evidence. Nutrients. 2019;11(8):1840.
     OMS. Guideline: sugars intake for adults and children. 2015: azúcares libres (incluye miel y siropes) < 10 % de la energía; mejor < 5 %.
     OMS. Use of non-sugar sweeteners: WHO guideline. 2023: no usarlos para controlar el peso; reducir el dulzor de la dieta en general.
     Wise PM, Nattress L, Flammer LJ, Beauchamp GK. Am J Clin Nutr. 2016;103(1):50-60: tras 3 meses con menos azúcar, lo dulce sabe más dulce.
     USDA FoodData Central (SR Legacy): azúcar blanco 99,8 g de azúcares y 387 kcal/100 g (1 cucharada = 12,5 g; 1 cucharadita = 4,2 g);
       miel 82,1 g y 304 kcal/100 g (1 cucharada = 21 g; 1 cucharadita = 7,1 g); azúcar moreno 97 g/100 g; sirope de arce 60 g/100 g;
       sirope de agave 68 g/100 g.
     Saraiva A, et al. Coconut sugar: chemical analysis and nutritional profile. Int J Environ Res Public Health. 2023;20(4):3671 (70-90 % sacarosa).
     Jaffé WR. Nutritional and functional components of non centrifugal cane sugar. J Food Compos Anal. 2015;43:194-202 (la panela: sobre todo sacarosa).
     Provencher V, Polivy J, Herman CP. Perceived healthiness of food. If it's healthy, you can eat more! Appetite. 2009;52(2):340-344. */
  const DATA = { t2d: 26, sugar: { g: 100, kcal: 387, tbsp: 12.5, tsp: 4.2 }, honey: { g: 82, kcal: 304, tbsp: 21, tsp: 7.1 }, who: [25, 50] };
  const SRC = {
    malik: `Malik VS, et al. <i>Diabetes Care.</i> 2010;33(11):2477-2483. <a href="https://doi.org/10.2337/dc10-1079" target="_blank" rel="noopener">doi:10.2337/dc10-1079</a>`,
    malik19: `Malik VS, Hu FB. <i>Nutrients.</i> 2019;11(8):1840. <a href="https://doi.org/10.3390/nu11081840" target="_blank" rel="noopener">doi:10.3390/nu11081840</a>`,
    who15: `OMS. <i>Guideline: sugars intake for adults and children</i>. 2015. <a href="https://www.who.int/publications/i/item/9789241549028" target="_blank" rel="noopener">who.int</a>`,
    who23: `OMS. <i>Use of non-sugar sweeteners: WHO guideline</i>. 2023. <a href="https://www.who.int/publications/i/item/9789240073616" target="_blank" rel="noopener">who.int</a>`,
    wise: `Wise PM, et al. <i>Am J Clin Nutr.</i> 2016;103(1):50-60. <a href="https://pubmed.ncbi.nlm.nih.gov/26607941/" target="_blank" rel="noopener">PubMed 26607941</a>`,
    usda: `USDA FoodData Central. <a href="https://fdc.nal.usda.gov/" target="_blank" rel="noopener">fdc.nal.usda.gov</a>`,
    coco: `Saraiva A, et al. <i>Int J Environ Res Public Health.</i> 2023;20(4):3671. <a href="https://pmc.ncbi.nlm.nih.gov/articles/PMC9964017/" target="_blank" rel="noopener">PMC9964017</a>`,
    panela: `Jaffé WR. <i>J Food Compos Anal.</i> 2015;43:194-202. <a href="https://doi.org/10.1016/j.jfca.2015.06.007" target="_blank" rel="noopener">doi:10.1016/j.jfca.2015.06.007</a>`,
    halo: `Provencher V, Polivy J, Herman CP. <i>Appetite.</i> 2009;52(2):340-344. <a href="https://doi.org/10.1016/j.appet.2008.11.005" target="_blank" rel="noopener">doi:10.1016/j.appet.2008.11.005</a>`
  };
  const ex = '<span class="pr-ex ns-fine">Ejemplo ilustrativo</span>';
  const ICO = {
    check: '<path d="M6 12.5l4 4L18 8"/>',
    info: '<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5M12 8h.01"/>',
    scale: '<path d="M12 4v16M7 20h10M5 8h14M5 8l-2.5 6a2.5 2.5 0 0 0 5 0zM19 8l-2.5 6a2.5 2.5 0 0 0 5 0z"/>',
    drop: '<path d="M12 3.5c3 4 5.5 7 5.5 10.2a5.5 5.5 0 0 1-11 0C6.5 10.5 9 7.5 12 3.5z"/>',
    heart: '<path d="M12 19.5s-7-4.3-7-9.6A3.9 3.9 0 0 1 12 7.6a3.9 3.9 0 0 1 7 2.3c0 5.3-7 9.6-7 9.6z"/>'
  };
  const ico = (k, c = "") => `<svg class="pr-ico ${c}" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${ICO[k]}</svg>`;
  const ref = (...ks) => `<p class="ns-fine pr-ref">Fuente: ${ks.map(k => SRC[k]).join(" · ")}</p>`;

  /* ================= 1 · el riesgo ================= */
  const RISK = [
    { k: "drop", b: "Obesidad", t: "El azúcar bebido sacia poco: después no se come menos para compensarlo. Las calorías se suman sin darte cuenta." },
    { k: "info", b: "Diabetes tipo 2", t: `Quienes toman 1 o 2 bebidas azucaradas al día tienen un ${DATA.t2d} % más de riesgo de diabetes tipo 2 que quienes toman menos de una al mes.` },
    { k: "heart", b: "Corazón", t: "Más bebidas azucaradas se asocian a más enfermedad coronaria e infarto, también a igual peso." }
  ];
  const riskFig = () => `<div class="ns-panel pr-panel" style="--tint:#8E1B4C" data-az-risk>
      <div class="az-big"><b class="pr-num">+${DATA.t2d} %</b><span class="ns-cap">de riesgo de diabetes tipo 2 con 1 o 2 bebidas azucaradas al día</span></div>
      <p class="ns-cap">Toca cada riesgo:</p>
      <div class="pr-seg pr-seg3" role="group" aria-label="Riesgos">${RISK.map((r, i) => `<button type="button" data-az-riskb="${i}" aria-pressed="${i === 0}">${esc(r.b)}</button>`).join("")}</div>
      <p class="pr-out ns-cap" role="status" aria-live="polite" data-az-riskout></p>
      <p class="ns-fine">Son estudios de cohortes: muestran asociación, no prueban causa por sí solos. Pero el resultado se repite y encaja con lo que se sabe del peso.</p>
      ${ref("malik", "malik19")}
    </div>`;

  /* ================= 2 · edulcorantes ================= */
  const SWEET = [
    { b: "Frente al azúcar", t: "Una cucharadita de azúcar son 4 g de azúcar y unas 16 kcal. La misma dulzura con edulcorante: 0 g de azúcar y prácticamente 0 kcal. Para tu salud, a largo plazo, sale ganando el edulcorante." },
    { b: "Su límite", t: "La OMS no los recomienda para adelgazar: por sí solos no hacen perder grasa. Sirven para sustituir azúcar, no como herramienta de pérdida de peso." }
  ];
  const sweetFig = () => `<div class="ns-panel pr-panel" style="--tint:#2F8F5B" data-az-sw>
      <div class="pr-stats pr-stats2">
        <div><span class="ns-fine az-lab">Azúcar</span><b class="pr-num">4 g</b><span class="ns-fine">de azúcar y 16 kcal por cucharadita</span></div>
        <div class="az-win"><span class="ns-fine az-lab">Edulcorante</span><b class="pr-num">0 g</b><span class="ns-fine">de azúcar y casi 0 kcal, mismo dulzor</span></div>
      </div>
      <div class="pr-seg" role="group" aria-label="Qué mirar">${SWEET.map((s, i) => `<button type="button" data-az-swb="${i}" aria-pressed="${i === 0}">${esc(s.b)}</button>`).join("")}</div>
      <p class="pr-out ns-cap" role="status" aria-live="polite" data-az-swout></p>
      ${ref("usda", "who23")}
    </div>`;

  /* ================= 3 · la transición ================= */
  const STEPS = [
    { b: "Hoy", d: 100, t: "Dos cucharaditas de azúcar en el café. Es el punto de partida." },
    { b: "Mitad y mitad", d: 85, t: "Una de azúcar y el resto con edulcorante. Mismo dulzor, la mitad de azúcar." },
    { b: "Solo edulcorante", d: 75, t: "Ya no hay azúcar. Ahora toca ir bajando el dulzor poco a poco." },
    { b: "Menos dulce", d: 40, t: "Media dosis de edulcorante. Al principio se nota; a las pocas semanas, ya no." },
    { b: "Sin endulzar", d: 0, t: "La meta: el café sabe a café. El edulcorante solo era el puente." }
  ];
  /* el puente: de la orilla del azúcar a la de «sin endulzar»; la taza avanza con los pasos */
  const AT = [[34, 78], [106, 62], [160, 53], [214, 62], [286, 78]];   /* dónde se apoya la taza en cada paso */
  const BRIDGE = `<svg class="az-bridge" data-mv="az-puente" viewBox="0 0 320 128" aria-hidden="true" focusable="false">
      <path class="az-water" d="M76 116q11-7 22 0t22 0t22 0t22 0t22 0t22 0t22 0t22 0"/>
      <path class="az-land" d="M0 78H62Q72 80 70 96L66 128H0Z"/><path class="az-land" d="M320 78H258Q248 80 250 96L254 128H320Z"/>
      <path class="az-grass" d="M2 78H62M258 78H318"/>
      <path class="az-arch" d="M80 108Q160 40 240 108"/>
      <path class="az-post" d="M106 66V89M133 57V77M160 54V74M187 57V77M214 66V89"/>
      <path class="az-rail" d="M62 64Q160 14 258 64M62 64V78M258 64V78M106 46V62M160 39V53M214 46V62"/>
      <path class="az-deck" d="M62 78Q160 28 258 78"/>
      <g class="az-cube"><rect x="6" y="65" width="12" height="12" rx="2"/><rect x="50" y="65" width="12" height="12" rx="2"/></g>
      <g class="az-flag"><path d="M308 76V38"/><path class="az-cloth" d="M308 39l-21 7 21 7Z"/></g>
      <text x="6" y="104">Azúcar</text><text x="314" y="104" text-anchor="end">Sin</text><text x="314" y="118" text-anchor="end">endulzar</text>
      <text class="az-mid" x="160" y="103" text-anchor="middle">Edulcorante</text>
      <g class="az-walker"><g class="az-hop"><path class="az-steam" d="M-4 -23q-3-4 0-8M3 -23q-3-4 0-8"/><path class="az-cupb" d="M-10 -19H9V-9Q9 -3 3 -3H-4Q-10 -3 -10 -9Z"/><path class="az-handle" d="M9 -16h2.5a4 4 0 0 1 0 8H9"/></g></g>
    </svg>`;
  const stepsFig = () => `<div class="ns-panel pr-panel" style="--tint:#2F8F5B" data-az-st>
      <p class="ns-cap pr-cap">El edulcorante es un puente, no el destino ${ex}</p>
      ${BRIDGE}
      <ol class="az-steps" role="group" aria-label="Pasos">${STEPS.map((s, i) => `<li><button type="button" data-az-stb="${i}" aria-pressed="${i === 0}"><span class="az-stn">${i + 1}</span><span class="ns-fine">${esc(s.b)}</span></button></li>`).join("")}</ol>
      <div class="az-meter"><span class="ns-cap">Dulzor</span><div class="pr-bar az-bar"><i data-az-stbar></i></div></div>
      <p class="pr-out ns-cap" role="status" aria-live="polite" data-az-stout></p>
      <p class="ns-fine">En un ensayo, tras 3 meses comiendo menos azúcar, lo dulce empezó a saber más dulce: el paladar se ajusta.</p>
      ${ref("wise", "who23")}
    </div>`;

  /* ================= 4 · miel o azúcar (con el bote que gotea) ================= */
  const CMP = {
    g100: { b: "Por 100 g", max: 100, u: "g", rows: [[DATA.sugar.g, DATA.sugar.kcal], [DATA.honey.g, DATA.honey.kcal]],
      t: "Gramo a gramo, la miel tiene algo menos de azúcar (un 82 %), porque lleva agua. Pero sigue siendo, casi toda, azúcar." },
    tbsp: { b: "Por cucharada", max: 20, u: "g", rows: [[DATA.sugar.tbsp, 48], [17, 64]],
      t: "Una cucharada de miel pesa más que una de azúcar (21 g frente a 12,5 g). Resultado: más azúcar y más calorías." }
  };
  /* gotas: [posición en % del ancho, grosor en px, largo en px]. Las largas van por los laterales, donde no hay texto */
  const DRIPS = [[2.2, 11, 62], [6.5, 8, 24], [24, 9, 12], [40, 7, 9], [57, 10, 15], [73, 8, 10], [88, 9, 22], [95.5, 12, 72]];
  /* una gota: hombros que se funden con la capa, tallo que se estrecha y una bola al final (en px reales, sin deformar) */
  const drip = ([x, w, l], i) => {
    const r = w * 0.62, n = v => v.toFixed(1);
    const d = `M${n(-w * .8)} 0C${n(-w * .1)} 0 0 ${n(w * .5)} 0 ${n(w * 1.3)}L${n(w * .22)} ${n(l - r)}L${n(w * .78)} ${n(l - r)}L${w} ${n(w * 1.3)}C${w} ${n(w * .5)} ${n(w * 1.1)} 0 ${n(w * 1.8)} 0Z`;
    return `<svg class="az-drip" aria-hidden="true" width="${w}" height="${l + r}" viewBox="0 0 ${w} ${n(l + r)}" style="--x:${x}%;--i:${i};width:${w}px;height:${n(l + r)}px;margin-left:${-w / 2}px"><path d="${d}"/><circle cx="${w / 2}" cy="${n(l - r * .35)}" r="${n(r)}"/><path class="az-gloss" d="M${n(w * .32)} ${n(w * 1.2)}V${n(Math.max(w * 1.3, l - r * 1.6))}"/></svg>`;
  };
  /* la capa de arriba: borde inferior ondulado */
  const coat = (() => { let d = "M0 0H300V7"; for (let k = 10; k >= 0; k--) { const x = k * 30; d += `Q${x + 15} ${k % 2 ? 13 : 10} ${x} 7`; } return `<svg class="az-coat" aria-hidden="true" viewBox="0 0 300 14" preserveAspectRatio="none"><path d="${d}Z"/><path class="az-gloss" d="M6 3H294"/></svg>`; })();
  const honeyFig = () => `<div class="ns-panel pr-panel az-hpanel" style="--tint:#C98A1B" data-az-hn data-on="g100">
      <div class="az-honey" aria-hidden="true">
        ${sugarPour()}
        <svg class="az-jar" viewBox="0 0 64 72">
          <rect x="16" y="4" width="32" height="10" rx="3" class="az-lid"/>
          <path d="M14 16h36c3 0 5 2 5 5v38c0 5-4 9-9 9H18c-5 0-9-4-9-9V21c0-3 2-5 5-5z" class="az-glass"/>
          <path d="M11 34h42v25c0 4-3.5 7-7 7H18c-3.5 0-7-3-7-7z" class="az-fill"/>
          <rect x="18" y="40" width="28" height="14" rx="3" class="az-label"/>
          <path d="M16 22v10" class="az-shine"/>
        </svg>
        <span class="az-stream"></span>
      </div>
      <div class="az-box">
        ${coat}${DRIPS.map(drip).join("")}
        <span class="az-fall" aria-hidden="true" style="--x:${DRIPS[7][0]}%;--y:${DRIPS[7][2] + 6}px"></span>
        <div class="az-rows">
          ${["Azúcar blanco", "Miel"].map((n, i) => `<div class="az-row az-row-${i}"><span class="ns-cap">${n}</span><div class="pr-bar"><i data-az-hbar="${i}"></i></div><span class="ns-fine az-val" data-az-hval="${i}"></span></div>`).join("")}
        </div>
      </div>
      <div class="pr-seg" role="group" aria-label="Cómo comparar">${Object.entries(CMP).map(([k, c]) => `<button type="button" data-az-hnb="${k}" aria-pressed="${k === "g100"}">${c.b}</button>`).join("")}</div>
      <p class="pr-out ns-cap" role="status" aria-live="polite" data-az-hnout></p>
      ${ref("usda", "who15")}
    </div>`;

  /* ================= 5 · el efecto halo ================= */
  const SUGAR_CUP = 2 * DATA.sugar.tsp;                         /* 2 cucharaditas de azúcar = 8,4 g */
  const honeyG = n => n * DATA.honey.tsp * DATA.honey.g / 100;  /* cucharaditas de miel → g de azúcar */
  const haloFig = () => `<div class="ns-panel pr-panel" style="--tint:#C98A1B" data-az-halo>
      <p class="ns-cap pr-cap">Dos tazas iguales ${ex}</p>
      <div class="az-cups">
        <div class="az-cup"><span class="ns-fine az-lab">Con azúcar</span><div class="az-mug"><i style="--h:${(SUGAR_CUP / 14).toFixed(3)}"></i></div><b class="pr-num pr-num-soft">${dec(SUGAR_CUP)} g</b><span class="ns-fine">2 cucharaditas</span></div>
        <div class="az-cup az-cup-h"><span class="ns-fine az-lab">Con miel</span><div class="az-mug"><i data-az-mug></i></div><b class="pr-num" data-az-hg></b><span class="ns-fine" data-az-hn2></span></div>
      </div>
      <label class="pr-sl"><span class="ns-cap">«Como es sana, le echo un poco más»</span>
        <input class="lbl-range" type="range" min="1" max="3" step="0.5" value="1.5" aria-label="Cucharaditas de miel" data-az-range="halo"></label>
      <p class="pr-out ns-cap" role="status" aria-live="polite" data-az-haloout></p>
      <p class="ns-fine">En un experimento, la gente comió más de las mismas galletas cuando se las presentaron como «sanas». A eso se le llama <b>efecto halo</b>.</p>
      ${ref("halo")}
    </div>`;

  /* ================= 6 · los «naturales» ================= */
  const NAT = [
    { n: "Sirope de agave", f: "68 g de azúcares por cada 100 g, sobre todo fructosa.", s: "usda" },
    { n: "Azúcar de coco", f: "Entre un 70 y un 90 % es sacarosa: el mismo azúcar que el de mesa.", s: "coco" },
    { n: "Panela", f: "Zumo de caña sin refinar del todo. Sigue siendo, sobre todo, sacarosa.", s: "panela" },
    { n: "Azúcar moreno", f: "97 g de azúcares por cada 100 g. El color es un poco de melaza.", s: "usda" },
    { n: "Sirope de arce", f: "60 g de azúcares por cada 100 g. El resto es, sobre todo, agua.", s: "usda" },
    { n: "Azúcar de caña", f: "Blanco, integral o «de caña»: es sacarosa casi pura.", s: "usda" }
  ];
  const NATART = [
    /* agave */ '<path class="g1" d="M20 36Q4 30 3 17q11 4 17 19zM20 36q16-6 17-19-11 4-17 19z"/><path class="g2" d="M20 36Q8 24 10 9q10 9 10 27zM20 36q12-12 10-27-10 9-10 27z"/><path class="g1" d="M20 36Q13 18 20 3q7 15 0 33z"/>',
    /* coco */ '<circle class="b2" cx="17" cy="19" r="14"/><path class="b1" d="M13 11h.1M20 10h.1M16 16h.1"/><circle class="w" cx="27" cy="27" r="10"/><circle class="b3" cx="27" cy="27" r="5"/>',
    /* panela */ '<path class="b2" d="M11 9h18l7 25q-16 6-32 0z"/><ellipse class="b1f" cx="20" cy="9" rx="9" ry="3.5"/><path class="hi" d="M13 15l-4 16"/>',
    /* moreno */ '<path class="b1f" d="M3 36q6-4 12-15 5-8 10 0 6 11 12 15z"/><rect class="b2" x="23" y="6" width="11" height="11" rx="2" transform="rotate(14 28 11)"/><path class="hi" d="M11 31l5-8"/>',
    /* arce */ '<path class="r" d="M20 3l4 8 5-3-2 11 9-4-3 7 5 3-11 8 1 4-7-2v4h-2v-4l-7 2 1-4L2 25l5-3-3-7 9 4-2-11 5 3z"/>',
    /* caña */ '<path class="cane" d="M13 37l4-31M26 37l-3-28"/><path class="knot" d="M12 28h6M14 17h6M22 28h6M21 18h6"/><path class="g1" d="M17 8Q8 0 2 6q8 1 15 2zM23 11q8-10 15-6-7 2-15 6z"/>'
  ];
  const natFig = () => `<div class="ns-panel pr-panel" style="--tint:#8E1B4C" data-az-nat>
      <p class="ns-cap">Toca cada uno. ¿Es mejor que el azúcar?</p>
      <div class="az-nat" role="group" aria-label="Endulzantes">${NAT.map((x, i) => `<button type="button" class="az-card" data-az-natb="${i}" aria-pressed="false"><svg class="az-art" data-mv="az-dibujo-${i}" viewBox="0 0 40 40" aria-hidden="true" focusable="false">${NATART[i]}</svg><span class="ns-cap">${esc(x.n)}</span><span class="az-stamp ns-fine">Es azúcar</span></button>`).join("")}</div>
      <p class="pr-out ns-cap" role="status" aria-live="polite" data-az-natout>Toca uno para ver qué lleva.</p>
      <p class="ns-fine">Para la OMS todos cuentan como <b>azúcares libres</b>, igual que la miel: lo mejor es menos del 5 % de la energía (unos ${DATA.who[0]} g al día).</p>
      ${ref("usda", "coco", "panela", "who15")}
    </div>`;

  /* ================= 7 · en definitiva ================= */
  const RANK = [
    { c: "best", t: "Sin endulzar", d: "La meta. Tu paladar se acostumbra." },
    { c: "mid", t: "Edulcorante", d: "Mejor que el azúcar, como paso intermedio." },
    { c: "low", t: "Azúcar, miel, panela, siropes…", d: "Todos en el mismo escalón: todos son azúcar." }
  ];
  const RANKART = {
    best: '<path class="cup" d="M7 17h20v10q0 9-9 9h-2q-9 0-9-9z"/><path class="line" d="M27 21h3a4.5 4.5 0 0 1 0 9h-3M13 12q-3-4 0-8"/><circle class="ok" cx="30" cy="9" r="8"/><path class="tick" d="M26.5 9l2.5 2.5 4.5-5"/>',
    mid: '<rect class="w" x="10" y="11" width="20" height="26" rx="5"/><rect class="ok" x="13" y="3" width="14" height="8" rx="2"/><rect class="ok" x="10" y="19" width="20" height="11"/><circle class="w" cx="20" cy="24.5" r="3.5"/>',
    low: '<rect class="cube" x="4" y="22" width="15" height="14" rx="2"/><rect class="cube" x="21" y="22" width="15" height="14" rx="2"/><rect class="cube" x="12" y="6" width="15" height="14" rx="2" transform="rotate(8 19 13)"/>'
  };
  const finalFig = () => `<div class="ns-panel pr-panel" style="--tint:#2F8F5B">
      <ol class="az-rank">${RANK.map((r, i) => `<li class="az-rank-${r.c}" style="--i:${i}"><span class="az-stn">${i + 1}</span><span><b class="ns-cap">${esc(r.t)}</b><span class="ns-fine">${esc(r.d)}</span></span><svg class="az-art" data-mv="az-escalon-${r.c}" viewBox="0 0 40 40" aria-hidden="true" focusable="false">${RANKART[r.c]}</svg></li>`).join("")}</ol>
      <ul class="pr-cond">${["Si endulzas, mejor con edulcorante que con azúcar", "Ningún azúcar es «sano» por ser natural", "La meta es necesitar menos dulzor"].map(c => `<li>${ico("check")}<span class="ns-cap">${esc(c)}</span></li>`).join("")}</ul>
    </div>`;

  /* ================= lluvia sobre el texto: la cuchara (1) y el bote de sacarina (2) =================
     El recipiente cruza el texto de izquierda a derecha y va soltando granos o pastillas, que caen hasta abajo. */
  const seeded = seed => { let s = seed; return () => (s = (s * 9301 + 49297) % 233280) / 233280; };
  const SPOON = `<svg class="az-tool az-spoon" viewBox="0 0 96 44">
      <path d="M2 10 L52 22" class="az-metal-h"/>
      <ellipse cx="70" cy="26" rx="22" ry="11" class="az-metal" transform="rotate(14 70 26)"/>
      <path d="M52 21 Q58 8 72 12 Q88 13 91 30 Q74 24 52 21Z" class="az-heap"/></svg>`;
  const BOTTLE = `<svg class="az-tool az-bottle" viewBox="0 0 48 64">
      <g transform="rotate(132 24 32)"><rect x="10" y="14" width="28" height="46" rx="7" class="az-pot"/><rect x="14" y="4" width="20" height="11" rx="3" class="az-cap"/>
      <rect x="10" y="28" width="28" height="18" class="az-pot-l"/><circle cx="24" cy="37" r="6" class="az-pot-pill"/><path d="M18 37h12" class="az-pot-line"/></g></svg>`;
  const rain = (kind, n, seed) => {
    const r = seeded(seed);
    const bits = Array.from({ length: n }, (_, i) => {
      const t = i / n;                                       /* momento del recorrido en que sale */
      const x = 4 + t * 90 + (r() - .5) * 6, floor = 93 + r() * 4, drift = (r() - .5) * 26, size = r();
      return `<i class="az-bit" style="--x:${x.toFixed(2)};--t:${t.toFixed(3)};--y:${floor.toFixed(1)};--dx:${drift.toFixed(1)}px;--s:${size.toFixed(2)}"></i>`;
    }).join("");
    return `<span class="az-rain az-rain-${kind}" aria-hidden="true">${bits}<span class="az-carry">${kind === "sugar" ? SPOON : BOTTLE}</span></span>`;
  };
  const RAIN = { riesgo: () => rain("sugar", 170, 7), edulcorantes: () => rain("pill", 38, 23) };

  /* 4 · la cuchara que vierte azúcar, al otro lado del bote de miel: hace un montón sobre el recuadro y rebosa un poco */
  const sugarPour = () => {
    const r = seeded(41);
    const grain = (cls, i, n) => `<i class="az-sg ${cls}" style="--t:${(i / n).toFixed(3)};--dx:${((r() - .5) * (cls ? .9 : 2.6)).toFixed(2)}rem;--s:${r().toFixed(2)};--j:${((r() - .5) * .35).toFixed(2)}rem"></i>`;
    return `${SPOON.replace("az-spoon", "az-spoon az-pourer")}
      <svg class="az-pile" viewBox="0 0 80 20"><path d="M2 19 Q18 17 28 9 Q40 -1 52 9 Q62 17 78 19Z"/></svg>
      ${Array.from({ length: 90 }, (_, i) => grain("", i, 90)).join("")}${Array.from({ length: 16 }, (_, i) => grain("az-spill", i, 16)).join("")}`;
  };

  /* el bote de miel «santo»: aro de ángel, resplandor y destellos */
  const spark = (x, y, k, i) => `<path class="az-spark" style="--i:${i}" d="M${x} ${y - k}Q${x} ${y} ${x + k} ${y}Q${x} ${y} ${x} ${y + k}Q${x} ${y} ${x - k} ${y}Q${x} ${y} ${x} ${y - k}Z"/>`;
  const angel = () => `<div class="az-angel" aria-hidden="true"><svg data-mv="az-angel" viewBox="0 0 160 136" focusable="false">
      <defs><radialGradient id="az-glow"><stop offset="0" stop-color="#FFD76A" stop-opacity=".6"/><stop offset=".6" stop-color="#FFD76A" stop-opacity=".24"/><stop offset="1" stop-color="#FFD76A" stop-opacity="0"/></radialGradient></defs>
      <circle class="az-shinebg" cx="80" cy="72" r="64" fill="url(#az-glow)"/>
      <path class="az-rays" d="M45 46L35 38M115 46l10-8M38 76H24M122 76h14M44 106l-10 8M116 106l10 8"/>
      <rect class="az-lid" x="62" y="46" width="36" height="12" rx="3"/>
      <path class="az-glass" d="M60 58h40c4 0 7 3 7 7v49c0 7-5 12-12 12H65c-7 0-12-5-12-12V65c0-4 3-7 7-7z"/>
      <path class="az-fill" d="M55 76h50v38c0 6-4 10-10 10H65c-6 0-10-4-10-10z"/>
      <rect class="az-label" x="61" y="86" width="38" height="24" rx="4"/><text x="80" y="102" text-anchor="middle">Miel</text>
      <path class="az-shine" d="M61 65v9"/>
      <g class="az-ring"><ellipse class="az-ring-o" cx="80" cy="27" rx="28" ry="8"/><ellipse class="az-ring-i" cx="80" cy="27" rx="28" ry="8"/></g>
      ${spark(30, 57, 8, 0)}${spark(131, 52, 10, 1)}${spark(126, 96, 6, 2)}${spark(33, 93, 5, 3)}
    </svg></div>`;
  const ART = { halo: angel };

  const RENDER = { riesgo: riskFig, edulcorantes: sweetFig, transicion: stepsFig, miel: honeyFig, halo: haloFig, naturales: natFig, final: finalFig };

  function html(slides) {
    const fmt = x => (window.academiaLabel ? window.academiaLabel.fmt(x) : "");
    return `<section class="lbl ns pr az" aria-roledescription="presentación" aria-label="¿Azúcar, edulcorantes o miel?" tabindex="-1">
      <div class="lbl-stage">
        ${slides.map((x, i) => {
          const fig = RENDER[x.id] ? RENDER[x.id]() : "";
          const note = x.note ? `<p class="ns-fine pr-note">${ico("info")}<span>${R(x.note)}</span></p>` : "";
          return `<div class="lbl-slide ns-slide pr-slide az-slide-${x.id}" data-slide="${x.id}" role="group" aria-roledescription="diapositiva" aria-label="${i + 1} de ${slides.length}"${fmt(x)}>
            <div class="lbl-copy"><p class="ns-eyebrow"><span>${String(i + 1).padStart(2, "0")}</span>${esc(String(x.name || "").split(" · ").pop())}</p><h2 class="lbl-h">${R(x.title)}</h2>${para(x.text)}${note}${ART[x.id] ? ART[x.id]() : ""}${RAIN[x.id] ? RAIN[x.id]() : ""}</div>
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

  function mount(root) {
    const base = window.academiaLabel.mount(root);
    const $ = q => root.querySelector(q), $$ = q => [...root.querySelectorAll(q)];
    const G = window.gsap, calm = () => !G || matchMedia("(prefers-reduced-motion: reduce)").matches;
    const MO = window.academiaMotion, EZ = MO ? MO.ease : { out: "power3.out" };
    const pop = el => { if (el && !calm()) G.fromTo(el, { y: 4, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: .3, ease: EZ.out, clearProps: "transform,opacity,visibility" }); };
    const press = (sel, v) => $$(sel).forEach(b => b.setAttribute("aria-pressed", String(b.dataset[Object.keys(b.dataset)[0]] === String(v))));
    const setP = el => el && el.style.setProperty("--p", ((el.value - el.min) / (el.max - el.min) * 100).toFixed(1) + "%");
    const say = (sel, t) => { const o = $(sel); if (o) { o.textContent = t; pop(o); } };

    function risk(k) { if (!$("[data-az-risk]")) return; press("[data-az-riskb]", k); say("[data-az-riskout]", RISK[k].t); }
    function sweet(k) { if (!$("[data-az-sw]")) return; press("[data-az-swb]", k); say("[data-az-swout]", SWEET[k].t); }
    function step(k) {
      if (!$("[data-az-st]")) return; press("[data-az-stb]", k);
      $$("[data-az-stb]").forEach((b, i) => b.classList.toggle("done", i < k));
      $("[data-az-stbar]").style.setProperty("--v", STEPS[k].d / 100);
      const w = $(".az-walker"), hop = w.firstElementChild; w.style.transform = `translate(${AT[k][0]}px, ${AT[k][1]}px)`;
      hop.classList.remove("go"); void w.getBoundingClientRect(); hop.classList.add("go");
      const o = $("[data-az-stout]"); o.dataset.k = k === STEPS.length - 1 ? "pos" : ""; say("[data-az-stout]", STEPS[k].t);
    }
    function honey(k) {
      const p = $("[data-az-hn]"); if (!p) return; const c = CMP[k]; p.dataset.on = k; press("[data-az-hnb]", k);
      c.rows.forEach(([g, kcal], i) => { $(`[data-az-hbar="${i}"]`).style.setProperty("--v", Math.min(1, g / c.max)); $(`[data-az-hval="${i}"]`).textContent = `${dec(g)} g de azúcar · ${kcal} kcal`; });
      say("[data-az-hnout]", c.t);
    }
    function halo(v) {
      const r = $('[data-az-range="halo"]'); if (!r) return; v = +v; setP(r);
      const g = honeyG(v), d = g - SUGAR_CUP;
      $("[data-az-mug]").style.setProperty("--h", Math.min(1, g / 14).toFixed(3));
      $("[data-az-hg]").textContent = dec(g) + " g"; $("[data-az-hn2]").textContent = `${dec(v)} cucharadita${v === 1 ? "" : "s"}`;
      const o = $("[data-az-haloout]"); o.dataset.k = Math.abs(d) <= 1 ? "0" : d > 0 ? "neg" : "pos";
      o.textContent = Math.abs(d) <= 1 ? "Casi el mismo azúcar en las dos tazas. Endulzar con miel no te ha ahorrado nada." : d > 0 ? "Con miel ya llevas más azúcar que con el azúcar de siempre." : "Con una cucharadita de miel sí hay algo menos de azúcar… si de verdad echas solo una.";
    }
    function nat(i) {
      if (!$("[data-az-nat]")) return; const b = $$("[data-az-natb]");
      b.forEach((x, k) => x.setAttribute("aria-pressed", String(k === i))); b[i].classList.add("seen");
      const all = b.every(x => x.classList.contains("seen"));
      say("[data-az-natout]", NAT[i].f + (all ? " Los seis son azúcar: ninguno es mejor por ser «natural»." : ""));
    }

    /* cuchara, bote de sacarina y miel: se vierten cada vez que se llega a su diapositiva */
    const pour = id => () => { const s = root.querySelector(".az-slide-" + id); if (!s) return; s.classList.remove("drawn"); void s.offsetWidth; requestAnimationFrame(() => s.classList.add("drawn")); };
    const ENTER = { riesgo: pour("riesgo"), edulcorantes: pour("edulcorantes"), miel: pour("miel"), halo: pour("halo") };
    const mo = new MutationObserver(ms => ms.forEach(m => { if (m.oldValue !== null && !m.target.hidden) (ENTER[m.target.dataset.slide] || (() => {}))(); }));
    $$(".lbl-slide").forEach(sl => mo.observe(sl, { attributes: true, attributeFilter: ["hidden"], attributeOldValue: true }));

    const onClick = e => {
      const t = e.target.closest("button"); if (!t || !root.contains(t)) return;
      const d = t.dataset;
      if (d.azRiskb !== undefined) risk(+d.azRiskb);
      else if (d.azSwb !== undefined) sweet(+d.azSwb);
      else if (d.azStb !== undefined) step(+d.azStb);
      else if (d.azHnb) honey(d.azHnb);
      else if (d.azNatb !== undefined) nat(+d.azNatb);
    };
    const onInput = e => { if (e.target.dataset && e.target.dataset.azRange === "halo") halo(e.target.value); };
    root.addEventListener("click", onClick);
    root.addEventListener("input", onInput);
    risk(0); sweet(0); step(0); honey("g100"); halo(1.5);
    if (calm()) $$(".lbl-slide").forEach(s => s.classList.add("drawn"));
    (base.whenSeen || (f => f()))(() => { const first = $$(".lbl-slide").find(x => !x.hidden); if (first && ENTER[first.dataset.slide]) ENTER[first.dataset.slide](); });

    return { go: base.go, dispose() { mo.disconnect(); root.removeEventListener("click", onClick); root.removeEventListener("input", onInput); base.dispose(); } };
  }

  window.academiaAzucar = { html, mount, DATA };
})();
