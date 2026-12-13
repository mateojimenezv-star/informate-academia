/* Recurso «¿Cuánta proteína necesitamos?» (bloque «prote»): diapositivas interactivas.
   Se usa dentro de la Academia (textos editables) y en proteina.html (textos por defecto).
   Reutiliza la navegación de etiquetado.js (window.academiaLabel) y las clases de etiquetado.css y nutriscore.css
   (lbl-h, lbl-text, lbl-copy, lbl-range, ns-eyebrow, ns-cap, ns-fine, ns-panel).
   window.academiaProte.html(slides) devuelve el marcado; mount(root) le da vida y devuelve { go, dispose }.
   Los textos (título, texto y nota de cada diapositiva) vienen de data.js (proteSlides).
   Aquí están, en un solo sitio, las cifras con su fuente (DATA) y los rótulos de las visualizaciones.
   Lo que es «Ejemplo ilustrativo» (formas de las curvas, puntos, repartos) no son datos: solo explica la idea. */
(() => {
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const R = t => window.academiaRich ? window.academiaRich.html(t) : esc(t);
  const para = t => window.academiaRich ? window.academiaRich.paras(t, "lbl-text") : esc(t).split(/\n+/).filter(Boolean).map(x => `<p class="lbl-text">${x}</p>`).join("");
  const dec = (v, d = 2) => v.toFixed(d).replace(".", ",");

  /* ================= datos (un solo sitio) =================
     Rand WM, Pellett PL, Young VR. Meta-analysis of nitrogen balance studies for estimating protein requirements in healthy adults.
       Am J Clin Nutr. 2003;77(1):109-127. doi:10.1093/ajcn/77.1.109 — 19 estudios, 235 personas, cada una con 3 o más ingestas de prueba.
       Mediana 105 mg N/kg/día (0,65 g de proteína) y percentil 97,5: 132 mg N/kg/día (0,83 g).
     Institute of Medicine. Dietary Reference Intakes for Energy, Carbohydrate, Fiber, Fat, Fatty Acids, Cholesterol, Protein and Amino Acids. 2005:
       EAR 0,66 g/kg/día, coeficiente de variación del 12,5 %, RDA = 0,66 × (1 + 2 × 0,125) ≈ 0,83 → 0,8 g/kg/día.
     WHO/FAO/UNU. Protein and amino acid requirements in human nutrition. WHO TRS 935. 2007: 0,66 y 0,83 g/kg/día.
     Jäger R, et al. ISSN position stand: protein and exercise. J Int Soc Sports Nutr. 2017;14:20 — 1,4-2,0 g/kg/día.
     Butterfield GE, Calloway DH. Physical activity improves protein utilization in young men. Br J Nutr. 1984;51(2):171-184.
     Mitchell CJ, et al. Acute post-exercise myofibrillar protein synthesis is not correlated with resistance training-induced
       muscle hypertrophy in young men. PLoS One. 2014;9(2):e89431. */
  const DATA = { ear: 0.66, rda: 0.83, cv: 0.125, studies: 19, people: 235, minIntakes: 3, issn: [1.4, 2.0], nf: 6.25 };
  const SRC = {
    rand: `Rand WM, Pellett PL, Young VR. <i>Am J Clin Nutr.</i> 2003;77(1):109-127. <a href="https://doi.org/10.1093/ajcn/77.1.109" target="_blank" rel="noopener">doi:10.1093/ajcn/77.1.109</a>`,
    who: `OMS/FAO/UNU. <i>Protein and amino acid requirements in human nutrition</i>. 2007. <a href="https://iris.who.int/handle/10665/43411" target="_blank" rel="noopener">WHO TRS 935</a>`,
    issn: `Jäger R, et al. <i>J Int Soc Sports Nutr.</i> 2017;14:20. <a href="https://doi.org/10.1186/s12970-017-0177-8" target="_blank" rel="noopener">doi:10.1186/s12970-017-0177-8</a>`,
    butter: `Butterfield GE, Calloway DH. <i>Br J Nutr.</i> 1984;51(2):171-184. <a href="https://doi.org/10.1079/bjn19840021" target="_blank" rel="noopener">doi:10.1079/bjn19840021</a>`,
    mitchell: `Mitchell CJ, et al. <i>PLoS One.</i> 2014;9(2):e89431. <a href="https://doi.org/10.1371/journal.pone.0089431" target="_blank" rel="noopener">doi:10.1371/journal.pone.0089431</a>`
  };
  const ex = '<span class="pr-ex ns-fine">Ejemplo ilustrativo</span>';
  const ICO = {
    in: '<path d="M12 4v12M6 10l6 6 6-6M5 20h14"/>',
    out: '<path d="M12 20V8M6 14l6-6 6 6M5 4h14"/>',
    check: '<path d="M6 12.5l4 4L18 8"/>',
    x: '<path d="M7 7l10 10M17 7L7 17"/>',
    info: '<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5M12 8h.01"/>',
    flame: '<path d="M12 3c1 3.5 5 5.5 5 10a5 5 0 0 1-10 0c0-2.4 1.2-3.9 2.4-5 .2 1.6.9 2.6 1.8 3 .2-3.2.4-5.6.8-8z"/>',
    brick: '<rect x="3.5" y="6" width="17" height="12" rx="1.5"/><path d="M3.5 12h17M9 6v6M15 12v6"/>'
  };
  const ico = (k, c = "") => `<svg class="pr-ico ${c}" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${ICO[k]}</svg>`;
  const ref = (...ks) => `<p class="ns-fine pr-ref">Fuente: ${ks.map(k => SRC[k]).join(" · ")}</p>`;

  /* número pseudoaleatorio con semilla y normal (Box-Muller): los puntos salen siempre iguales */
  function rnd(seed) { let s = seed; return () => (s = (s * 9301 + 49297) % 233280) / 233280; }
  function normals(n, seed) { const r = rnd(seed), out = []; while (out.length < n) { const u = Math.max(1e-6, r()), v = r(); out.push(Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v)); } return out; }

  /* ================= 1 · la cuenta del nitrógeno ================= */
  const OUT = 60; /* lo que sale (fijo), en unidades del ejemplo */
  const balanceFig = () => `<div class="ns-panel pr-panel" style="--tint:#8E1B4C" data-pr-bal>
      <p class="ns-cap pr-cap">Tu cuenta de nitrógeno en un día ${ex}</p>
      <div class="pr-acct">
        <div class="pr-col pr-col-in"><span class="ns-fine">${ico("in")}Entra</span><div class="pr-tank"><i data-pr-in></i></div><span class="ns-fine">Proteína que comes</span></div>
        <div class="pr-col pr-col-out"><span class="ns-fine">${ico("out")}Sale</span><div class="pr-tank"><i style="--h:${OUT / 100}"></i></div><span class="ns-fine">Orina, heces, piel y sudor</span></div>
      </div>
      <label class="pr-sl"><span class="ns-cap">Cuánta proteína entra</span>
        <input class="lbl-range" type="range" min="20" max="100" step="1" value="${OUT}" aria-label="Cuánta proteína entra (ejemplo)" data-pr-range="bal"></label>
      <p class="pr-out ns-cap" role="status" aria-live="polite" data-pr-balout></p>
      <p class="ns-fine">Para pasar de proteína a nitrógeno se divide entre ${dec(DATA.nf)}: la proteína tiene, de media, un 16 % de nitrógeno.</p>
    </div>`;

  /* ================= 2 · cómo se busca la cifra ================= */
  const C2 = { x0: 0.3, x1: 1.1, w: 320, h: 214, l: 14, r: 12, t: 14, b: 46 };
  const cx = x => C2.l + (x - C2.x0) / (C2.x1 - C2.x0) * (C2.w - C2.l - C2.r);
  const cy = y => C2.t + (1 - (y + 1) / 2) * (C2.h - C2.t - C2.b);   /* y de −1 a 1 (sin unidades: ejemplo) */
  const line = x => (x - DATA.ear) * 2.2;
  const PTS = [[0.4, -0.08], [0.55, 0.06], [0.7, -0.05], [0.85, 0.07], [1.0, -0.04]];
  const pointFig = () => `<div class="ns-panel pr-panel" style="--tint:#B5294E" data-pr-pt>
      <p class="ns-cap pr-cap">Balance según la proteína que se come ${ex}</p>
      <svg class="pr-chart" viewBox="0 0 ${C2.w} ${C2.h}" role="img" aria-label="Al subir la proteína, el balance pasa de negativo a positivo. Cruza el cero en 0,66 gramos por kilo.">
        <rect x="${C2.l}" y="${cy(1)}" width="${C2.w - C2.l - C2.r}" height="${cy(0) - cy(1)}" class="pr-zone-pos"/>
        <rect x="${C2.l}" y="${cy(0)}" width="${C2.w - C2.l - C2.r}" height="${cy(-1) - cy(0)}" class="pr-zone-neg"/>
        <text x="${C2.l + 6}" y="${cy(1) + 16}" class="pr-t pr-t-pos">Positivo</text>
        <text x="${C2.w - C2.r - 4}" y="${cy(-1) - 6}" text-anchor="end" class="pr-t pr-t-neg">Negativo</text>
        <path d="M${C2.l} ${cy(0)}H${C2.w - C2.r}" class="pr-zero"/>
        ${[0.4, 0.6, 0.8, 1.0].map(x => `<text x="${cx(x)}" y="${C2.h - 26}" text-anchor="middle" class="pr-t">${dec(x, 1)}</text>`).join("")}
        <text x="${(C2.l + C2.w - C2.r) / 2}" y="${C2.h - 4}" text-anchor="middle" class="pr-t">Proteína (g por kilo y día)</text>
        <path d="M${cx(0.32)} ${cy(line(0.32))}L${cx(1.08)} ${cy(line(1.08))}" class="pr-fit" pathLength="1"/>
        ${PTS.map(([x, d], i) => `<circle cx="${cx(x)}" cy="${cy(line(x) + d)}" r="4.5" class="pr-pt" style="--i:${i}"/>`).join("")}
        <g class="pr-ear"><path d="M${cx(DATA.ear)} ${cy(0)}V${C2.h - C2.b}" class="pr-ear-l"/><circle cx="${cx(DATA.ear)}" cy="${cy(0)}" r="6" class="pr-ear-d"/>
          <text x="${cx(DATA.ear) - 8}" y="${cy(0) - 12}" text-anchor="end" class="pr-t pr-t-b">${dec(DATA.ear)} g/kg</text></g>
        <g class="pr-cur" data-pr-cur><path d="M0 ${C2.t}V${C2.h - C2.b}" class="pr-cur-l"/><circle cx="0" cy="0" r="5.5" class="pr-cur-d" data-pr-curd/></g>
      </svg>
      <label class="pr-sl"><span class="ns-cap">Prueba otra cantidad <output data-pr-ptv></output></span>
        <input class="lbl-range" type="range" min="0.35" max="1.05" step="0.01" value="0.45" aria-label="Proteína en gramos por kilo y día" data-pr-range="pt"></label>
      <p class="pr-out ns-cap" role="status" aria-live="polite" data-pr-ptout></p>
    </div>`;

  /* ================= 3 · el metaanálisis de Rand ================= */
  const CRIT = [
    { t: "Energía suficiente y controlada", d: "Si falta energía, el cuerpo quema proteína como combustible y el balance sale peor de lo que es." },
    { t: "Tiempo de adaptación", d: "Al cambiar la proteína, el cuerpo tarda días en ajustarse. Medir antes da un balance engañoso." },
    { t: "Personas adultas y sanas", d: "Una enfermedad cambia el gasto de proteína. Se buscaba la necesidad de una persona sana." },
    { t: "Las mismas unidades", d: "Todo se pasó a miligramos de nitrógeno por kilo y día, para poder comparar estudios." }
  ];
  const randFig = () => `<div class="ns-panel pr-panel" style="--tint:#8E1B4C">
      <div class="pr-stats">
        <div><b class="pr-num">${DATA.studies}</b><span class="ns-fine">estudios</span></div>
        <div><b class="pr-num">${DATA.people}</b><span class="ns-fine">personas</span></div>
        <div><b class="pr-num">${DATA.minIntakes}+</b><span class="ns-fine">ingestas probadas en cada una</span></div>
      </div>
      <p class="ns-cap">Solo entraban los estudios que cumplían esto. Toca cada uno:</p>
      <div class="pr-crit" role="group" aria-label="Criterios de calidad">${CRIT.map((c, i) => `<button type="button" class="pr-chk" data-pr-crit="${i}" aria-pressed="false">${ico("check")}<span class="ns-cap">${esc(c.t)}</span></button>`).join("")}</div>
      <p class="pr-out ns-cap" role="status" aria-live="polite" data-pr-critout>Toca un criterio para ver por qué importa.</p>
      ${ref("rand")}
    </div>`;

  /* ================= 4 · separar el error de las diferencias reales ================= */
  const C4 = { x0: 0.2, x1: 1.12, w: 320, h: 150, l: 14, r: 14 };
  const sx = x => C4.l + (x - C4.x0) / (C4.x1 - C4.x0) * (C4.w - C4.l - C4.r);
  const Z = normals(46, 11), JY = normals(46, 29);
  const WIDE = 0.2; /* dispersión con el error de medida mezclado: ilustrativa */
  const noiseFig = () => `<div class="ns-panel pr-panel" style="--tint:#C4507F" data-pr-noise data-on="0">
      <div class="pr-seg" role="group" aria-label="Qué mirar">
        <button type="button" data-pr-noiseb="0" aria-pressed="true">Todo mezclado</button>
        <button type="button" data-pr-noiseb="1" aria-pressed="false">Sin el error de medida</button>
      </div>
      <svg class="pr-chart pr-strip" viewBox="0 0 ${C4.w} ${C4.h}" role="img" aria-label="Cada punto es la necesidad de una persona. Al quitar el error de medida, los puntos se juntan alrededor de 0,66.">
        <path d="M${C4.l} 108H${C4.w - C4.r}" class="pr-axis"/>
        ${[0.4, 0.66, 0.83, 1.0].map(x => `<path d="M${sx(x)} 104v8" class="pr-axis"/><text x="${sx(x)}" y="126" text-anchor="middle" class="pr-t${x === 0.66 || x === 0.83 ? " pr-t-b" : ""}">${dec(x, x === 0.4 || x === 1.0 ? 1 : 2)}</text>`).join("")}
        <text x="${C4.w / 2}" y="146" text-anchor="middle" class="pr-t">Necesidad de cada persona (g por kilo y día)</text>
        <path d="M${sx(DATA.rda)} 10V104" class="pr-band"/>
        ${Z.map((z, i) => { const x0 = sx(Math.max(C4.x0 + .02, Math.min(C4.x1 - .02, DATA.ear + z * WIDE))), x1 = sx(DATA.ear + z * DATA.ear * DATA.cv), y = 56 + JY[i] * 14; return `<circle cx="0" cy="${y.toFixed(1)}" r="4.2" class="pr-dot" style="--x0:${x0.toFixed(1)}px;--x1:${x1.toFixed(1)}px;--i:${i % 12}"/>`; }).join("")}
      </svg>
      <p class="pr-out ns-cap" role="status" aria-live="polite" data-pr-noiseout></p>
      <p class="ns-fine">${ex} Cada punto es una persona. La técnica se llama <b>partición de la varianza</b>.</p>
    </div>`;
  const NOISE = [
    "Con el error de medida mezclado, parece que unas personas necesitan el doble que otras.",
    "Sin el error, las diferencias reales entre personas son pequeñas: casi todas quedan por debajo de 0,83."
  ];

  /* ================= 5 · de 0,66 a 0,83 ================= */
  const C5 = { x0: 0.36, x1: 0.96, w: 320, h: 190, l: 14, r: 14, base: 140, top: 22 };
  const gx = x => C5.l + (x - C5.x0) / (C5.x1 - C5.x0) * (C5.w - C5.l - C5.r);
  const sd = DATA.ear * DATA.cv;
  const pdf = x => Math.exp(-0.5 * ((x - DATA.ear) / sd) ** 2);
  const gy = x => C5.base - pdf(x) * (C5.base - C5.top);
  const curve = (a, b, close) => { let d = ""; for (let x = a; x <= b + 1e-9; x += 0.005) d += (d ? "L" : "M") + gx(x).toFixed(1) + " " + gy(x).toFixed(1); return close ? `${d}L${gx(b).toFixed(1)} ${C5.base}L${gx(a).toFixed(1)} ${C5.base}Z` : d; };
  const rdaFig = () => `<div class="ns-panel pr-panel" style="--tint:#8E1B4C" data-pr-rda data-on="ear">
      <div class="pr-seg" role="group" aria-label="Qué cifra mirar">
        <button type="button" data-pr-rdab="ear" aria-pressed="true">Necesidad media</button>
        <button type="button" data-pr-rdab="rda" aria-pressed="false">Recomendación</button>
      </div>
      <svg class="pr-chart" viewBox="0 0 ${C5.w} ${C5.h}" role="img" aria-label="Curva de las necesidades de las personas. La mitad necesita menos de 0,66 gramos por kilo. El 97,5 % necesita menos de 0,83.">
        <path d="${curve(C5.x0, DATA.rda, true)}" class="pr-area pr-area-rda"/>
        <path d="${curve(C5.x0, DATA.ear, true)}" class="pr-area pr-area-ear"/>
        <path d="${curve(C5.x0, C5.x1)}" class="pr-curve"/>
        <path d="M${C5.l} ${C5.base}H${C5.w - C5.r}" class="pr-axis"/>
        <g class="pr-mk pr-mk-ear"><path d="M${gx(DATA.ear)} ${C5.top - 6}V${C5.base}" /><text x="${gx(DATA.ear)}" y="${C5.top - 10}" text-anchor="middle" class="pr-t pr-t-b">${dec(DATA.ear)}</text></g>
        <g class="pr-mk pr-mk-rda"><path d="M${gx(DATA.rda)} ${gy(DATA.rda) - 30}V${C5.base}" /><text x="${gx(DATA.rda)}" y="${gy(DATA.rda) - 34}" text-anchor="middle" class="pr-t pr-t-b">${dec(DATA.rda)}</text></g>
        ${[0.5, 0.66, 0.83].map(x => `<text x="${gx(x)}" y="${C5.base + 16}" text-anchor="middle" class="pr-t">${dec(x, 2)}</text>`).join("")}
        <text x="${C5.w / 2}" y="${C5.h - 4}" text-anchor="middle" class="pr-t">Necesidad de proteína (g por kilo y día)</text>
      </svg>
      <p class="pr-out ns-cap" role="status" aria-live="polite" data-pr-rdaout></p>
      <p class="pr-calc ns-cap"><span>${dec(DATA.ear)}</span> × (1 + 2 × ${dec(DATA.cv, 3)}) = <span>${dec(DATA.ear, 2)} × 1,25</span> ≈ <b>${dec(DATA.rda)}</b> g/kg</p>
      ${ref("rand", "who")}
    </div>`;
  const RDA = {
    ear: "La mitad de las personas necesita menos de 0,66 g por kilo y la otra mitad, más. Es la necesidad media (EAR).",
    rda: "Se suman dos desviaciones (2 × 12,5 %). Con 0,83 g por kilo quedan cubiertas unas 97 o 98 de cada 100 personas sanas (RDA)."
  };

  /* ================= 6 · la energía manda ================= */
  const ENERGY = [
    { k: "low", b: "Faltan calorías", fuel: 0.6, build: 0.4, out: "Parte de la proteína se quema como combustible. El balance baja aunque comas la misma proteína." },
    { k: "ok", b: "Calorías suficientes", fuel: 0.3, build: 0.7, out: "Con energía suficiente, sobre todo con hidratos de carbono, la proteína se reserva para construir y reparar." },
    { k: "ex", b: "Entrenas y comes más", fuel: 0.22, build: 0.78, out: "Si entrenas y subes las calorías para cubrir el gasto, el balance mejora sin subir la proteína (Butterfield y Calloway, 1984)." }
  ];
  const energyFig = () => `<div class="ns-panel pr-panel" style="--tint:#2F8F5B" data-pr-en data-on="0">
      <div class="pr-seg pr-seg3" role="group" aria-label="Cuánta energía comes">${ENERGY.map((e, i) => `<button type="button" data-pr-enb="${i}" aria-pressed="${i === 0}">${esc(e.b)}</button>`).join("")}</div>
      <p class="ns-cap">La misma proteína, distinto destino ${ex}</p>
      <div class="pr-split">
        <div class="pr-dest pr-dest-fuel"><span class="ns-cap">${ico("flame")}Combustible</span><div class="pr-bar"><i data-pr-fuel></i></div></div>
        <div class="pr-dest pr-dest-build"><span class="ns-cap">${ico("brick")}Construir y reparar</span><div class="pr-bar"><i data-pr-build></i></div></div>
      </div>
      <p class="pr-out ns-cap" role="status" aria-live="polite" data-pr-enout></p>
      ${ref("butter")}
    </div>`;

  /* ================= 7 · ¿y si entreno? ================= */
  const C7 = { x0: 0, x1: 2.2, w: 320, h: 120, l: 14, r: 14 };
  const kx = x => C7.l + (x - C7.x0) / (C7.x1 - C7.x0) * (C7.w - C7.l - C7.r);
  const SPORT = [
    { b: "Por qué piden más", t: "Se basan en estudios con deportistas que miden el balance pocos días después de cambiar la proteína, o en la síntesis de proteína justo después de entrenar." },
    { b: "Qué se corrige", t: "Si se deja tiempo para que el cuerpo se adapte y se come la energía suficiente, el balance se equilibra con cantidades cercanas a 0,8 g por kilo." }
  ];
  const sportFig = () => `<div class="ns-panel pr-panel" style="--tint:#B5294E" data-pr-sp>
      <svg class="pr-chart" viewBox="0 0 ${C7.w} ${C7.h}" role="img" aria-label="Escala de gramos por kilo: la recomendación oficial es 0,83; la ISSN propone de 1,4 a 2,0 para deportistas.">
        <path d="M${C7.l} 70H${C7.w - C7.r}" class="pr-axis"/>
        ${[0, 0.5, 1, 1.5, 2].map(x => `<path d="M${kx(x)} 66v8" class="pr-axis"/><text x="${kx(x)}" y="90" text-anchor="middle" class="pr-t">${dec(x, 1)}</text>`).join("")}
        <rect x="${kx(DATA.issn[0])}" y="44" width="${kx(DATA.issn[1]) - kx(DATA.issn[0])}" height="20" rx="6" class="pr-issn"/>
        <text x="${(kx(DATA.issn[0]) + kx(DATA.issn[1])) / 2}" y="36" text-anchor="middle" class="pr-t pr-t-b">ISSN: ${dec(DATA.issn[0], 1)}–${dec(DATA.issn[1], 1)}</text>
        <path d="M${kx(DATA.rda)} 40V70" class="pr-rda-l"/><circle cx="${kx(DATA.rda)}" cy="70" r="6" class="pr-ear-d"/>
        <text x="${kx(DATA.rda)}" y="32" text-anchor="middle" class="pr-t pr-t-b">RDA: ${dec(DATA.rda)}</text>
        <text x="${C7.w / 2}" y="114" text-anchor="middle" class="pr-t">Proteína (g por kilo y día)</text>
      </svg>
      <div class="pr-seg" role="group" aria-label="Qué ver">${SPORT.map((s, i) => `<button type="button" data-pr-spb="${i}" aria-pressed="${i === 0}">${esc(s.b)}</button>`).join("")}</div>
      <p class="pr-out ns-cap" role="status" aria-live="polite" data-pr-spout></p>
      ${ref("issn")}
    </div>`;

  /* ================= 8 · la falacia ================= */
  const LOGIC = [
    { b: "España y Europa", p: "Si eres español, eres europeo.", o: "Eres europeo.", c: "Luego eres español.", why: "No: podrías ser francés o italiano. Ser europeo no te hace español." },
    { b: "Proteína y músculo", p: "Si ganas músculo, es que fabricas más proteína muscular de la que pierdes.", o: "Tras comer mucha proteína, fabricas más proteína muscular.", c: "Luego, cuanta más proteína, más músculo.", why: "Tampoco: la síntesis sube unas horas, pero eso no predice cuánto músculo ganarás. Hace falta entrenar y comer suficiente; pasado cierto punto, más proteína no suma." }
  ];
  const logicFig = () => `<div class="ns-panel pr-panel" style="--tint:#8E1B4C" data-pr-lg data-k="0" data-shown="0">
      <div class="pr-seg" role="group" aria-label="Ejemplo">${LOGIC.map((l, i) => `<button type="button" data-pr-lgb="${i}" aria-pressed="${i === 0}">${esc(l.b)}</button>`).join("")}</div>
      <ol class="pr-syl">
        <li><span class="pr-tag ns-fine">Regla</span><span class="ns-cap" data-pr-lp></span></li>
        <li><span class="pr-tag ns-fine">Observas</span><span class="ns-cap" data-pr-lo></span></li>
        <li class="pr-syl-c"><span class="pr-tag ns-fine">Concluyes</span><span class="ns-cap" data-pr-lc></span></li>
      </ol>
      <button type="button" class="lbl-btn solid pr-check" data-pr-lgcheck>¿Es correcto?</button>
      <p class="pr-out pr-wrong ns-cap" role="status" aria-live="polite" data-pr-lgout></p>
      <p class="ns-fine">Se llama <b>afirmar el consecuente</b>: «si A, entonces B» no permite concluir «si B, entonces A».</p>
      ${ref("mitchell")}
    </div>`;

  /* ================= 9 · en definitiva ================= */
  const COND = ["Eres una persona adulta y sana", "Comes la energía que gastas", "Tu proteína es variada y de calidad"];
  const finalFig = () => `<div class="ns-panel pr-panel" style="--tint:#2F8F5B" data-pr-fin>
      ${A().found ? A().found("0,8", "g por kilo y día") : ""}
      <label class="pr-sl"><span class="ns-cap">Tu peso <output data-pr-kg>70 kg</output></span>
        <input class="lbl-range" type="range" min="40" max="130" step="1" value="70" aria-label="Peso en kilos" data-pr-range="kg"></label>
      <div class="pr-stats pr-stats2">
        <div><b class="pr-num" data-pr-g83></b><span class="ns-fine">al día con ${dec(DATA.rda)} g/kg: cubre a casi todas las personas</span></div>
        <div><b class="pr-num pr-num-soft" data-pr-g66></b><span class="ns-fine">al día con ${dec(DATA.ear)} g/kg: la necesidad media</span></div>
      </div>
      <ul class="pr-cond">${COND.map(c => `<li>${ico("check")}<span class="ns-cap">${esc(c)}</span></li>`).join("")}</ul>
      <p class="ns-fine">Si tienes una enfermedad, estás embarazada o eres mayor, la cifra cambia: lo vemos en tu planificación.</p>
    </div>`;

  /* dibujos animados (proteina-arte.js): en la columna del texto, salvo el de la 9, que va en el panel */
  const A = () => window.academiaProteArte || {};
  const ART = { balance: "note", ruido: "think", energia: "flame", falacia: "sit" };

  const RENDER = { balance: balanceFig, punto: pointFig, rand: randFig, ruido: noiseFig, cifra: rdaFig, energia: energyFig, deporte: sportFig, falacia: logicFig, final: finalFig };

  function html(slides) {
    const fmt = x => (window.academiaLabel ? window.academiaLabel.fmt(x) : "");
    return `<section class="lbl ns pr" aria-roledescription="presentación" aria-label="¿Cuánta proteína necesitamos?" tabindex="-1">
      <div class="lbl-stage">
        ${slides.map((x, i) => {
          const fig = RENDER[x.id] ? RENDER[x.id]() : "";
          const note = x.note ? `<p class="ns-fine pr-note">${ico("info")}<span>${R(x.note)}</span></p>` : "";
          return `<div class="lbl-slide ns-slide pr-slide pr-slide-${x.id}" data-slide="${x.id}" role="group" aria-roledescription="diapositiva" aria-label="${i + 1} de ${slides.length}"${fmt(x)}>
            <div class="lbl-copy"><p class="ns-eyebrow"><span>${String(i + 1).padStart(2, "0")}</span>${esc(String(x.name || "").split(" · ").pop())}</p><h2 class="lbl-h">${R(x.title)}</h2>${para(x.text)}${note}${ART[x.id] ? A()[ART[x.id]] || "" : ""}</div>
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

    /* 1 · la cuenta */
    function bal(v) {
      const r = $('[data-pr-range="bal"]'); if (!r) return; v = +v; setP(r);
      $("[data-pr-in]").style.setProperty("--h", v / 100);
      const d = v - OUT, o = $("[data-pr-balout]");
      o.dataset.k = Math.abs(d) <= 3 ? "0" : d > 0 ? "pos" : "neg";
      o.textContent = Math.abs(d) <= 3 ? "Balance cero: entra lo mismo que sale. Tu proteína corporal se mantiene." : d > 0 ? "Balance positivo: entra más de lo que sale. El cuerpo retiene proteína (crecer, embarazo, recuperarse)." : "Balance negativo: sale más de lo que entra. El cuerpo pierde proteína propia.";
    }
    /* 2 · el punto de equilibrio */
    function pt(v) {
      const r = $('[data-pr-range="pt"]'); if (!r) return; v = +v; setP(r);
      const y = line(v), g = $("[data-pr-cur]");
      g.setAttribute("transform", `translate(${cx(v).toFixed(1)} 0)`); $("[data-pr-curd]").setAttribute("cy", cy(y).toFixed(1));
      $("[data-pr-ptv]").textContent = dec(v) + " g/kg";
      const o = $("[data-pr-ptout]"); o.dataset.k = Math.abs(v - DATA.ear) < 0.02 ? "0" : y > 0 ? "pos" : "neg";
      o.textContent = Math.abs(v - DATA.ear) < 0.02 ? "Aquí entra lo mismo que sale: es la necesidad de la persona media." : y > 0 ? "Por encima del equilibrio: el balance es positivo." : "Por debajo del equilibrio: el balance es negativo.";
    }
    /* 3 · criterios */
    function crit(i) {
      const b = $$("[data-pr-crit]"), on = b[i].getAttribute("aria-pressed") !== "true";
      b.forEach((x, k) => { if (k === i) x.setAttribute("aria-pressed", String(on)); });
      b[i].classList.add("seen");
      const o = $("[data-pr-critout]"); o.textContent = on ? CRIT[i].d : "Toca un criterio para ver por qué importa."; pop(o);
    }
    /* 4 · ruido */
    function noise(k) { const p = $("[data-pr-noise]"); if (!p) return; p.dataset.on = k; press("[data-pr-noiseb]", k); const o = $("[data-pr-noiseout]"); o.textContent = NOISE[k]; pop(o); }
    /* 5 · EAR y RDA */
    function rda(k) { const p = $("[data-pr-rda]"); if (!p) return; p.dataset.on = k; press("[data-pr-rdab]", k); const o = $("[data-pr-rdaout]"); o.textContent = RDA[k]; pop(o); }
    /* 6 · energía */
    function energy(k) {
      const p = $("[data-pr-en]"); if (!p) return; p.dataset.on = k; press("[data-pr-enb]", k);
      const e = ENERGY[k]; const art = $(".pr-energy-art"); if (art) art.dataset.on = k;
      $("[data-pr-fuel]").style.setProperty("--v", e.fuel); $("[data-pr-build]").style.setProperty("--v", e.build);
      const o = $("[data-pr-enout]"); o.textContent = e.out; pop(o);
    }
    /* 7 · deporte */
    function sport(k) { if (!$("[data-pr-sp]")) return; press("[data-pr-spb]", k); const o = $("[data-pr-spout]"); o.textContent = SPORT[k].t; pop(o); }
    /* 8 · falacia */
    function logic(k) {
      const p = $("[data-pr-lg]"); if (!p) return; const l = LOGIC[k];
      p.dataset.k = k; p.dataset.shown = "0"; press("[data-pr-lgb]", k);
      $("[data-pr-lp]").textContent = l.p; $("[data-pr-lo]").textContent = l.o; $("[data-pr-lc]").textContent = l.c; $("[data-pr-lgout]").textContent = "";
    }
    function logicCheck() { const p = $("[data-pr-lg]"); p.dataset.shown = "1"; const o = $("[data-pr-lgout]"); o.innerHTML = ico("x") + `<span>${esc(LOGIC[+p.dataset.k].why)}</span>`; pop(o); }
    /* 9 · calculadora */
    function kg(v) {
      const r = $('[data-pr-range="kg"]'); if (!r) return; v = +v; setP(r);
      $("[data-pr-kg]").textContent = v + " kg";
      $("[data-pr-g83]").textContent = Math.round(v * DATA.rda) + " g"; $("[data-pr-g66]").textContent = Math.round(v * DATA.ear) + " g";
    }

    /* 7 · carril sobre la línea de los botones: va dentro de la barra para pisar siempre esa línea, aunque la barra se quede fija */
    let lane = null; const sp = root.querySelector(".pr-slide-deporte");
    if (sp && A().lane) { const t = document.createElement("template"); t.innerHTML = A().lane; lane = t.content.firstChild; root.querySelector(".lbl-bar").append(lane); }
    function syncLane() { if (lane && lane.hidden !== sp.hidden) { lane.hidden = sp.hidden; } }
    /* 9 · el «0,8» del título, encendido (el título se puede editar: se busca en el texto) */
    const h = root.querySelector(".pr-slide-final .lbl-h");
    if (h) { const w = document.createTreeWalker(h, NodeFilter.SHOW_TEXT); let n; while ((n = w.nextNode())) { const i = n.data.indexOf("0,8"); if (i < 0) continue; const m = n.splitText(i); m.splitText(3); const s = document.createElement("span"); s.className = "pr-glow"; m.replaceWith(s); s.append(m); break; } }

    const ENTER = {
      punto: () => { root.querySelector(".pr-slide-punto").classList.remove("drawn"); requestAnimationFrame(() => root.querySelector(".pr-slide-punto").classList.add("drawn")); },
      ruido: () => { noise(0); setTimeout(() => { if ($("[data-pr-noise]").dataset.on === "0") noise(1); }, calm() ? 0 : 1400); }
    };
    const mo = new MutationObserver(ms => { syncLane(); ms.forEach(m => { if (m.oldValue !== null && !m.target.hidden) (ENTER[m.target.dataset.slide] || (() => {}))(); }); });
    $$(".lbl-slide").forEach(sl => mo.observe(sl, { attributes: true, attributeFilter: ["hidden"], attributeOldValue: true }));

    const onClick = e => {
      const t = e.target.closest("button"); if (!t || !root.contains(t)) return;
      const d = t.dataset;
      if (d.prCrit !== undefined) crit(+d.prCrit);
      else if (d.prNoiseb !== undefined) noise(+d.prNoiseb);
      else if (d.prRdab) rda(d.prRdab);
      else if (d.prEnb !== undefined) energy(+d.prEnb);
      else if (d.prSpb !== undefined) sport(+d.prSpb);
      else if (d.prLgb !== undefined) logic(+d.prLgb);
      else if ("prLgcheck" in d) logicCheck();
    };
    const FN = { bal, pt, kg };
    const onInput = e => { const k = e.target.dataset && e.target.dataset.prRange; if (FN[k]) FN[k](e.target.value); };
    root.addEventListener("click", onClick);
    root.addEventListener("input", onInput);
    syncLane();
    bal(OUT - 25); const rb = $('[data-pr-range="bal"]'); if (rb) { rb.value = OUT - 25; bal(rb.value); }
    pt(0.45); noise(0); rda("ear"); energy(0); sport(0); logic(0); kg(70);
    root.querySelectorAll(".pr-slide").forEach(s => { if (calm()) s.classList.add("drawn"); });
    (base.whenSeen || (f => f()))(() => { const first = $$(".lbl-slide").find(x => !x.hidden); if (first && ENTER[first.dataset.slide]) ENTER[first.dataset.slide](); });

    return { go: base.go, dispose() { mo.disconnect(); if (lane) lane.remove(); root.removeEventListener("click", onClick); root.removeEventListener("input", onInput); base.dispose(); } };
  }

  window.academiaProte = { html, mount, DATA };
})();
