/* Escenas animadas del recurso «desinformación en redes» (decorativas, sin datos). El movimiento está en influencers-arte.css.
   window.academiaInfluArte[idDiapositiva]() devuelve un SVG; .tema(k) la escena de cada uno de los cinco temas. */
(() => {
  const svg = (body, cls = "") => `<svg class="ia ${cls}" viewBox="0 0 320 280" aria-hidden="true" focusable="false">${body}</svg>`;
  const g = (cls, i, body, extra = "") => `<g class="${cls}" style="--i:${i}" ${extra}>${body}</g>`;
  const at = (x, y, body, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})">${body}</g>`;

  /* piezas */
  const heart = `<path class="ia-acc" d="M0 9C-16-2-12-13-5-13c3 0 4.5 2 5 4 .5-2 2-4 5-4 7 0 11 11-5 22z"/>`;
  const chat = `<path class="ia-leaf" d="M-13-10h26v17H-2l-8 7v-7h-3z"/><g class="ia-white"><circle cx="-6" cy="-1.5" r="2"/><circle cx="0" cy="-1.5" r="2"/><circle cx="6" cy="-1.5" r="2"/></g>`;
  const star = `<path class="ia-sun" d="M0-13l4 8.5 9 1-7 6.5 2 9.5-8-5-8 5 2-9.5-7-6.5 9-1z"/>`;
  const share = `<circle class="ia-sun" r="12"/><path class="ia-dark-l" d="M-5 4q0-9 10-9m-4-4l5 4-5 5"/>`;
  const apple = `<path class="ia-apple" d="M0-9c6-6 17-2 17 9 0 9-7 17-11 16-2-1-4-1.5-6-1.5s-4 .5-6 1.5c-4 1-11-7-11-16 0-11 11-15 17-9z"/><path class="ia-stem" d="M0-9q0-6 4-9"/><path class="ia-leaf" d="M2-15q8-9 14-3-7 7-14 3z"/>`;
  const doc = `<rect class="ia-paper" x="-17" y="-22" width="34" height="44" rx="4"/><path class="ia-ink-l" d="M-10-12h20M-10-4h20M-10 4h14M-10 12h18"/>`;
  const lupa = `<circle class="ia-glass" r="28"/><path class="ia-handle" d="M20 20l24 24"/><path class="ia-shine" d="M-17-8q5-11 16-12"/>`;
  /* persona: cuerpo de color (cls) con la cabeza en (0,0) */
  const person = (cls, extra = "") => `<path class="${cls}" d="M-26 70v-30q0-24 26-24t26 24v30z"/><circle class="ia-skin" r="17"/><path class="ia-hair" d="M-17-3q0-19 17-19t17 19q-9-10-17-9t-17 9z"/><g class="ia-blink"><circle class="ia-dark" cx="-6" cy="0" r="2.2"/><circle class="ia-dark" cx="6" cy="0" r="2.2"/></g><path class="ia-dark-l" d="M-5 7q5 4 10 0"/>${extra}`;
  const floor = `<ellipse class="ia-floor" cx="160" cy="262" rx="140" ry="12"/>`;

  /* 2 · la pregunta: un influencer muy seguro de sí mismo (imagen de Mateo) y sus frases */
  /* cada frase se puede mover en el editor (cuadro.js): mv0, mv1… = «x,y» en % de la imagen */
  const moved = (s, i) => { const [x, y] = String((s && s["mv" + i]) || "").split(",").map(parseFloat); return isFinite(x) && isFinite(y) ? `;left:${x}%;top:${y}%;right:auto;bottom:auto` : ""; };
  const pregunta = s => `<div class="ia-meme" aria-hidden="true">
      <img src="assets/influencers/influencer.png" alt="" width="447" height="447" decoding="async">
      ${["«Te han mentido»", "«El azúcar es una droga»", "«Nunca bebas leche normal»"].map((t, i) => `<span class="ia-bub ia-bub-${i}" data-mv="${i}" style="--i:${i}${moved(s, i)}">${t}</span>`).join("")}
      ${[0, 1, 2].map(i => `<b class="ia-qm ia-qm-${i}" style="--i:${i}">?</b>`).join("")}
    </div>`;

  /* 1 · el mundo conectado */
  const contexto = () => {
    const icons = [[46, 210, heart], [262, 190, chat], [78, 92, star], [252, 84, heart], [160, 34, share], [36, 140, chat], [286, 140, star]];
    return svg(`
      <g class="ia-orbit"><ellipse class="ia-ring" cx="160" cy="150" rx="128" ry="46"/></g>
      <circle class="ia-globe" cx="160" cy="150" r="78"/>
      <g class="ia-clip">
        <ellipse class="ia-mer" cx="160" cy="150" rx="78" ry="78" style="--i:0"/><ellipse class="ia-mer" cx="160" cy="150" rx="78" ry="78" style="--i:1"/><ellipse class="ia-mer" cx="160" cy="150" rx="78" ry="78" style="--i:2"/>
        <path class="ia-mer-h" d="M84 150h152M94 112h132M94 188h132"/>
      </g>
      ${[[125, 122], [196, 134], [150, 188], [190, 180], [170, 100]].map(([x, y], i) => `<g style="--i:${i}"><circle class="ia-ping" cx="${x}" cy="${y}" r="6"/><circle class="ia-sun" cx="${x}" cy="${y}" r="5"/></g>`).join("")}
      <path class="ia-link" d="M125 122L170 100L196 134L190 180L150 188L125 122L196 134"/>
      ${icons.map(([x, y, b], i) => at(x, y, g("ia-bob", i, g("ia-popin", i, b)), 1.2)).join("")}`);
  };

  /* 2 · los estudios que entran en la balanza, con lupa */
  const evidencia = () => svg(`
    ${floor}
    ${[[80, 70, -12], [160, 48, 4], [240, 76, 11], [108, 160, 8], [222, 166, -8]].map(([x, y, r], i) => at(x, y, g("ia-bob", i, g("ia-popin", i, `<g transform="rotate(${r})">${doc}</g>`)), 1.15)).join("")}
    ${at(160, 214, person("ia-shirt-leaf"), .7)}
    <g class="ia-sweep">${at(150, 110, lupa)}</g>`);

  /* 4 · Instagram y TikTok tal y como se ven en el móvil, y alguien grabándose */
  const objetivo = k => {
    const nav = (y, fg) => `<g transform="translate(0 ${y})" class="${fg}"><path d="M10 9l5-4 5 4v6h-10z"/><circle cx="34" cy="9" r="4"/><rect x="45" y="4" width="10" height="10" rx="3"/><rect x="65" y="4" width="10" height="10" rx="3"/><circle cx="88" cy="9" r="5"/></g>`;
    const post = (y, food, n) => `<g transform="translate(0 ${y})"><circle class="ia-igring" cx="10" cy="8" r="5.5"/><circle class="ia-skin" cx="10" cy="8" r="3.6"/><rect class="ia-ig-ink" x="19" y="5" width="34" height="4" rx="2"/>
      <rect class="ia-ig-img${n}" x="0" y="17" width="98" height="64"/>${at(49, 49, food, 1.5)}
      <g class="ia-ig-like" style="--i:${n}">${at(10, 92, `<path class="ia-ig-heart" d="M0 6C-8 0-6-6-2.5-6 -1-6 0-5 0-4c0-1 1-2 2.5-2C6-6 8 0 0 6z"/>`)}</g>
      <path class="ia-ig-line" d="M23 88q5-5 10 0 0 5-6 6l-4 1 1-3q-1-1-1-4zM40 87l12-3-5 11-2-5z"/><rect class="ia-ig-ink" x="5" y="101" width="40" height="3.5" rx="1.75"/></g>`;
    const ig = `<rect class="ia-phone" x="10" y="14" width="112" height="244" rx="20"/>
      <svg x="17" y="24" width="98" height="224" viewBox="0 0 98 224"><rect class="ia-white" width="98" height="224"/>
        <defs><linearGradient id="ia-igg" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="#F9A825"/><stop offset=".5" stop-color="#E91E63"/><stop offset="1" stop-color="#C2185B"/></linearGradient></defs>
        <svg y="50" width="98" height="152" viewBox="0 0 98 152"><g class="ia-igscroll">${post(0, apple, 0)}${post(112, star, 1)}${post(224, apple, 0)}</g></svg>
        <rect class="ia-white" width="98" height="50"/>
        <text class="ia-ig-logo" x="6" y="15">Instagram</text>${at(80, 10, `<path class="ia-ig-line" d="M0 4C-6 0-5-5-2-5-1-5 0-4 0-3c0-1 1-2 2-2 3 0 4 5-2 9z"/>`, 1.1)}<path class="ia-ig-line" d="M89 6l6-1-3 7-1-3z"/>
        ${[14, 38, 62, 86].map((x, i) => `<circle class="ia-igring" cx="${x}" cy="34" r="9.5" style="--i:${i}"/><circle class="ia-skin" cx="${x}" cy="34" r="7"/>`).join("")}
        <rect class="ia-white" y="202" width="98" height="22"/><path class="ia-ig-sep" d="M0 202h98"/>${nav(204, "ia-ig-nav")}
      </svg>
      <rect class="ia-dark" x="54" y="18" width="24" height="5" rx="2.5"/>`;
    const tk = `<rect class="ia-phone" x="136" y="14" width="112" height="244" rx="20"/>
      <svg x="143" y="24" width="98" height="224" viewBox="0 0 98 224"><rect class="ia-tk-bg" width="98" height="224"/>
        <g class="ia-tk-sway">${at(46, 96, `<path class="ia-shirt-leaf" d="M-26 70v-30q0-24 26-24t26 24v30z"/><circle class="ia-skin" r="17"/><path class="ia-hair" d="M-17-3q0-19 17-19t17 19q-9-10-17-9t-17 9z"/><g class="ia-blink"><circle class="ia-dark" cx="-6" cy="0" r="2.2"/><circle class="ia-dark" cx="6" cy="0" r="2.2"/></g><ellipse class="ia-mouth ia-talk" cx="0" cy="8" rx="4" ry="3"/>`, 1.05)}</g>
        <text class="ia-tk-top" x="49" y="14" text-anchor="middle"><tspan opacity=".6">Siguiendo</tspan>  <tspan font-weight="800">Para ti</tspan></text><path class="ia-tk-under" d="M60 18h14"/>
        <g transform="translate(86 0)"><circle class="ia-skin" cy="84" r="7" style="stroke:#fff;stroke-width:1.5"/><circle class="ia-tk-red" cy="92" r="3"/>
          ${at(0, 112, `<path class="ia-tk-white" d="M0 6C-8 0-6-6-2.5-6-1-6 0-5 0-4c0-1 1-2 2.5-2C6-6 8 0 0 6z"/>`, 1.1)}<text class="ia-tk-n" y="126" text-anchor="middle">2,1M</text>
          <path class="ia-tk-white" d="M-6 136h12v8h-6l-4 3v-3h-2z"/><text class="ia-tk-n" y="157" text-anchor="middle">18K</text>
          <path class="ia-tk-white" d="M-5 172l5-5 5 5h-3v4h-4v-4z"/>
          <g class="ia-disc"><circle class="ia-dark" cy="194" r="7"/><circle class="ia-skin" cy="194" r="2.5"/></g></g>
        ${[0, 1, 2, 3].map(i => `<g class="ia-tk-float" style="--i:${i}">${at(84, 112, `<path class="ia-tk-red" d="M0 4C-5 0-4-4-1.6-4-.7-4 0-3.3 0-2.6c0-.7.7-1.4 1.6-1.4C4-4 5 0 0 4z"/>`)}</g>`).join("")}
        <text class="ia-tk-name" x="6" y="178">@nutri.verdad</text><rect class="ia-tk-cap" x="6" y="184" width="60" height="3.5" rx="1.75"/><rect class="ia-tk-cap" x="6" y="191" width="44" height="3.5" rx="1.75"/>
        <rect class="ia-dark" y="202" width="98" height="22"/>${nav(204, "ia-tk-nav")}<rect class="ia-tk-plus" x="42" y="206" width="16" height="11" rx="3"/>
      </svg>
      <rect class="ia-dark" x="180" y="18" width="24" height="5" rx="2.5"/>`;
    /* alguien grabándose con la cámara frontal: habla, se mueve y el móvil graba */
    const selfie = `<g class="ia-self">${at(372, 150, `
      <path class="ia-shirt-acc" d="M-30 92v-38q0-30 30-30t30 30v38z"/>
      <path class="ia-arm ia-self-arm" d="M-18 40L-52 8"/>
      <circle class="ia-skin" r="20"/><path class="ia-hair" d="M-20-3q0-22 20-22t20 22q-10-12-20-11t-20 11z"/>
      <g class="ia-blink"><circle class="ia-dark" cx="-9" cy="-1" r="2.4"/><circle class="ia-dark" cx="4" cy="-1" r="2.4"/></g>
      <ellipse class="ia-mouth ia-talk" cx="-4" cy="9" rx="5" ry="3.5"/>
      <g class="ia-self-ph"><rect class="ia-phone" x="-74" y="-30" width="26" height="46" rx="6" transform="rotate(-14 -61 -7)"/><circle class="ia-dark-l" cx="-66" cy="-20" r="3" style="stroke:#8A9296"/><circle class="ia-rec" cx="-55" cy="-24" r="3"/></g>`)}</g>`;
    const fl = (cx, rx) => `<ellipse class="ia-floor" cx="${cx}" cy="262" rx="${rx}" ry="10"/>`;
    if (k === "moviles") return `<svg class="ia ia-wide" viewBox="0 0 258 272" aria-hidden="true" focusable="false">${fl(129, 122)}${ig}${tk}</svg>`;
    /* lo que cuenta: el bocadillo cambia de frase y alrededor flotan el miedo, los me gusta y la venta */
    const frases = [["¡Hola a todos!"], ["«El azúcar es", "una droga»"], ["«Nunca bebas", "leche normal»"]];
    return `<svg class="ia ia-wide" viewBox="0 0 258 272" aria-hidden="true" focusable="false">${fl(129, 112)}
      ${at(-330, -36, selfie, 1.22)}
      <g class="ia-popin" style="--i:2">${at(150, 46, `<path class="ia-paper" d="M-84-34h168a12 12 0 0 1 12 12v44a12 12 0 0 1-12 12H4l-12 16v-16h-76a12 12 0 0 1-12-12v-44a12 12 0 0 1 12-12z"/>
        ${frases.map((f, i) => `<g class="ia-say" style="--i:${i}">${f.map((t, j) => `<text class="ia-txt-d" y="${f.length > 1 ? -4 + j * 20 : 6}" text-anchor="middle">${t}</text>`).join("")}</g>`).join("")}`)}</g>
      ${at(30, 70, g("ia-bob", 0, g("ia-popin", 4, `<path class="ia-sun" d="M0-17l19 32h-38z"/><path class="ia-dark-l" d="M0-5v9M0 9.5v.5" style="stroke-width:3.5"/>`)))}
      ${at(226, 142, g("ia-bob", 2, g("ia-popin", 5, heart)), 1.3)}
      ${at(228, 208, g("ia-bob", 4, g("ia-popin", 6, `<path class="ia-leaf" d="M-18-14H2L19 3 4 18-18-3z"/><circle class="ia-white" cx="-10" cy="-7" r="3"/><text class="ia-txt-w" x="1" y="7" text-anchor="middle" style="font-size:12px">€</text>`)), 1.1)}</svg>`;
  };

  /* 4 · ¿cuánto?: la lupa repasa publicaciones una a una y el medidor busca el porcentaje. No adelanta el resultado (está en la 9) */
  const cuanto = () => `<svg class="ia ia-cuanto" viewBox="0 0 320 118" aria-hidden="true" focusable="false">
      ${Array.from({ length: 8 }, (_, i) => at(22 + i * 39.4, 34, `<rect class="ia-paper" x="-16" y="-22" width="32" height="44" rx="5"/><rect class="ia-q-img" style="--c:${["var(--accent)", "var(--ink-soft)", "var(--line-strong)", "var(--accent)"][i % 4]}" x="-11" y="-17" width="22" height="18" rx="3"/><path class="ia-ink-l" d="M-10 8h20M-10 15h12" style="stroke-width:2.5"/><g class="ia-q-mark" style="--i:${i}"><circle class="ia-acc" cx="12" cy="-20" r="9"/><text class="ia-q-sign" x="12" y="-15.5" text-anchor="middle">?</text></g>`)).join("")}
      <g class="ia-q-lupa">${at(22, 32, lupa, .62)}</g>
      <rect class="ia-q-track" x="6" y="82" width="308" height="14" rx="7"/><rect class="ia-q-fill" x="6" y="82" width="308" height="14" rx="7"/>
      <text class="ia-q-lbl" x="6" y="113">0 %</text><text class="ia-q-lbl ia-q-mid" x="160" y="113" text-anchor="middle">¿Qué parte es de baja calidad?</text><text class="ia-q-lbl" x="314" y="113" text-anchor="end">100 %</text></svg>`;

  /* 5 · un icono por paso de la selección */
  const PASO = [
    `<rect x="12" y="9" width="24" height="32" rx="4"/><path class="w" d="M18 19h12M18 26h12M18 33h7"/><rect class="w2" x="18" y="5" width="12" height="7" rx="2.5"/>`,
    `<path d="M9 20l22-11v28L9 27z"/><rect x="5" y="18" width="8" height="11" rx="2.5"/><path class="l" d="M15 29l3 10M36 17q5 6 0 12"/>`,
    `<rect class="o" x="7" y="7" width="23" height="27" rx="4"/><rect x="17" y="14" width="24" height="28" rx="4"/><path class="w" d="M23 28l4 5 8-10"/>`,
    `<path class="w0" d="M8 8h32L28 25v14l-8 4V25z"/>`,
    `<circle class="r" cx="21" cy="20" r="12"/><path class="l" d="M30 29l11 11" style="stroke-width:6"/><path class="l" d="M21 15v10M16 20h10"/>`,
    `<path d="M14 7h20v12a10 10 0 0 1-20 0z"/><path class="l" d="M14 11H7q0 10 8 11M34 11h7q0 10-8 11M24 29v7"/><rect x="15" y="36" width="18" height="6" rx="2"/>`
  ];
  const paso = k => `<svg class="if-ico" viewBox="0 0 48 48" aria-hidden="true" focusable="false">${PASO[k]}</svg>`;

  /* 9 · el móvil gigante que sostiene alguien: de su pantalla sale el panel del resultado (la imagen de Mateo, redibujada) */
  const hallazgos = () => `<svg class="ia ia-hold" viewBox="0 0 360 232" aria-hidden="true" focusable="false">
    <ellipse class="ia-floor" cx="180" cy="226" rx="120" ry="7"/>
    <g class="fk-beams">${[[40, 120], [110, 190], [190, 250], [260, 320]].map(([x1, x2], i) => `<path class="fk-beam" style="--i:${i}" d="M${x1 + 26} 76L${x1 - 6 + i * 2} 0h${x2 - x1 + 12}L${x2 - 22} 76z"/>`).join("")}</g>
    <g class="fk-legs"><path d="M172 214L134 214 134 228M190 214L214 228 252 228"/><path class="fk-shoe" d="M134 229h-14M252 229v-7"/></g>
    <path class="fk-suit" d="M156 218l3-30q3-10 21-10t21 10l3 30z"/><path class="fk-shirt" d="M172 178l8 18 8-18z"/><path class="ia-acc" d="M180 181l4 4-2 14-2 3-2-3-2-14z"/>
    <path class="fk-arm" d="M160 190Q112 176 92 116M200 190Q248 176 268 116"/>
    <circle class="ia-skin" cx="180" cy="160" r="17"/><path class="ia-hair" d="M163 157q0-19 17-19t17 19q-9-10-17-9t-17 9z"/>
    <path class="ia-dark-l" d="M170 158l6 2M190 158l-6 2M175 170q5-4 10 0"/>
    <path class="fk-sweat" style="--i:0" d="M204 150q5 7 0 9-5-2 0-9z"/><path class="fk-sweat" style="--i:1" d="M156 146q5 7 0 9-5-2 0-9z"/>
    <g transform="translate(180 98) rotate(-5) skewX(-18)"><rect class="fk-ph-b" x="-148" y="-22" width="296" height="62" rx="14"/><rect class="fk-ph" x="-148" y="-28" width="296" height="62" rx="14"/><rect class="fk-scr" x="-134" y="-22" width="268" height="50" rx="6"/><rect class="fk-glow" x="-134" y="-22" width="268" height="24" rx="6"/><circle class="fk-ph" cx="-141" cy="3" r="3"/></g>
    <circle class="ia-skin" cx="92" cy="114" r="8"/><circle class="ia-skin" cx="268" cy="114" r="8"/></svg>`;

  /* 4 · muchas cuentas entran en el embudo, salen pocas */
  const quienes = () => svg(`
    <path class="ia-funnel" d="M50 90h220l-86 92v46h-48v-46z"/>
    <ellipse class="ia-funnel-top" cx="160" cy="90" rx="110" ry="14"/>
    ${Array.from({ length: 14 }, (_, i) => `<g class="ia-fall" style="--i:${i};--x:${((i * 47) % 160) - 80}px"><circle cx="160" cy="18" r="10" class="${["ia-acc", "ia-leaf", "ia-sun"][i % 3]}"/><circle class="ia-white" cx="160" cy="15" r="3.4"/><path class="ia-white" d="M154 25a6 5 0 0 1 12 0z"/></g>`).join("")}
    <g class="ia-pulse">${at(160, 248, `<rect class="ia-acc" x="-52" y="-16" width="104" height="32" rx="16"/><text class="ia-txt-w" y="6" text-anchor="middle">Top 100</text>`)}</g>`);

  /* 5 · el diploma y el sello */
  const titulos = () => svg(`
    ${floor}
    <g class="ia-bob" style="--i:0"><rect class="ia-paper" x="56" y="46" width="208" height="160" rx="10"/><rect class="ia-frame" x="68" y="58" width="184" height="136" rx="6"/>
      <text class="ia-txt-d" x="160" y="90" text-anchor="middle">DIPLOMA</text><path class="ia-write" d="M96 108h128M108 124h104M118 140h84"/>
      <g class="ia-ribbon">${at(102, 172, `<path class="ia-acc" d="M-8 8l-7 30 10-7 7 9 4-30zM8 8l7 30-10-7-7 9-4-30z"/><circle class="ia-sun" r="17"/><circle class="ia-frame" r="10"/>`)}</g></g>
    <g class="ia-stamp ia-stamp-ok">${at(206, 172, `<circle class="ia-stamp-leaf" r="34"/><path class="ia-check" d="M-15 0l10 11 20-22"/>`)}</g>
    <g class="ia-stamp ia-stamp-no">${at(206, 172, `<circle class="ia-stamp-acc" r="34"/><text class="ia-q" y="15" text-anchor="middle">?</text>`)}</g>
    ${[[48, 40], [280, 66], [276, 220]].map(([x, y], i) => at(x, y, g("ia-twinkle", i, star))).join("")}`);

  /* 6 · alguien con un megáfono (los títulos que le rodean son HTML, en influencers.js) */
  const apodos = () => `<svg class="ia" viewBox="68 104 232 176" aria-hidden="true" focusable="false">
    ${floor}
    ${at(120, 170, person("ia-shirt-acc"), 1.25)}
    <g class="ia-shake">${at(170, 172, `<path class="ia-sun" d="M0-10l52-30v84L0 14z"/><rect class="ia-acc" x="-14" y="-12" width="18" height="28" rx="5"/><path class="ia-dark-l" d="M2 16l6 26"/>`)}</g>
    ${[0, 1, 2].map(i => `<path class="ia-wave" style="--i:${i}" d="M${236 + i * 16} ${146 - i * 10}q${14 + i * 3} ${28 + i * 8} 0 ${56 + i * 20}"/>`).join("")}</svg>`;

  /* 10 · una escena por tema */
  const TEMA = {
    miedo: () => `${floor}
      ${[0, 1, 2].map(i => `<circle class="ia-alarm" style="--i:${i}" cx="160" cy="130" r="60"/>`).join("")}
      <g class="ia-shake">${at(160, 130, `<path class="ia-sun" d="M0-78l82 140H-82z"/><rect class="ia-dark" x="-9" y="-30" width="18" height="54" rx="9"/><circle class="ia-dark" cy="42" r="10"/>`)}</g>
      ${[["TÓXICO", 62, 56], ["VENENO", 254, 72], ["¡PELIGRO!", 166, 236]].map(([t, x, y], i) => at(x, y, g("ia-popin", i * 2, g("ia-bob", i, `<rect class="ia-acc" x="-48" y="-16" width="96" height="30" rx="6"/><text class="ia-txt-w" y="4" text-anchor="middle">${t}</text>`)))).join("")}`,
    salud: () => `${floor}
      <g class="ia-spin">${at(92, 90, Array.from({ length: 8 }, (_, i) => `<path class="ia-ray" d="M0-44v-14" transform="rotate(${i * 45})"/>`).join(""))}</g>
      <g class="ia-halo">${at(92, 46, `<ellipse class="ia-halo-r" rx="30" ry="8"/>`)}</g>
      <g class="ia-bob" style="--i:0">${at(92, 98, apple, 2.4)}</g>
      ${at(232, 160, person("ia-shirt-acc"), 1.2)}
      <g class="ia-point">${at(170, 186, `<path class="ia-arm" d="M36 0L-10-40"/><circle class="ia-skin" cx="-12" cy="-42" r="8"/>`)}</g>
      <g class="ia-popin" style="--i:5">${at(234, 66, `<rect class="ia-paper" x="-72" y="-24" width="144" height="48" rx="12"/><text class="ia-txt-d" y="6" text-anchor="middle">Es culpa tuya</text>`)}</g>`,
    abs: () => `${floor}
      <g class="ia-teeter"><path class="ia-bar" d="M36 160h248"/>
        ${at(72, 116, `<circle class="ia-leaf" r="40"/>${apple}<text class="ia-txt-w" y="30" text-anchor="middle">SIEMPRE</text>`)}
        ${at(248, 116, `<circle class="ia-acc" r="40"/><path class="ia-x" d="M-13-20l26 26M13-20l-26 26"/><text class="ia-txt-w" y="30" text-anchor="middle">NUNCA</text>`)}</g>
      <path class="ia-wood" d="M160 164l30 76h-60z"/>
      <g class="ia-pulse">${at(160, 62, `<circle class="ia-paper" r="30"/><text class="ia-q" y="13" text-anchor="middle" style="fill:var(--ink)">?</text>`)}</g>`,
    info: () => { const sq = c => `<rect class="${c}" x="-36" y="-36" width="72" height="72" rx="8"/><circle class="${c}" cx="36" r="12"/>`; return `${floor}
      ${at(116, 100, g("ia-popin", 0, sq("ia-leaf")))}${at(204, 100, g("ia-popin", 1, sq("ia-sun")))}${at(116, 188, g("ia-popin", 2, sq("ia-acc")))}
      <rect class="ia-hole" x="168" y="152" width="72" height="72" rx="8"/>
      <g class="ia-missing">${at(204, 188, `<rect class="ia-card-b" x="-36" y="-36" width="72" height="72" rx="8"/><text class="ia-q" y="15" text-anchor="middle" style="fill:var(--ink)">?</text>`)}</g>
      ${[[54, 46], [272, 48]].map(([x, y], i) => at(x, y, g("ia-bob", i, `<circle class="ia-paper" r="20"/><text class="ia-txt-d" y="6" text-anchor="middle">…</text>`))).join("")}`; },
    prod: () => `${floor}
      ${Array.from({ length: 9 }, (_, i) => `<g class="ia-coin" style="--i:${i}" transform="translate(${30 + (i * 71) % 270} 0)"><g><circle class="ia-sun" r="11"/><text class="ia-txt-d" y="5" text-anchor="middle">€</text></g></g>`).join("")}
      <g class="ia-bob" style="--i:0">${at(96, 180, `<rect class="ia-acc" x="-40" y="-44" width="80" height="100" rx="14"/><rect class="ia-dark" x="-28" y="-60" width="56" height="18" rx="6"/><rect class="ia-paper" x="-30" y="-18" width="60" height="44" rx="6"/><text class="ia-txt-d" y="10" text-anchor="middle">SUPER</text>`)}</g>
      <g class="ia-swing">${at(222, 80, `<path class="ia-dark-l" d="M0 0v30"/><path class="ia-leaf" d="M-54 30h108l-1 70q-53 26-106 0z"/><circle class="ia-white" cy="44" r="6"/><text class="ia-txt-w" y="76" text-anchor="middle">CÓDIGO</text><text class="ia-txt-w" y="96" text-anchor="middle">-20 %</text>`)}</g>`
  };
  const tema = k => svg(TEMA[k](), "ia-tema");

  /* 10 · el escudo que se llena con cada pregunta (data-n: 0 a 4) */
  const conclusion = () => svg(`
    ${floor}
    <path class="ia-shield" d="M160 24l96 34v70q0 80-96 122-96-42-96-122V58z"/>
    ${[0, 1, 2, 3].map(i => `<g class="ia-seg ia-seg-${i + 1}">${at(128 + (i % 2) * 64, 100 + Math.floor(i / 2) * 64, `<circle class="ia-leaf" r="24"/><path class="ia-x" d="M-10 0l7 8 14-16"/>`)}</g><circle class="ia-slot" cx="${128 + (i % 2) * 64}" cy="${100 + Math.floor(i / 2) * 64}" r="24"/>`).join("")}
    ${[[34, 70], [288, 60], [36, 200], [284, 206]].map(([x, y], i) => at(x, y, g("ia-twinkle", i, star), 1.2)).join("")}`, "ia-escudo");

  window.academiaInfluArte = { contexto, pregunta, evidencia, objetivo, cuanto, paso, hallazgos, quienes, titulos, apodos, temas: () => tema("miedo"), conclusion, tema };
})();
