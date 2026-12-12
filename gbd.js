/* Recurso «¿Cuánta gente muere en España por lo que come?» (bloque «gbd»): 8 diapositivas que se pasan con Anterior y Siguiente.
   Algunas llevan un efecto dentro: la diapositiva se queda quieta (position: sticky) y el scroll la va moviendo (GSAP ScrollTrigger).
   Se usa dentro de la Academia (textos editables) y en gbd.html (textos por defecto).
   window.academiaGbd: html(slides) devuelve el marcado; mount(root) le da vida y devuelve { go, dispose }; editor(...) encuadra el cuadro de texto.
   Los textos vienen de data.js (gbdSlides). Aquí están las cifras (DATA) y los gráficos.

     1 porque    los cuatro recursos anteriores, con sus imágenes     5 falta      SCALE REVEAL: la foto crece, salen las cifras y la nevera se abre
     2 cifra     cuenta y 100 puntos, en apaisado                     6 sexos      STACKED CARDS: las tarjetas se apilan
     3 metodo    TEXT HIGHLIGHT: se ilumina palabra a palabra         7 tendencia  de 1990 a 2023, paso a paso
     4 ranking   PIN AND SCRUB: las barras se dibujan                 8 final      IMAGE SEQUENCE: 54 fotogramas del plato 3D (assets/gbd/plato)
   Con «reducir movimiento» (o sin ScrollTrigger) no hay efectos: cada diapositiva sale ya completa.

   FUENTE: López-Gil JF, López-Moreno M, et al. National trends in diet-related mortality and disability-adjusted life years in Spain,
   1990–2023: the Global Burden of Disease Study 2023. Int J Food Sci Nutr. 2026;77(7-8):659-674. doi:10.1080/09637486.2026.2763604
   Adultos de 25 años o más. src: "a" = figura en el resumen del artículo; "b" = sale del artículo divulgativo
   «Alimentación y salud en España: tres décadas de cambios y sus consecuencias», que aportó Mateo (no se han visto las tablas del artículo). */
(() => {
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const R = t => window.academiaRich ? window.academiaRich.html(t) : esc(t);
  const para = t => window.academiaRich ? window.academiaRich.paras(t, "lbl-text") : esc(t).split(/\n+/).filter(Boolean).map(x => `<p class="lbl-text">${x}</p>`).join("");
  const fN = v => Math.round(v).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");           /* 36954 → 36.954 */
  const fD = (v, d = 1) => v.toFixed(d).replace(".", ",");                                    /* 63.4 → 63,4 */
  const DOI = "https://doi.org/10.1080/09637486.2026.2763604";

  /* ================= datos (un solo sitio) ================= */
  const DATA = {
    muertes: 36954, pct: 9.4,                                                   /* (a) */
    cardio: 20460, cardioAvad: 374626, avad: 800138,                             /* cardio (b) · AVAD totales (a) */
    /* grupos de enfermedades, de mayor a menor carga (b) */
    enfermedades: ["Cardiovasculares", "Cáncer", "Diabetes tipo 2", "Enfermedad renal crónica"],
    /* los cinco factores con más muertes atribuidas en 2023. avad = % de los AVAD atribuidos a la dieta (b).
       c: poco = se come menos de lo debido; mucho = se come de más */
    riesgos: [
      { n: "Pocos cereales integrales", t: "comer pocos cereales integrales", c: "poco", d: 10365, avad: 28, src: "a" },
      { n: "Mucha carne roja", t: "comer mucha carne roja", c: "mucho", d: 6293, avad: 20.1, src: "a" },
      { n: "Pocas verduras", t: "comer pocas verduras", c: "poco", d: 5442, avad: 10.4, src: "b" },
      { n: "Mucha carne procesada", t: "comer mucha carne procesada", c: "mucho", d: 4931, avad: 18.9, src: "a" },
      { n: "Pocas frutas", t: "comer pocas frutas", c: "poco", d: 4650, avad: 10.3, src: "b" }
    ],
    /* ingesta media por persona y día (b); las cuatro, por debajo del mínimo de referencia del GBD 2023 */
    ingesta: [["Fruta", "186 g"], ["Verdura", "168 g"], ["Fibra", "15,5 g"], ["Frutos secos y semillas", "5,85 g"]],
    bajo16: ["Cereales integrales", "Legumbres"],                               /* menos del 16 % de la referencia (b) */
    /* tarjetas: [alimento, hombres, mujeres, decimales], en g al día (b). La frase es la resta de las dos cifras. */
    tarjetas: [
      { k: "carne", t: "Los hombres comen 25 g más de carne roja al día", f: [["Carne roja", 70.7, 45.4, 1], ["Carne procesada", 24.3, 20.7, 1]] },
      { k: "bebida", t: "Y beben 57 g más de bebidas azucaradas", f: [["Bebidas azucaradas", 202.2, 145.2, 1]] },
      { k: "sodio", t: "También toman 1 g más de sodio", f: [["Sodio", 3.93, 2.92, 2]] },
      { k: "fruta", t: "Las mujeres comen 40 g más de fruta. En verdura, casi empatan", f: [["Fruta", 165.6, 205.8, 1], ["Verdura", 169.7, 165.2, 1]] },
      { k: "edad", t: "La edad también cuenta", edad: [["De 25 a 34 años", "Son quienes más carne roja, carne procesada y bebidas azucaradas consumen."], ["Los mayores", "Toman más leche, cereales integrales y fibra."]] }
    ],
    tasa: [63.4, 30.4], cuenta: [33892, 36954],                                 /* 1990 y 2023 (b) */
    /* de 1990 a 2023: [rótulo, desde, hasta, tipo]. 7.807 y 22.736 son del estudio (b); −27.481 está calculado: 33.892 + 7.807 + 22.736 − 36.954 */
    pasos: [["Muertes en 1990", 0, 33892, "ini"], ["Somos más", 33892, 41699, "sube"], ["Somos más mayores", 41699, 64435, "sube"], ["Menos riesgo a cada edad", 64435, 36954, "baja"], ["Muertes en 2023", 0, 36954, "fin"]],
    tope: 66000
  };
  /* la secuencia del plato: cuándo entra cada grupo (0 a 1 del recorrido) */
  const SEQ = { n: 54, w: 840, h: 700, src: i => `assets/gbd/plato/${String(i).padStart(2, "0")}.webp` };
  /* la nevera que se abre: 44 fotogramas 3D (assets/gbd/nevera). labels = dónde queda cada balda en el último, en % del fotograma */
  const FRIDGE = { n: 44, w: 1000, h: 860, labels: [[.3231, .118], [.3226, .249], [.3222, .3806], [.3218, .5129], [.3213, .6417]], src: i => `assets/gbd/nevera/${String(i).padStart(2, "0")}.webp` };
  const PASOS = [[.1, "Medio plato", "Verduras y frutas"], [.36, "Un cuarto", "Cereales integrales"], [.58, "Un cuarto", "Proteína saludable, mejor de legumbres"], [.8, "Al lado", "Agua y aceite de oliva"]];

  /* ================= iconos, imágenes y piezas comunes ================= */
  const ICO = {
    tag: '<rect x="5" y="3.5" width="14" height="17" rx="2"/><path d="M8.5 8h7M8.5 11.5h7M8.5 15h4"/>',
    nutri: '<rect x="3" y="8" width="18" height="8" rx="4"/><path d="M9 8v8M15 8v8"/>',
    scale: '<path d="M12 3v18M5 7h14M7 7l-3 7a3.5 3.5 0 0 0 6 0zM17 7l-3 7a3.5 3.5 0 0 0 6 0z"/>',
    pack: '<path d="M7.5 3.5h9l1 3.5v12.5a1.5 1.5 0 0 1-1.5 1.5H8a1.5 1.5 0 0 1-1.5-1.5V7z"/><path d="M6.5 7h11M9.5 11h5M9.5 14.5h5M9.5 18h3"/>',
    people: '<circle cx="9" cy="8.5" r="3"/><path d="M3.5 19c0-3.3 2.4-5.5 5.5-5.5s5.5 2.2 5.5 5.5"/><circle cx="17" cy="9.5" r="2.4"/><path d="M16 14c2.8 0 4.5 1.9 4.5 4.6"/>',
    check: '<path d="M6 12.5l4 4L18 8"/>',
    down: '<path d="M12 4v15M6 13l6 6 6-6"/>', right: '<path d="M5 12h14M13 6l6 6-6 6"/>', info: '<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5M12 8h.01"/>'
  };
  const ico = (k, c = "") => `<svg class="gb-ico ${c}" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${ICO[k]}</svg>`;
  const up = k => (window.academiaUltra ? window.academiaUltra.art(k) : "");                       /* ilustraciones de Ultraprocesados */
  const dc = k => (window.academiaDecide && window.academiaDecide.art ? window.academiaDecide.art(k) : "");  /* filete y lentejas de Toma de decisiones */
  const food = (k, alt = "") => `<img class="gb-food-i" src="assets/gbd/alimentos/${k}.webp" alt="${alt}" draggable="false">`;
  const ref = () => `<p class="ns-fine gb-ref">Estudio: <a href="${DOI}" target="_blank" rel="noopener">López-Gil JF, López-Moreno M, et al. Int J Food Sci Nutr. 2026;77(7-8):659-674</a></p>`;
  const note = s => (s.note ? `<p class="ns-fine gb-note">${ico("info")}<span>${R(s.note)}</span></p>` : "");

  /* lo que ya has visto: los cuatro recursos anteriores */
  const CHAIN = [["tag", "Etiquetado", "Leer lo que compras"], ["nutri", "Nutri-Score", "Una pista, no la respuesta"], ["scale", "Decisiones", "Lo pequeño, repetido, pesa"], ["pack", "Ultraprocesados", "Qué lugar ocupan en el plato"]];
  /* figuritas: una población de 10 personas, una teñida (casi 1 de cada 10, como en la diapositiva 2) */
  const PERSON = '<svg viewBox="0 0 12 22" aria-hidden="true" focusable="false"><circle cx="6" cy="4" r="3.2"/><path d="M1.2 21v-7.4C1.2 10.4 3.3 8.6 6 8.6s4.8 1.8 4.8 5V21z"/></svg>';
  /* ilustraciones pequeñas de las tarjetas de la 6 (salero y edades; el resto, de Toma de decisiones, Ultraprocesados y los alimentos 3D) */
  const SALERO = '<svg class="gb-art" viewBox="0 0 64 64" aria-hidden="true" focusable="false"><ellipse cx="32" cy="59" rx="15" ry="2.6" fill="#000" fill-opacity=".14"/><path d="M19 25h26l-3 31a3 3 0 0 1-3 2.6H25a3 3 0 0 1-3-2.6z" fill="#E9F0F2" fill-opacity=".9"/><path d="M21.6 40h20.8l-1.6 16a2 2 0 0 1-2 1.8H25.2a2 2 0 0 1-2-1.8z" fill="#FFFFFF"/><path d="M40 25h5l-3 31a3 3 0 0 1-3 2.6h-2.2c1.6-.5 2.2-1.6 2.4-3z" fill="#000" fill-opacity=".1"/><path d="M19 25h26l-3 31a3 3 0 0 1-3 2.6H25a3 3 0 0 1-3-2.6z" fill="none" stroke="#B9C6CB" stroke-width="1.2"/><path d="M18 26c0-9 6.3-15 14-15s14 6 14 15z" fill="#C9CED2"/><path d="M36 12.3c5.4 1.6 9.4 6.5 10 13.7h-5c-.3-6.6-2.4-11-5-13.7z" fill="#000" fill-opacity=".12"/>' + [[26, 17], [32, 15.5], [38, 17], [29, 21], [35, 21]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.3" fill="#6E767B"/>`).join("") + '<path d="M23 30l1.6 20" stroke="#fff" stroke-width="2.2" stroke-linecap="round" fill="none"/>' + [[16, 52], [12, 57], [49, 55], [52, 50]].map(([x, y]) => `<rect x="${x}" y="${y}" width="2.2" height="2.2" rx=".4" fill="#fff" stroke="#C9D3D7" stroke-width=".5"/>`).join("") + '</svg>';
  const EDADES = '<svg class="gb-art" viewBox="0 0 96 64" aria-hidden="true" focusable="false"><ellipse cx="48" cy="60" rx="40" ry="2.6" fill="#000" fill-opacity=".12"/>' + [[22, 1, "#8E1B4C"], [48, .86, "#B8456F"], [74, .74, "#D98BA8"]].map(([x, k, c]) => `<g transform="translate(${x} 59) scale(${k}) translate(-11 -56)"><circle cx="11" cy="9" r="7.5" fill="${c}"/><path d="M0 56V31C0 23 4.8 18.5 11 18.5S22 23 22 31v25z" fill="${c}"/><path d="M4 30c.6-4 3-6.6 6-7.4" stroke="#fff" stroke-opacity=".45" stroke-width="2" stroke-linecap="round" fill="none"/></g>`).join("") + '</svg>';
  /* estantes de la nevera, de arriba abajo (imágenes en assets/gbd/alimentos, sacadas de una escena 3D como la del plato) */
  const SHELF = [["integrales", "Cereales integrales"], ["legumbres", "Legumbres"], ["secos", "Frutos secos y semillas"], ["fruta", "Fruta"], ["verdura", "Verdura"]];

  /* ================= diapositivas: cada una devuelve lo que va dentro. cp = cuadro de texto (rótulo, título y texto) ================= */
  const CARD_ART = { carne: () => dc("steak") + up("salchichas"), bebida: () => up("lata") + up("lata"), sodio: () => SALERO, fruta: () => food("fruta") + food("verdura"), edad: () => EDADES };
  const pin = (id, len, cls, inner) => `<div class="gb-track" data-gb-track="${id}" style="--len:${len}"><div class="gb-pin ${cls}">${inner}</div></div>`;
  const SEC = {
    porque: (s, cp) => `<div class="gb-stack1">${cp(s)}<div class="ns-panel gb-panel gb-porque" style="--tint:#8E1B4C">
        <p class="ns-cap">Lo que ya has visto</p>
        <ol class="gb-chain">${CHAIN.map(([k, t, d]) => `<li><span class="gb-ic">${ico(k)}<i class="gb-seen-ok" title="Visto">${ico("check")}</i></span><span class="gb-chain-t"><b class="ns-cap">${t}</b><span class="ns-fine">${d}</span></span></li>`).join("")}</ol>
        <span class="gb-join" aria-hidden="true">${ico("down")}</span>
        <div class="gb-goal"><span class="gb-ic gb-ic-goal">${ico("people")}</span><p><b class="ns-cap">Este recurso</b><span class="ns-fine">¿Qué pasa en toda una población con lo que come?</span></p>
          <span class="gb-crowd" aria-hidden="true">${Array.from({ length: 10 }, (_, i) => `<i class="${i ? "" : "on"}">${PERSON}</i>`).join("")}</span></div>
        ${note(s)}</div></div>`,

    /* el texto arriba y la cifra estirada a todo el ancho debajo */
    cifra: (s, cp) => {
      const rest = DATA.muertes - DATA.cardio;
      const dots = Array.from({ length: 100 }, (_, i) => { const f = Math.max(0, Math.min(1, DATA.pct - i)); return `<i class="gb-dot${f ? " on" : ""}" style="--f:${f.toFixed(2)}"></i>`; }).join("");
      return `${cp(s)}
        <div class="gb-cifra">
          <p class="gb-big-w"><b class="gb-big" data-gb-count>${fN(DATA.muertes)}</b><span>muertes atribuidas a la dieta en 2023</span></p>
          <div class="gb-dotbox"><div class="gb-dots" role="img" aria-label="${fD(DATA.pct)} de cada 100 muertes de adultos por enfermedades no transmisibles se atribuyen a la dieta">${dots}</div>
            <p class="ns-fine">Cada punto es 1 de cada 100 muertes de adultos por enfermedades no transmisibles. Se tiñen ${fD(DATA.pct)}.</p></div>
          <div class="gb-split"><span class="gb-split-bar" aria-hidden="true"><i class="gb-split-a" style="--w:${(DATA.cardio / DATA.muertes * 100).toFixed(2)}%"></i></span>
            <p class="gb-split-l"><span><i class="gb-sw gb-sw-a" aria-hidden="true"></i><b>${fN(DATA.cardio)}</b> cardiovasculares</span><span><i class="gb-sw gb-sw-b" aria-hidden="true"></i><b>${fN(rest)}</b> el resto</span></p></div>
          ${note(s)}
        </div>`;
    },

    /* una diapositiva normal: el texto y, al lado, dónde se concentra la carga */
    metodo: (s, cp) => {
      const bar = (a, b, t1, t2) => `<div class="gb-mb"><p class="gb-mb-t"><b>${t1}</b><span>${t2}</span></p><span class="gb-split-bar" aria-hidden="true"><i class="gb-split-a" style="--w:${(a / b * 100).toFixed(2)}%"></i></span>
        <p class="gb-split-l"><span><i class="gb-sw gb-sw-a" aria-hidden="true"></i><b>${fN(a)}</b> cardiovasculares</span><span><i class="gb-sw gb-sw-b" aria-hidden="true"></i><b>${fN(b - a)}</b> el resto</span></p></div>`;
      return `<div class="gb-m">${cp(s)}<div class="ns-panel gb-panel gb-dis" style="--tint:#8E1B4C">
        <p class="ns-cap">Dónde se concentra la carga</p>
        <div class="gb-cols">${bar(DATA.cardio, DATA.muertes, "Muertes", "más de la mitad, cardiovasculares")}${bar(DATA.cardioAvad, DATA.avad, "Años de vida con buena salud perdidos", "casi la mitad, cardiovasculares")}</div>
        <p class="ns-cap">Después vienen</p>
        <ol class="gb-dis-l">${DATA.enfermedades.slice(1).map(d => `<li>${esc(d)}</li>`).join("")}</ol>
        ${note(s)}</div></div>`;
    },

    /* el ranking original: filtro, detalle al pulsar y vista como tabla */
    ranking: (s, cp) => {
      const max = DATA.riesgos[0].d, tag = c => (c === "poco" ? "Se come poco" : "Se come de más");
      return `<div class="gb-two">${cp(s)}<div class="ns-panel gb-panel gb-rank" style="--tint:#2F8F5B" data-gb-rank data-f="all">
        <div class="ns-seg gb-seg gb-seg3" role="group" aria-label="Qué mostrar" data-on="0"><i class="ns-seg-ind" aria-hidden="true"></i>
          <button type="button" data-gb-f="all" aria-pressed="true">Todos</button><button type="button" data-gb-f="poco" aria-pressed="false">Se come poco</button><button type="button" data-gb-f="mucho" aria-pressed="false">Se come de más</button></div>
        <p class="ns-cap">Muertes atribuidas en 2023, por factor</p>
        <ul class="gb-rows">${DATA.riesgos.map((r, i) => `<li><button type="button" class="gb-row" data-gb-k="${i}" data-c="${r.c}" aria-pressed="${i === 0}" style="--i:${i}">
          <span class="gb-row-t"><i class="gb-sw gb-sw-${r.c}" aria-hidden="true"></i><span class="ns-cap">${esc(r.n)}</span><b class="gb-row-v">${fN(r.d)}</b></span>
          <span class="gb-bar gb-bar-${r.c}" aria-hidden="true"><i style="width:${(r.d / max * 100).toFixed(2)}%"></i></span></button></li>`).join("")}</ul>
        <p class="gb-detail ns-cap" role="status" aria-live="polite" data-gb-detail></p>
        <details class="gb-tbl"><summary class="ns-fine">Ver como tabla</summary>
          <table><caption class="ns-fine">Muertes atribuidas a cada factor, España, 2023</caption><thead><tr><th scope="col">Factor</th><th scope="col">Qué pasa</th><th scope="col">Muertes</th><th scope="col">AVAD</th></tr></thead>
          <tbody>${DATA.riesgos.map(r => `<tr><th scope="row">${esc(r.n)}</th><td>${tag(r.c)}</td><td>${fN(r.d)}</td><td>${fD(r.avad)} %</td></tr>`).join("")}</tbody></table></details>
        ${note(s)}</div></div>`;
    },

    /* scale reveal: la foto crece y salen las cifras; después se pasa a la nevera 3D, que se abre al bajar */
    falta: (s, cp) => `${cp(s)}
      <div class="gb-bleed">${pin("falta", 420, "gb-photo", `
        <img class="gb-kitchen" src="assets/portada/nevera-original.webp" alt="" aria-hidden="true">
        <div class="gb-photo-m"><img class="gb-cam-i" src="assets/portada/nevera-original.webp" width="736" height="1104" alt=""><span class="gb-shade"></span></div>
        <canvas class="gb-fr" width="${FRIDGE.w}" height="${FRIDGE.h}" role="img" aria-label="Una nevera de acero con dos puertas que se abre y deja ver cinco baldas: cereales integrales, legumbres, frutos secos y semillas, fruta y, en el cajón, verdura"></canvas>
        <ul class="gb-tags" aria-hidden="true">${SHELF.map(([k, t], i) => `<li style="--i:${i}">${t}</li>`).join("")}</ul>
        <div class="gb-over">
          <ul class="gb-figs">${DATA.ingesta.map(([n, v]) => `<li data-gb-in><b>${v}</b><span>${n}</span></li>`).join("")}</ul>
          <div class="gb-low" data-gb-in><p><b>Menos del 16 %</b> de la cantidad de referencia</p>
            ${[["integrales", DATA.bajo16[0]], ["legumbres", DATA.bajo16[1]]].map(([k, n]) => `<p class="gb-low-r"><span>${n}</span><span class="gb-low-b" aria-hidden="true"><i></i></span></p>`).join("")}</div>
        </div>`)}</div>
      <ul class="gb-still">${SHELF.map(([k, t]) => `<li>${food(k)}<span>${t}</span></li>`).join("")}</ul>
      ${note(s)}`,

    /* stacked cards */
    sexos: (s, cp) => `${cp(s)}
      <ol class="gb-cards">${DATA.tarjetas.map((c, i) => `<li class="gb-card gb-card-${c.k}" style="--n:${i}"><div class="gb-card-in">
        <div class="gb-card-h"><h3>${esc(c.t)}</h3><span class="gb-card-art" aria-hidden="true">${CARD_ART[c.k]()}</span></div>
        ${c.edad ? `<dl>${c.edad.map(([t, d]) => `<div><dt>${esc(t)}</dt><dd>${esc(d)}</dd></div>`).join("")}</dl>`
          : `<div class="gb-foods">${c.f.map(([n, h, m, d]) => { const mx = Math.max(h, m); return `<div class="gb-food"><p class="ns-cap">${esc(n)} <span>g al día</span></p>
            ${[["Hombres", h], ["Mujeres", m]].map(([q, v], j) => `<p class="gb-hm"><span>${q}</span><span class="gb-hm-b" aria-hidden="true"><i class="${j ? "m" : "h"}" style="width:${(v / mx * 100).toFixed(1)}%"></i></span><b>${fD(v, d)}</b></p>`).join("")}</div>`; }).join("")}</div>`}
      </div></li>`).join("")}</ol>
      ${note(s)}`,

    tendencia: (s, cp) => `${cp(s)}
      <div class="gb-trend" data-gb-draw>
        <dl class="gb-duo"><div><dt>Riesgo, por 100.000 habitantes</dt><dd><span>${fD(DATA.tasa[0])}</span>${ico("right")}<b>${fD(DATA.tasa[1])}</b><em class="gb-good">−52 %</em></dd></div>
          <div><dt>Muertes en total</dt><dd><span>${fN(DATA.cuenta[0])}</span>${ico("right")}<b>${fN(DATA.cuenta[1])}</b><em>+9 %</em></dd></div></dl>
        <p class="ns-cap">Por qué el total no baja</p>
        <ol class="gb-fall">${DATA.pasos.map(([n, a, b, k], i) => { const x = Math.min(a, b) / DATA.tope * 100, w = Math.abs(b - a) / DATA.tope * 100, v = b - a;
          return `<li class="gb-f-${k}" style="--i:${i}"><span>${esc(n)}</span><span class="gb-f-b" aria-hidden="true"><i style="left:${x.toFixed(2)}%;width:${w.toFixed(2)}%"></i></span><b>${k === "sube" ? "+" : k === "baja" ? "−" : ""}${fN(Math.abs(v))}</b></li>`; }).join("")}</ol>
      </div>${note(s)}`,

    /* image sequence */
    final: (s, cp) => `${pin("final", 190, "gb-two gb-two-seq", `<div class="gb-side">${cp(s)}<ol class="gb-steps">${PASOS.map(([, a, b]) => `<li><b>${a}</b><span>${b}</span></li>`).join("")}</ol></div>
        <div class="gb-main"><canvas class="gb-seq" width="${SEQ.w}" height="${SEQ.h}" role="img" aria-label="Un plato que se llena: la mitad con verduras y frutas, un cuarto con cereales integrales y un cuarto con legumbres y tofu, con agua y aceite al lado"></canvas></div>`)}${note(s)}${ref()}`
  };

  /* cuadro de texto a medida (lo encuadra Mateo en el editor). bx, by = desplazamiento y bw = ancho, en % del ancho de la diapositiva;
     bal = alineación; bbg = fondo. En pantallas estrechas solo se aplican la alineación y el fondo: el cuadro ocupa todo el ancho. */
  const num = (v, a, b) => { const n = parseFloat(v); return isFinite(n) ? Math.max(a, Math.min(b, n)) : null; };
  const AL = ["left", "center", "right", "justify"], BG = ["papel", "suave"];
  function box(s) {
    const x = num(s.bx, -100, 100), y = num(s.by, -100, 100), w = num(s.bw, 20, 100), st = [], c = [];
    if (x) st.push(`--bx:${x}`); if (y) st.push(`--by:${y}`); if (w) { st.push(`--bw:${w}`); c.push("gb-bw"); }
    if (AL.includes(s.bal)) c.push("gb-al", "gb-al-" + s.bal); if (BG.includes(s.bbg)) c.push("gb-bg", "gb-bg-" + s.bbg);
    return { st: st.join(";"), c: c.join(" ") };
  }

  function html(slides) {
    const no = (x, i) => parseInt(x.name, 10) || i + 1, label = x => esc(String(x.name || "").split(" · ").pop());
    const fmt = x => { const f = window.academiaLabel ? window.academiaLabel.fmt(x) : "", m = /style="([^"]*)"/.exec(f), t = [m ? m[1] : "", box(x).st].filter(Boolean).join(";"); return t ? ` style="${t}"` : ""; };
    const cpOf = i => (x, body) => `<div class="lbl-copy gb-copy"><p class="ns-eyebrow"><span>${String(no(x, i)).padStart(2, "0")}</span>${label(x)}</p><h2 class="lbl-h">${R(x.title)}</h2>${body ?? para(x.text)}</div>`;
    return `<section class="lbl ns gb" aria-roledescription="presentación" aria-label="¿Cuánta gente muere en España por lo que come?" tabindex="-1">
      <div class="gb-stage">${slides.map((x, i) => `<div class="gb-sec gb-sec-${x.id} ${box(x).c}" data-sec="${x.id}" role="group" aria-roledescription="diapositiva" aria-label="${i + 1} de ${slides.length}"${fmt(x)}>${SEC[x.id] ? SEC[x.id](x, cpOf(i)) : cpOf(i)(x) + note(x)}</div>`).join("")}</div>
      <div class="lbl-bar">
        <p class="gb-hint" aria-hidden="true">Desliza hacia abajo ${ico("down")}</p>
        <button type="button" class="lbl-btn ghost" data-lbl="prev">Anterior</button>
        <div class="lbl-dots">${slides.map((x, i) => `<button type="button" class="lbl-dot" data-gb-go="${i}" aria-label="Ir a la diapositiva ${i + 1}: ${label(x)}"></button>`).join("")}</div>
        <button type="button" class="lbl-btn solid" data-lbl="next">Siguiente</button>
      </div>
    </section>`;
  }

  const cl = v => Math.max(0, Math.min(1, v)), mix = (a, b, t) => a + (b - a) * t;
  const seg = (p, a, b) => cl((p - a) / (b - a)), soft = t => 1 - Math.pow(1 - t, 3), io2 = t => t * t * (3 - 2 * t);

  function mount(root, opt = {}) {
    const $ = q => root.querySelector(q), $$ = q => [...root.querySelectorAll(q)];
    const G = window.gsap, ST = window.ScrollTrigger;
    const calm = opt.still || matchMedia("(prefers-reduced-motion: reduce)").matches || !G || !ST;
    const MO = window.academiaMotion, EZ = MO ? MO.ease : { out: "power3.out" };
    const secs = $$(".gb-sec"), dots = $$(".lbl-dot"), prev = $('[data-lbl="prev"]'), next = $('[data-lbl="next"]'), bar = $(".lbl-bar"), hint = $(".gb-hint");
    const C = { clearProps: "transform,opacity,visibility" };
    let live = [], dead = false, top = 0, cur = 0, busy = false;
    if (!calm) { G.registerPlugin(ST); root.classList.add("gb-live"); }

    /* ---------- piezas de cada escena ---------- */
    const big = $("[data-gb-count]");
    /* ranking: filtro (todos / se come poco / se come de más) y una frase con el factor pulsado */
    const rank = $("[data-gb-rank]"), detail = $("[data-gb-detail]");
    function pick(k) {
      if (!rank) return; const r = DATA.riesgos[k];
      rank.querySelectorAll(".gb-row").forEach(b => b.setAttribute("aria-pressed", b.dataset.gbK === String(k)));
      detail.textContent = `${r.n}: ${fN(r.d)} muertes atribuidas y el ${fD(r.avad)} % de los años de vida con buena salud perdidos por la dieta. ${r.c === "poco" ? "Aquí el problema es lo que falta." : "Aquí el problema es lo que sobra."}`;
    }
    function filter(f) {
      if (!rank) return; rank.dataset.f = f;
      rank.querySelectorAll("[data-gb-f]").forEach(b => b.setAttribute("aria-pressed", b.dataset.gbF === f));
      rank.querySelector(".gb-seg").dataset.on = ["all", "poco", "mucho"].indexOf(f);
      pick(DATA.riesgos.findIndex(r => f === "all" || r.c === f));
    }
    const photo = $(".gb-photo-m"), shade = $(".gb-shade"), over = $(".gb-over"), ins = $$("[data-gb-in]"), fcv = $(".gb-fr"), fcx = fcv && fcv.getContext("2d"), tags = $$(".gb-tags li"), fim = []; let fwant = 0, fshown = -1;
    const cv = $(".gb-seq"), cx = cv && cv.getContext("2d"), frames = [], steps = $$(".gb-steps li"); let want = calm ? SEQ.n - 1 : 0, shown = -1;
    function paint() {
      if (!cx) return; let i = want; while (i >= 0 && !(frames[i] && frames[i].ok)) i--;   /* si ese fotograma aún no ha llegado, el anterior */
      if (i < 0 || i === shown) return; shown = i; cx.clearRect(0, 0, SEQ.w, SEQ.h); cx.drawImage(frames[i], 0, 0, SEQ.w, SEQ.h);
    }
    function fpaint() {
      if (!fcx) return; let i = fwant; while (i >= 0 && !(fim[i] && fim[i].ok)) i--;
      if (i < 0 || i === fshown) return; fshown = i; fcx.drawImage(fim[i], 0, 0, FRIDGE.w, FRIDGE.h);
    }
    const floadAll = () => { for (let i = 0; i < FRIDGE.n; i++) { if (fim[i]) continue; const im = new Image(); fim[i] = im; im.onload = () => { im.ok = true; if (!dead) fpaint(); }; im.src = FRIDGE.src(i); } };
    const load = i => { if (frames[i]) return; const im = new Image(); frames[i] = im; im.onload = () => { im.ok = true; if (!dead) paint(); }; im.src = SEQ.src(i); };

    /* cada escena es una función del recorrido p (0 a 1) */
    const SCENE = {
      /* 0–.16 la foto crece · .14–.4 salen las cifras · .4–.5 se van · .46–.56 se pasa a la nevera 3D · .56–1 se abre y salen los alimentos */
      falta(p) {
        const e = io2(seg(p, 0, .16)), off = seg(p, .4, .5), sw = io2(seg(p, .46, .58)), o = seg(p, .56, .94);
        photo.style.clipPath = `inset(${mix(27, 0, e).toFixed(2)}% ${mix(34, 0, e).toFixed(2)}% round ${mix(20, 0, e).toFixed(1)}px)`;
        photo.style.opacity = (1 - sw).toFixed(3); photo.firstElementChild.style.transform = `scale(${mix(.72, 1, e).toFixed(4)})`;
        shade.style.opacity = (seg(p, .14, .22) * (1 - off)).toFixed(3); over.style.opacity = (1 - off).toFixed(3); over.style.visibility = off >= 1 ? "hidden" : "";
        ins.forEach((el, i) => { const q = soft(seg(p, .18 + i * .025, .24 + i * .025)); el.style.opacity = q.toFixed(3); el.style.transform = `translateY(${((1 - q) * 18).toFixed(1)}px)`; });
        fcv.style.opacity = sw.toFixed(3); fwant = Math.round(io2(o) * (FRIDGE.n - 1)); fpaint();
        tags.forEach((el, i) => { const q = soft(seg(p, .82 + i * .028, .92 + i * .028)); el.style.opacity = q.toFixed(3); el.style.transform = `translateX(${((1 - q) * -12).toFixed(1)}px)`; });
      },
      final(p) { want = Math.round(seg(p, 0, .92) * (SEQ.n - 1)); paint(); const f = want / (SEQ.n - 1); steps.forEach((s, i) => s.classList.toggle("on", f >= PASOS[i][0])); }
    };

    /* ---------- medidas: lo que tapan las barras fijas de arriba y de abajo ---------- */
    function measure() {
      const s = secs[cur], r = root.getBoundingClientRect(); top = 0;
      if (!opt.still) document.querySelectorAll("#side, #topbar").forEach(el => { const cs = getComputedStyle(el), b = el.getBoundingClientRect(); if (cs.position === "sticky" && b.height && b.height < innerHeight / 2 && b.left < r.right && b.right > r.left) top = Math.max(top, (parseFloat(cs.top) || 0) + b.height); });
      const H = opt.still ? 620 : innerHeight - top - bar.offsetHeight;
      root.style.setProperty("--gb-top", top + "px"); root.style.setProperty("--gb-h", H + "px");
      /* si una escena es más alta que la pantalla, primero se lee entera y se queda quieta cuando asoma su final */
      if (fcv && s.contains(fcv)) {
        const W = fcv.clientWidth, H = fcv.clientHeight, k = Math.max(W / FRIDGE.w, H / FRIDGE.h), ox = (W - FRIDGE.w * k) / 2, oy = (H - FRIDGE.h * k) * .42;
        tags.forEach((el, i) => { const [x, y] = FRIDGE.labels[i]; el.style.left = Math.max(10, ox + x * FRIDGE.w * k - el.offsetWidth - 14) + "px"; el.style.top = (oy + y * FRIDGE.h * k - el.offsetHeight / 2) + "px"; });
      }
      const p = s.querySelector(".gb-pin"); if (p) { p._top = Math.min(top, top + H - p.offsetHeight); p.style.top = p._top + "px"; }
      const cards = [...s.querySelectorAll(".gb-card-in")]; if (cards.length) { cards.forEach(c => { c.style.minHeight = ""; }); const ch = Math.max(...cards.map(c => c.offsetHeight)); cards.forEach(c => { c.style.minHeight = ch + "px"; }); }
    }

    /* ---------- al mostrar una diapositiva: su entrada y su efecto de scroll ---------- */
    const kill = () => { live.forEach(t => { if (t.scrollTrigger) t.scrollTrigger.kill(); t.kill(); }); live = []; };
    let hintY = 0;
    function scenes() {
      kill(); measure(); const s = secs[cur], id = s.dataset.sec; hint.classList.remove("on");
      if (id === "final") { if (calm) load(SEQ.n - 1); else for (let i = 0; i < SEQ.n; i++) load(i); }
      if (id === "falta") { if (calm) { const im = new Image(); fim[FRIDGE.n - 1] = im; im.onload = () => { im.ok = true; fwant = FRIDGE.n - 1; fpaint(); }; im.src = FRIDGE.src(FRIDGE.n - 1); } else floadAll(); }
      if (calm) return;
      const drive = (trigger, render, st) => { const o = { p: 0 }; render(0); live.push(G.to(o, { p: 1, ease: "none", duration: 1, onUpdate: () => render(o.p), scrollTrigger: { trigger, scrub: .35, ...st } })); };
      const t = s.querySelector("[data-gb-track]");
      if (t) { const p = t.firstElementChild; drive(t, SCENE[t.dataset.gbTrack], { start: () => `top ${p._top}px`, end: () => "+=" + Math.max(1, t.offsetHeight - p.offsetHeight) }); }
      const cards = [...s.querySelectorAll(".gb-card")];   /* las tarjetas de debajo se encogen un poco mientras llega la siguiente */
      cards.forEach((c, i) => { if (i < cards.length - 1) live.push(G.to(c.firstElementChild, { scale: 1 - (cards.length - 1 - i) * .022, ease: "none", scrollTrigger: { trigger: cards[i + 1], start: "top bottom", end: () => `top ${top + 40}px`, scrub: true } })); });
      if (t || cards.length) { hint.classList.add("on"); hintY = scrollY; }
    }
    const onScroll = () => { if (Math.abs(scrollY - hintY) > 90) hint.classList.remove("on"); };
    function intro() {
      const s = secs[cur], id = s.dataset.sec;
      s.querySelectorAll("[data-gb-draw], .gb-cifra, .gb-dis, .gb-rank").forEach(d => { d.classList.remove("drawn"); void d.offsetWidth; d.classList.add("drawn"); });
      if (calm) return;
      G.from(s.querySelectorAll(".gb-copy > *"), { y: 10, autoAlpha: 0, duration: .5, stagger: .05, ease: EZ.out, ...C });
      if (id === "porque") { G.from(s.querySelectorAll(".gb-chain li"), { y: 12, autoAlpha: 0, duration: .5, stagger: .06, delay: .1, ease: EZ.out, ...C }); G.from(s.querySelectorAll(".gb-goal, .gb-crowd i"), { y: 8, autoAlpha: 0, duration: .45, stagger: .03, delay: .45, ease: EZ.out, ...C }); }
      if (id === "ranking") G.from(s.querySelectorAll(".gb-row"), { y: 8, autoAlpha: 0, duration: .45, stagger: .05, delay: .1, ease: EZ.out, ...C });
      if (id === "cifra") {
        const c = { v: 0 }; live.push(G.to(c, { v: DATA.muertes, duration: 1.1, ease: EZ.out, onUpdate: () => { big.textContent = fN(c.v); }, onInterrupt: () => { big.textContent = fN(DATA.muertes); } }));
        G.from(s.querySelectorAll(".gb-dot.on"), { scale: .4, autoAlpha: 0, duration: .35, stagger: .03, delay: .3, ease: EZ.out, ...C });
      }
    }
    function state() {
      secs.forEach((s, i) => { s.hidden = i !== cur; });
      dots.forEach((d, i) => { if (i === cur) d.setAttribute("aria-current", "step"); else d.removeAttribute("aria-current"); d.classList.toggle("done", i < cur); });
      prev.disabled = cur === 0; next.disabled = cur === secs.length - 1; root.dataset.left = Math.max(0, Math.min(2, secs.length - 1 - cur));
    }
    function go(i) {
      i = Math.max(0, Math.min(secs.length - 1, i)); if (i === cur || busy) return;
      const out = secs[cur], swap = () => {
        cur = i; state(); measure();
        const y = root.getBoundingClientRect().top; if (y < top) window.scrollTo({ top: y + scrollY - top, behavior: "instant" });   /* cada diapositiva empieza por arriba */
        scenes(); intro(); busy = false;
      };
      if (calm) return swap(); busy = true;
      G.to(out, { autoAlpha: 0, duration: .14, ease: EZ.out, onComplete: () => { G.set(out, { clearProps: "opacity,visibility" }); if (!dead) swap(); } });
    }
    const onClick = e => { const b = e.target.closest("button"); if (!b) return; if (b.dataset.gbF) return filter(b.dataset.gbF); if (b.dataset.gbK) return pick(+b.dataset.gbK); if (b === prev) go(cur - 1); else if (b === next) go(cur + 1); else if (b.dataset.gbGo) go(+b.dataset.gbGo); };

    state(); scenes();
    if (calm) steps.forEach(x => x.classList.add("on"));
    filter("all");
    if (opt.still) { intro(); return { go, dispose() { dead = true; } }; }
    /* la primera diapositiva entra cuando la presentación aparece en pantalla */
    const io = "IntersectionObserver" in window ? new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { io.disconnect(); intro(); } }, { rootMargin: "0px 0px -12% 0px" }) : null;
    if (io) io.observe(root); else intro();
    root.addEventListener("click", onClick); addEventListener("scroll", onScroll, { passive: true });

    /* la página se mueve al abrirse (entradas, tipografías) y al cambiar de ancho: se vuelve a medir */
    const again = () => { if (dead) return; measure(); if (!calm) ST.refresh(); };
    let w = innerWidth, h = innerHeight, rt = 0; const t1 = setTimeout(again, 900);
    const onResize = () => { if (innerWidth === w && Math.abs(innerHeight - h) < 140) return; w = innerWidth; h = innerHeight; clearTimeout(rt); rt = setTimeout(again, 160); };   /* la barra del navegador móvil no cuenta */
    addEventListener("resize", onResize); if (document.fonts) document.fonts.ready.then(again);

    return { go, dispose() { dead = true; if (io) io.disconnect(); clearTimeout(rt); clearTimeout(t1); kill(); removeEventListener("scroll", onScroll); removeEventListener("resize", onResize); root.removeEventListener("click", onClick); } };
  }

  /* ================= editor del cuadro de texto (app.js → Editar contenido) =================
     Muestra la diapositiva en pequeño: el cuadro se arrastra para moverlo y se estira por la esquina para cambiar su ancho.
     get() devuelve la diapositiva guardada; save(cambios) la guarda (null = quitar ese ajuste). Devuelve { refresh }. */
  function editor(host, get, save) {
    let W = 1000;   /* ancho real de la miniatura en px (depende de la escala de la interfaz) */
    host.innerHTML = `<p class="fmt-l">Cuadro de texto</p><p class="gb-ed-help">Arrastra el cuadro para moverlo. Tira del punto de la esquina para cambiar su ancho. También puedes moverlo con las flechas del teclado.</p>
      <div class="gb-ed-tools"><div role="group" aria-label="Alineación">${[["left", "Izquierda"], ["center", "Centro"], ["right", "Derecha"], ["justify", "Justificado"]].map(([k, t]) => `<button type="button" class="mini" data-al="${k}">${t}</button>`).join("")}</div>
        <div role="group" aria-label="Fondo del cuadro">${[["", "Sin fondo"], ["papel", "Fondo blanco"], ["suave", "Fondo rosa"]].map(([k, t]) => `<button type="button" class="mini" data-bg="${k}">${t}</button>`).join("")}</div>
        <label class="fmt-f">Ancho <input type="range" min="20" max="100" step="1" data-w aria-label="Ancho del cuadro de texto"><output></output></label>
        <button type="button" class="mini" data-reset>Volver a su sitio</button></div>
      <div class="gb-ed-view"><div class="gb-ed-scale"></div></div><p class="gb-ed-help">En el móvil el cuadro ocupa todo el ancho: allí solo cambian la alineación y el fondo.</p>`;
    const view = host.querySelector(".gb-ed-view"), sc = host.querySelector(".gb-ed-scale"), rng = host.querySelector("[data-w]"), out = host.querySelector("output");
    let copy, k = 1;
    const rel = el => { const a = el.getBoundingClientRect(), b = sc.firstElementChild.getBoundingClientRect(); return { l: (a.left - b.left) / k / W * 100, r: (a.right - b.left) / k / W * 100, t: (a.top - b.top) / k / W * 100, b: (a.bottom - b.top) / k / W * 100, w: a.width / k / W * 100, H: b.height / k / W * 100 }; };
    function fit() { W = sc.offsetWidth || 1000; k = view.clientWidth / W || 1; sc.style.transform = `scale(${k})`; view.style.height = Math.ceil(sc.offsetHeight * k) + "px"; }
    function draw() {
      const s = get(); sc.innerHTML = html([s]); const r = sc.firstElementChild; window.academiaFijos?.apply(r, [s]); mount(r, { still: true });
      copy = r.querySelector(".gb-copy"); copy.tabIndex = 0; copy.setAttribute("aria-label", "Cuadro de texto: muévelo con las flechas"); copy.insertAdjacentHTML("beforeend", '<span class="gb-ed-grip" aria-hidden="true"></span>');
      r.querySelectorAll("a, button").forEach(e => { e.tabIndex = -1; }); fit();
      host.querySelectorAll("[data-al]").forEach(b => { const on = (s.bal || "justify") === b.dataset.al; b.classList.toggle("on", on); b.setAttribute("aria-pressed", on); });
      host.querySelectorAll("[data-bg]").forEach(b => { const on = (s.bbg || "") === b.dataset.bg; b.classList.toggle("on", on); b.setAttribute("aria-pressed", on); });
      rng.value = Math.round(num(s.bw, 20, 100) || rel(copy).w); out.textContent = rng.value + "%";
    }
    const r1 = v => Math.round(v * 10) / 10;
    /* aplica a la vista sin volver a pintarla, y no deja que el cuadro se salga de la diapositiva */
    function put(b) {
      const s = copy.closest(".gb-sec"); if (b.bw) { s.style.setProperty("--bw", b.bw); s.classList.add("gb-bw"); }
      s.style.setProperty("--bx", b.bx); s.style.setProperty("--by", b.by);
      let q = rel(copy); if (q.r > 99) { b.bx -= q.r - 99; s.style.setProperty("--bx", b.bx); q = rel(copy); } if (q.l < 1) b.bx += 1 - q.l;
      if (q.t < 1) b.by += 1 - q.t; else if (q.b > q.H - 1) b.by -= Math.min(q.b - q.H + 1, q.t - 1);
      b.bx = r1(b.bx); b.by = r1(b.by); s.style.setProperty("--bx", b.bx); s.style.setProperty("--by", b.by); return b;
    }
    const cur = () => { const s = get(); return { bx: num(s.bx, -100, 100) || 0, by: num(s.by, -100, 100) || 0, bw: num(s.bw, 20, 100) }; };
    const keep = b => save({ bx: b.bx || null, by: b.by || null, bw: b.bw || null });
    sc.addEventListener("pointerdown", e => {
      if (!copy.contains(e.target) || e.button) return; e.preventDefault(); copy.focus({ preventScroll: true });
      const grip = e.target.classList.contains("gb-ed-grip"), b0 = cur(), w0 = rel(copy).w, x0 = e.clientX, y0 = e.clientY; let b = b0, moved = false;
      copy.setPointerCapture(e.pointerId); copy.classList.add("drag");
      const mv = ev => { const dx = (ev.clientX - x0) / k / W * 100, dy = (ev.clientY - y0) / k / W * 100; if (!moved && Math.hypot(dx, dy) < .4) return; moved = true; b = grip ? put({ ...b0, bw: r1(Math.max(20, Math.min(98, w0 + dx))) }) : put({ ...b0, bx: b0.bx + dx, by: b0.by + dy }); if (b.bw) { rng.value = b.bw; out.textContent = Math.round(b.bw) + "%"; } };
      const end = () => { copy.removeEventListener("pointermove", mv); copy.removeEventListener("pointerup", end); copy.removeEventListener("pointercancel", end); copy.classList.remove("drag"); if (moved) { keep(b); fit(); } };
      copy.addEventListener("pointermove", mv); copy.addEventListener("pointerup", end); copy.addEventListener("pointercancel", end);
    });
    sc.addEventListener("keydown", e => { const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (!d || e.target !== copy) return; e.preventDefault(); const b = cur(); keep(put({ ...b, bx: b.bx + d[0], by: b.by + d[1] })); });
    rng.addEventListener("input", e => { e.stopPropagation(); out.textContent = rng.value + "%"; keep(put({ ...cur(), bw: +rng.value })); fit(); });
    rng.addEventListener("change", e => e.stopPropagation());
    host.addEventListener("click", e => { const b = e.target.closest("button"); if (!b || !host.contains(b) || sc.contains(b)) return; e.stopPropagation(); if (b.dataset.al) save({ bal: b.dataset.al === "justify" ? null : b.dataset.al }); else if ("bg" in b.dataset) save({ bbg: b.dataset.bg || null }); else if ("reset" in b.dataset) save({ bx: null, by: null, bw: null, bal: null, bbg: null }); else return; draw(); });
    draw(); if ("ResizeObserver" in window) new ResizeObserver(fit).observe(view); sc.addEventListener("load", fit, true);
    return { refresh: draw };
  }

  window.academiaGbd = { html, mount, editor, DATA };
})();
