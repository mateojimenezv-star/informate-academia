/* Recurso «¿Cuánta desinformación sobre nutrición hay en redes?» (bloque «influ»): diapositivas interactivas.
   Se usa dentro de la Academia (textos editables) y en influencers.html (textos por defecto).
   Reutiliza la navegación de etiquetado.js (window.academiaLabel) y las clases de etiquetado.css, nutriscore.css y proteina.css.
   window.academiaInflu.html(slides) devuelve el marcado; mount(root) le da vida y devuelve { go, dispose }.
   Los textos vienen de data.js (influSlides); TODAS las cifras, las fuentes (SRC) y los rótulos están aquí. */
(() => {
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const R = t => window.academiaRich ? window.academiaRich.html(t) : esc(t);
  const para = t => window.academiaRich ? window.academiaRich.paras(t, "lbl-text") : esc(t).split(/\n+/).filter(Boolean).map(x => `<p class="lbl-text">${x}</p>`).join("");
  const nf = n => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ".");

  /* Fuentes. a: el estudio (JMIR Formative Research, 2026, e95982; acceso abierto). b: Vosoughi et al., citado por el estudio (ref. 3). */
  const SRC = {
    a: `Estudio de JMIR Formative Research, 2026;e95982. <a href="https://formative.jmir.org/2026/1/e95982" target="_blank" rel="noopener">formative.jmir.org/2026/1/e95982</a>`,
    b: `Vosoughi S, Roy D, Aral S. <i>Science.</i> 2018;359(6380):1146-1151. <a href="https://doi.org/10.1126/science.aap9559" target="_blank" rel="noopener">doi:10.1126/science.aap9559</a>`
  };
  const fine = (...k) => `<p class="ns-fine pr-ref">Fuente: ${k.map(x => SRC[x]).join(" · ")}</p>`;

  /* ---------- cifras del estudio ---------- */
  const DATA = {
    redes: 69,                                   /* % de la población mundial que usa redes (5.700 millones) */
    posts: { total: 37364, analizados: 1000, porCuenta: 10 },
    seguidores: [["250.000–499.000", 31], ["500.000–999.000", 25], ["1–2,9 millones", 30], ["3 millones o más", 14]],
    pais: [["EE. UU.", 83], ["Reino Unido", 13], ["Australia", 3], ["Alemania", 1]],
    /* títulos (no excluyentes: alguien puede estar en más de un grupo) */
    titulos: [
      { k: "ver", n: 24, b: "Título de nutrición verificable", t: "24 de 100. De ellos, 9 eran dietistas con credencial comprobada, 2 nutricionistas acreditados, 11 tenían un grado relacionado con la nutrición sin credencial profesional, 1 era médico con formación en nutrición y 1 tenía química y ciencia de los alimentos." },
      { k: "nover", n: 23, b: "Título de nutrición no reconocido", t: "23 de 100 usaban títulos de nutrición que no se podían comprobar o que no eran una acreditación profesional reconocida." },
      { k: "otra", n: 42, b: "Otra carrera", t: "42 de 100 tenían una carrera de otra cosa: medicina (14), quiropráctica (6), naturopatía (4), farmacia (2), fisioterapia (2), osteopatía, bioquímica, psicología y biomedicina (1 cada una). Saber de otra área no es saber de nutrición." },
      { k: "sin", n: 34, b: "Sin carrera conocida", t: "34 de 100 no tenían ninguna carrera universitaria que se pudiera identificar." }
    ],
    /* puntuaciones (3 a 15) y nº de publicaciones */
    notas: [[3, 315], [4, 86], [5, 24], [6, 242], [7, 118], [8, 47], [9, 59], [10, 28], [11, 26], [12, 46], [13, 6], [14, 2], [15, 1]],
    baja: 785, neutra: 47, alta: 168, videos: 81.5,
    productos: [["Suplementos", 76], ["Alimentos", 71], ["Libros propios", 63], ["Asesorías de pago", 46], ["Productos de «biohacking»", 22], ["Tienda en Amazon", 17]]
  };

  /* títulos y apodos que se ponían en el perfil (en inglés, como en el estudio) */
  const APODOS = [
    { e: "Certified nutritionist", s: "Nutricionista certificado", k: "t" },
    { e: "Holistic nutritionist", s: "Nutricionista holístico", k: "t" },
    { e: "Functional nutrition therapy practitioner", s: "Terapeuta en nutrición funcional", k: "t" },
    { e: "Nutrition coach", s: "Coach de nutrición", k: "t" },
    { e: "Registered holistic nutritionist", s: "Nutricionista holístico registrado", k: "t" },
    { e: "Board certified holistic nutritionist", s: "Nutricionista holístico con certificación", k: "t" },
    { e: "Biohacker", s: "Biohacker", k: "a" },
    { e: "Crunchy mom", s: "Mamá «natural»", k: "a" },
    { e: "Food ingredients detective", s: "Detective de ingredientes", k: "a" },
    { e: "Clean eating expert", s: "Experto en comer «limpio»", k: "a" },
    { e: "Cancer coach", s: "Coach del cáncer", k: "a" },
    { e: "Testosterone coach", s: "Coach de testosterona", k: "a" },
    { e: "Carnivore diet coach", s: "Coach de dieta carnívora", k: "a" },
    { e: "Food activist", s: "Activista de la comida", k: "a" },
    { e: "Human biologist", s: "Biólogo humano", k: "a" }
  ];
  /* las tres preguntas del estudio, de 1 a 5 */
  const CRIT = [
    { q: "¿Es coherente con la nutrición basada en la evidencia?", lo: "Nada", hi: "Totalmente" },
    { q: "¿Ayuda a entender la comida y su efecto en la salud, sin miedo ni prohibiciones innecesarias?", lo: "Nada", hi: "Mucho" },
    { q: "¿Contribuye a propagar desinformación?", lo: "Mucho", hi: "Nada" }
  ];
  const band = n => n <= 7 ? { k: "neg", b: "Baja calidad: desinformación", t: `${n} puntos. Con 7 o menos, el estudio la clasifica como desinformación.` }
    : n === 8 ? { k: "0", b: "Neutra", t: "8 puntos: ni baja ni alta calidad." }
    : { k: "pos", b: "Alta calidad", t: `${n} puntos. Con 9 o más, el estudio la considera de alta calidad.` };

  /* los cinco temas del análisis */
  const TC = { miedo: "#E5484D", salud: "#1FA463", abs: "#2F80ED", info: "#F2A20C", prod: "#E0457B" };
  const TEMAS = [
    { k: "miedo", b: "Alarmismo", d: "Palabras como «tóxico», «veneno» o «basura». Riesgos exagerados, sin buena evidencia detrás, y dichos con mucha seguridad. Miedo a los «químicos», a los aditivos y a los aceites de semillas. Y un tono de conspiración: «Te han mentido», «No quieren que lo sepas».",
      q: ["Nos están drogando y envenenando con 10.000 químicos sin regular.", "Los aceites de semillas se quedan alojados en tus tejidos."],
      s: "¿Te asusta? ¿Cita evidencia de calidad o solo afirma?" },
    { k: "salud", b: "Salutismo", d: "La salud como algo solo tuyo y moral: si enfermas, es por no haberte esforzado. Lo «natural», «orgánico» o «limpio» se presenta como mejor y más virtuoso. La comida, como alternativa a los tratamientos médicos, incluso para el cáncer.",
      q: ["Si comieras comida de verdad, el 99 % de tus problemas mejorarían.", "Tu salud es tu responsabilidad: si no lees las etiquetas, eliges la enfermedad."],
      s: "¿Te hace sentir culpable? ¿Vende lo natural como sinónimo de sano?" },
    { k: "abs", b: "Pensamiento absoluto", d: "Todo es blanco o negro: alimentos buenos o malos. Reglas rígidas con «nunca» y «todo el mundo». Una dieta concreta como la única forma correcta de comer, y quien no la sigue, «tonto».",
      q: ["Nunca bebas leche normal.", "El azúcar es una droga."],
      s: "¿Habla en «nunca», «siempre» o «todo el mundo»?" },
    { k: "info", b: "Información insuficiente", d: "Mensajes en parte ciertos, pero sin contexto ni explicación. Lo que le funciona a una persona contado como consejo para todos. Incluso al desmentir bulos, a veces se generaba más confusión.",
      q: ["Saltarse el desayuno es basura.", "Nadie engorda por comer demasiadas manzanas."],
      s: "¿Te explica por qué y para quién? ¿O solo es su experiencia?" },
    { k: "prod", b: "Promoción de productos", d: "La mayoría vendía algo, y casi nunca se marcaba como publicidad. Marcas «favoritas», códigos de descuento, «comenta esta palabra y te paso el enlace» o «no compres esto, compra esto otro».",
      q: ["Mi código vale para las dos marcas: ¡ahorra!", "Comenta «gominola» y te mando el enlace."],
      s: "¿Hay un código, un enlace o un producto «favorito»?" }
  ];

  const ICO = {
    miedo: `<path d="M12 3l9.5 17h-19z"/><path d="M12 10v4.5M12 17.5v.5"/>`,
    salud: `<path d="M12 20c-4.5 0-7-3-7-7 0-6 6-8.5 14-9 0 9-2.5 16-7 16zM5 21c2-5 5-8 9-10"/>`,
    abs: `<circle cx="12" cy="12" r="8.5"/><path d="M12 3.5v17" /><path class="if-fill" d="M12 3.5a8.5 8.5 0 0 0 0 17z"/>`,
    info: `<path d="M4 4h7v3a2 2 0 1 0 4 0V4h5v7h-3a2 2 0 1 0 0 4h3v5H4z"/>`,
    prod: `<path d="M3 12.5V4h8.5L21 13.5 13.5 21z"/><circle cx="7.5" cy="8" r="1.5"/>`
  };
  const ico = k => `<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">${ICO[k]}</svg>`;

  /* ---------- 1 · contexto: 100 personas, 69 con el móvil ---------- */
  const person = `<svg viewBox="0 0 20 28" aria-hidden="true" focusable="false"><circle cx="10" cy="6" r="5"/><path d="M2 27v-7a8 8 0 0 1 16 0v7z"/></svg>`;
  const ctxFig = () => `<div class="ns-panel pr-panel if-panel" style="--tint:#8E1B4C">
      <p class="ns-cap if-big"><b data-if-count="69">0</b><span> de cada 100 personas del mundo usan redes sociales</span></p>
      <div class="if-people" aria-hidden="true">${Array.from({ length: 100 }, (_, i) => `<i class="${i < DATA.redes ? "on" : ""}" style="--i:${i}">${person}</i>`).join("")}</div>
      ${fine("a", "b")}
    </div>`;

  /* ---------- 2 · la pregunta: ficha del estudio ---------- */
  const PREG = [[100, "influencers de nutrición"], [2, "redes: Instagram y TikTok"], [12, "meses de publicaciones"], [1000, "publicaciones analizadas"], [3, "criterios basados en la evidencia"]];
  const pregFig = () => `<div class="ns-panel pr-panel if-panel" style="--tint:#8E1B4C">
      <p class="if-study"><span>El estudio</span><cite lang="en">Nutrition in the Influencer Era: Content Analysis of Nutrition Information Shared by Macro- and Mega-Influencers on Instagram and TikTok</cite><small>JMIR Formative Research · 2026</small></p>
      <ul class="if-facts">${PREG.map(([n, t], i) => `<li style="--i:${i}"><b data-if-count="${n}">0</b><span>${t}</span></li>`).join("")}</ul>
      ${fine("a")}
    </div>`;

  /* ---------- 3 · qué es evidencia: la balanza ---------- */
  const DEF = [
    { b: "Desinformación", k: "neg", t: "Lo que mide el estudio: afirmar algo que contradice el peso de la evidencia científica del momento. No importa la intención: se mira lo que se dice, no por qué." },
    { b: "Bulo a sabiendas", k: "0", t: "Es un tipo de desinformación: algo falso que se difunde sabiendo que es falso. Como la intención es difícil de demostrar, el estudio no lo midió por separado." }
  ];
  const evFig = () => `<div class="ns-panel pr-panel if-panel" style="--tint:#1E7A4C" data-if-def>
      <svg class="if-scale" viewBox="0 0 320 180" role="img" aria-label="Una balanza: un estudio suelto pesa menos que el conjunto de la evidencia">
        <path class="if-sc-base" d="M140 172h40l-10-14h-20zM160 158V34"/>
        <g class="if-sc-beam">
          <path class="if-sc-bar" d="M50 34h220"/>
          <g transform="translate(70 34)"><path class="if-sc-str" d="M0 0l-30 58M0 0l30 58"/><path class="if-sc-pan" d="M-38 58h76a38 14 0 0 1-76 0z"/>
            <rect class="if-sc-w1" x="-10" y="38" width="20" height="20" rx="3"/><text class="if-sc-t" y="96" text-anchor="middle">Un estudio suelto</text></g>
          <g transform="translate(250 34)"><path class="if-sc-str" d="M0 0l-30 58M0 0l30 58"/><path class="if-sc-pan" d="M-38 58h76a38 14 0 0 1-76 0z"/>
            <g class="if-sc-w2"><rect x="-34" y="40" width="22" height="18" rx="3"/><rect x="-11" y="40" width="22" height="18" rx="3"/><rect x="12" y="40" width="22" height="18" rx="3"/><rect x="-22" y="22" width="22" height="18" rx="3"/><rect x="1" y="22" width="22" height="18" rx="3"/></g>
            <text class="if-sc-t" y="96" text-anchor="middle">Toda la evidencia</text></g>
        </g>
        <circle class="if-sc-pin" cx="160" cy="34" r="6"/>
      </svg>
      <ul class="if-chips" aria-label="Lo que se tiene en cuenta">${["Calidad", "Aplicabilidad", "Fortalezas", "Limitaciones"].map((x, i) => `<li style="--i:${i}">${x}</li>`).join("")}</ul>
      <div class="pr-seg" role="group" aria-label="Dos palabras parecidas">${DEF.map((d, i) => `<button type="button" data-if-def-b="${i}" aria-pressed="false">${esc(d.b)}</button>`).join("")}</div>
      <p class="pr-out ns-cap" role="status" aria-live="polite" data-if-def-out>¿Desinformación o bulo? Toca para ver la diferencia.</p>
      ${fine("a")}
    </div>`;

  /* ---------- 4 · el objetivo: dos mitades (¿cuánto?, ¿cómo?) y los 12 meses ---------- */
  const MESES = ["mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic", "ene", "feb", "mar"];
  const GOALS = [["¿Cuánto?", "Cuantificar el contenido de baja calidad, indicativo de desinformación."], ["¿Cómo?", "Describir de qué forma se cuenta esa desinformación."]];
  const goalFig = () => `<div class="ns-panel pr-panel if-panel if-obj" style="--tint:#8E1B4C">
      <div class="if-go">${GOALS.map(([h, t], i) => `<div class="if-go-${i ? "como" : "cuanto"}" style="--i:${i}"><b>${h}</b><p>${t}</p>${window.academiaInfluArte ? i ? window.academiaInfluArte.objetivo("selfie") : window.academiaInfluArte.objetivo("moviles") + window.academiaInfluArte.cuanto() : ""}</div>`).join("")}</div>
      <div class="if-year">
        <p class="if-year-n"><b data-if-count="12">0</b><span>meses</span></p>
        <ol aria-label="De marzo de 2024 a marzo de 2025">${MESES.map((m, i) => `<li style="--i:${i}"><span>${m}</span></li>`).join("")}</ol>
        <p class="if-year-y"><span>2024</span><span>2025</span></p>
      </div>
      ${fine("a")}
    </div>`;

  /* ---------- 4 · quiénes: embudo, seguidores y país ---------- */
  /* cómo se eligió la muestra (paso, explicación) y lo que dice cada flecha */
  const FLOW = [
    { n: "174", t: "personas respondieron a una encuesta", d: "Adultos que usaban Instagram o TikTok y hablaban inglés." },
    { n: "433", t: "influencers nominados", d: "Cada persona podía proponer hasta 5 cuentas de nutrición con más de 100.000 seguidores." },
    { n: "222", t: "cuentas distintas", d: "Muchas se repetían entre encuestas." },
    { n: "92", t: "cumplían los requisitos", d: "Cuenta pública de una persona, no de una marca, con más de 100.000 seguidores y publicaciones de nutrición en inglés durante los 12 meses." },
    { n: "162", t: "cuentas válidas en total", d: "Se sumaron las que encontraron con búsquedas propias en Instagram, TikTok y Google." },
    { n: "100", t: "con más seguidores: la muestra final", d: "60 venían de la encuesta y 40 de las búsquedas." }
  ];
  const ARROW = ["Punto de partida", "Nominaron", "Sin repetidos", "Con requisitos", "+ Búsquedas", "Por seguidores"];
  const WHO = ["Cómo los eligieron", "Seguidores", "País"];
  const bars = (rows, max, unit = "") => `<div class="if-bars">${rows.map(([l, n], i) => `<div class="if-bar" style="--v:${n / max};--i:${i}"><span class="if-bar-l">${esc(l)}</span><span class="if-bar-t"><i></i></span><b>${n}${unit}</b></div>`).join("")}</div>`;
  const cols = (rows, max) => `<ul class="if-cols">${rows.map(([l, n], i) => `<li style="--v:${n / max};--i:${i}"><b>${n}</b><i></i><span>${esc(l)}</span></li>`).join("")}</ul>`;
  const head = (n, t) => `<p class="if-head"><b>${n}</b><span>${t}</span></p>`;
  /* un punto por persona (paso 1) o por cuenta: se encienden tantos como la cifra del paso, sobre los 433 del máximo */
  const DOTS = 433, PER = 62;
  const dots = (from, to) => Array.from({ length: to - from }, (_, j) => { const i = from + j; return `M${5 + (i % PER) * 10} ${5 + Math.floor(i / PER) * 10}h0`; }).join("");
  const field = k => `<svg class="if-field" viewBox="0 0 ${PER * 10} ${Math.ceil(DOTS / PER) * 10}" aria-hidden="true" focusable="false"><path class="off" d="${dots(0, DOTS)}"/><path class="on" d="${dots(0, +FLOW[k].n)}"/></svg><p class="if-field-l">${k ? "Cada punto es una cuenta" : "Cada punto es una persona"}</p>`;
  const ico5 = k => window.academiaInfluArte ? window.academiaInfluArte.paso(k) : "";
  const step = k => { const s = FLOW[k]; return `<p class="if-step-n">${ico5(k)}<b>${s.n}</b></p><div><p class="if-step-k">Paso ${k + 1} de ${FLOW.length} · ${ARROW[k]}</p><p class="if-step-t">${esc(s.t)}</p><p class="if-step-d">${esc(s.d)}</p></div><div class="if-step-f">${field(k)}</div>`; };
  const whoFig = () => `<div class="ns-panel pr-panel if-panel if-who" style="--tint:#8E1B4C" data-if-who data-on="0" data-paso="0">
      <div class="pr-seg pr-seg3" role="group" aria-label="Ver">${WHO.map((w, i) => `<button type="button" data-if-who-b="${i}" aria-pressed="${i === 0}">${w}</button>`).join("")}</div>
      <div class="if-views">
        <div class="if-who-v" data-v="0">
          <ol class="if-rail">${FLOW.map((s, i) => `<li style="--i:${i}"><button type="button" data-if-step="${i}" aria-pressed="${i === 0}" aria-label="Paso ${i + 1}: ${s.n} ${esc(s.t)}">${ico5(i)}<span>${s.n}</span></button></li>`).join("")}</ol>
          <div class="if-step" data-if-step-v>${step(0)}</div>
          <p class="if-foot">Después: <b>${nf(DATA.posts.total)}</b> publicaciones en 12 meses y <b>${nf(DATA.posts.analizados)}</b> analizadas, ${DATA.posts.porCuenta} al azar por cuenta.</p>
        </div>
        <div class="if-who-v" data-v="1">${head(44, "de 100 eran mega influencers: más de 1 millón de seguidores")}${cols(DATA.seguidores, 31)}<p class="if-foot">Macro influencer: de 100.000 a 1 millón. Mega influencer: más de 1 millón.</p></div>
        <div class="if-who-v" data-v="2">${head(83, "de 100 eran de Estados Unidos")}${cols(DATA.pais, 83)}<p class="if-foot">Casi todos publicaban en inglés: en España los resultados no tienen por qué ser iguales.</p></div>
      </div>
      ${fine("a")}
    </div>`;

  /* ---------- 5 · títulos: 100 puntos ---------- */
  /* qué puntos se encienden en cada grupo (los grupos se solapan: se reparten sobre los 100 sin pretender que sean personas concretas) */
  const dotsFor = k => { const g = DATA.titulos.find(t => t.k === k); return g ? g.n : 0; };
  const titFig = () => `<div class="ns-panel pr-panel if-panel" style="--tint:#1E7A4C" data-if-tit data-on="ver">
      <p class="ns-cap if-big"><b data-if-tit-n>24</b><span data-if-tit-l> de 100: título de nutrición verificable</span></p>
      <div class="if-dots" aria-hidden="true">${Array.from({ length: 100 }, (_, i) => `<i style="--i:${i}"></i>`).join("")}</div>
      <div class="if-tabs" role="group" aria-label="Grupo">${DATA.titulos.map((t, i) => `<button type="button" data-if-tit-b="${t.k}" aria-pressed="${i === 0}"><b>${t.n}</b>${esc(t.b)}</button>`).join("")}</div>
      <p class="pr-out ns-cap" role="status" aria-live="polite" data-if-tit-out>${esc(DATA.titulos[0].t)}</p>
      <p class="ns-fine">Los grupos se solapan: hay quien tiene más de un título. Por eso no suman 100.</p>
      ${fine("a")}
    </div>`;

  /* ---------- 6 · apodos: el monigote y, alrededor, los títulos de sus perfiles ---------- */
  const apoList = (rows, from) => `<ul class="if-cast-l">${rows.map((a, i) => `<li class="if-nick if-nick-${(from + i) % 3}" style="--i:${from + i}">${esc(a.s)}</li>`).join("")}</ul>`;
  const apoFig = () => `<div class="if-cast">
      ${apoList(APODOS.slice(0, 3), 0)}
      ${apoList(APODOS.slice(3, 9), 3)}
      <div class="if-art">${window.academiaInfluArte ? window.academiaInfluArte.apodos() : ""}</div>
      ${apoList(APODOS.slice(9), 9)}
      ${fine("a")}
    </div>`;

  /* ---------- 7 · cómo lo midieron: tres deslizadores ---------- */
  const critFig = () => { const uid = "ifc" + Math.random().toString(36).slice(2, 7); return `<div class="ns-panel pr-panel if-panel if-mx" style="--tint:#8E1B4C" data-if-crit>
      <p class="ns-cap">Puntúa una publicación como lo hicieron ellos</p>
      ${CRIT.map((c, i) => `<div class="if-mx-q" role="radiogroup" aria-label="${esc(c.q)}" style="--i:${i}">
        <p><b>${i + 1}</b>${esc(c.q)}</p>
        <div class="if-mx-s">${[1, 2, 3, 4, 5].map(v => `<label style="--j:${v - 1}"${v <= 3 ? ' class="on"' : ""}><input type="radio" name="${uid}-${i}" value="${v}" data-if-crit-r="${i}"${v === 3 ? " checked" : ""} aria-label="${v} de 5"><span>${v}</span></label>`).join("")}</div>
        <p class="if-mx-e"><span>${c.lo}</span><span>${c.hi}</span></p></div>`).join("")}
      <div class="if-mx-r" role="status" aria-live="polite">
        <p class="if-mx-t"><b data-if-crit-n>9</b><span>de 15</span></p>
        <div><p data-if-crit-out></p>
          <div class="if-mx-g" aria-hidden="true"><i></i><i></i><i></i><em data-if-gauge></em></div>
          <p class="if-mx-l"><span>≤ 7 desinformación</span><span>8 neutra</span><span>≥ 9 alta</span></p></div>
      </div>
      ${fine("a")}
    </div>`; };

  /* ---------- 8 · lo que encontraron: histograma ---------- */
  const maxN = Math.max(...DATA.notas.map(x => x[1]));
  const findFig = () => `<div class="if-hold"><div class="ns-panel pr-panel if-panel if-res" style="--tint:#8E1B4C" data-if-hist>
      <p class="ns-cap if-big"><b data-if-count="78.5" data-if-suf=" %">0</b><span>de las 1.000 publicaciones eran desinformación</span></p>
      <div class="if-hist" role="group" aria-label="Publicaciones según su puntuación, de 3 a 15">${DATA.notas.map(([s, n], i) => `<button type="button" class="if-col if-col-${s <= 7 ? "neg" : s === 8 ? "0" : "pos"}" data-if-col="${i}" style="--v:${n / maxN};--i:${i}" aria-label="${s} puntos: ${n} publicaciones"><i></i><span>${s}</span></button>`).join("")}</div>
      <div class="if-legend"><span class="neg">Desinformación · ${DATA.baja}</span><span class="z">Neutra · ${DATA.neutra}</span><span class="pos">Alta calidad · ${DATA.alta}</span></div>
      <p class="pr-out ns-cap" role="status" aria-live="polite" data-if-hist-out>315 publicaciones, casi 1 de cada 3, sacaron la nota más baja posible: 3 puntos. Toca una barra.</p>
      <p class="ns-fine">El ${String(DATA.videos).replace(".", ",")} % eran vídeos.</p>
      ${fine("a")}
    </div>${window.academiaInfluArte ? window.academiaInfluArte.hallazgos() : ""}</div>`;

  /* ---------- 9 · cinco temas ---------- */
  const temaBody = t => `<div class="if-tema-h">${ico(t.k)}<b>${esc(t.b)}</b></div>
      <p class="ns-cap">${esc(t.d)}</p>
      ${t.k === "prod" ? bars(DATA.productos, 100, "%").replace('class="if-bars"', 'class="if-bars if-bars-s"') + `<p class="ns-fine">Porcentaje de los 100 influencers que vendían o promocionaban cada cosa.</p>` : ""}
      <div class="if-quotes">${t.q.map(q => `<blockquote>${esc(q)}</blockquote>`).join("")}</div>
      <p class="if-sign"><b>Pregúntate:</b> ${esc(t.s)}</p>`;
  const temasFig = () => `<div class="ns-panel pr-panel if-panel if-wide" style="--tint:#8E1B4C;--c:${TC.miedo}" data-if-tema>
      <div class="if-tema-tabs" role="tablist" aria-label="Los cinco temas">${TEMAS.map((t, i) => `<button type="button" role="tab" data-if-tema-b="${i}" aria-selected="${i === 0}" style="--i:${i};--c:${TC[t.k]}">${ico(t.k)}<span>${esc(t.b)}</span></button>`).join("")}</div>
      <div class="if-tema-v" role="tabpanel" data-if-tema-v>${temaBody(TEMAS[0])}</div>
      <p class="ns-fine">Frases traducidas y resumidas de las publicaciones que recoge el estudio.</p>
      ${fine("a")}
    </div>`;

  /* ---------- 10 · en definitiva: el filtro de 4 preguntas ---------- */
  const FILTRO = [
    { b: "¿Quién lo dice? ¿Puedo comprobar su título?", f: "¿Título?" },
    { b: "¿Me intenta asustar?", f: "Miedo" },
    { b: "¿Habla en «nunca» o «siempre»?", f: "Todo o nada" },
    { b: "¿Me vende algo?", f: "Código: AHORRA" }
  ];
  const endFig = () => `<div class="ns-panel pr-panel if-panel" style="--tint:#1E7A4C" data-if-end>
      <div class="if-post" aria-hidden="true">
        <div class="if-post-top"><i></i><span><b>@nutri.verdad</b><small>2,1 M seguidores</small></span></div>
        <div class="if-post-img"><svg viewBox="0 0 24 24">${ICO.miedo}</svg><b>«Lo que no quieren que sepas»</b></div>
        ${FILTRO.map((f, i) => `<span class="if-flag" data-if-flag="${i}">${esc(f.f)}</span>`).join("")}
      </div>
      <div class="if-check" role="group" aria-label="Cuatro preguntas antes de creerte una publicación">${FILTRO.map((f, i) => `<button type="button" data-if-chk="${i}" aria-pressed="false"><i aria-hidden="true"></i>${esc(f.b)}</button>`).join("")}</div>
      <p class="pr-out ns-cap" role="status" aria-live="polite" data-if-end-out>Pasa la publicación de ejemplo por las cuatro preguntas.</p>
      <p class="ns-fine">Límites del estudio: solo cuentas de más de 100.000 seguidores, sobre todo de EE. UU., en inglés, y sin las historias de Instagram.</p>
      ${fine("a")}
    </div>`;

  const RENDER = { contexto: ctxFig, pregunta: pregFig, evidencia: evFig, objetivo: goalFig, quienes: whoFig, titulos: titFig, apodos: apoFig, criterios: critFig, hallazgos: findFig, temas: temasFig, conclusion: endFig };

  function html(slides) {
    const fmt = x => (window.academiaLabel ? window.academiaLabel.fmt(x) : "");
    return `<section class="lbl ns pr inf" aria-roledescription="presentación" aria-label="¿Cuánta desinformación sobre nutrición hay en redes?" tabindex="-1">
      <div class="lbl-stage">
        ${slides.map((x, i) => {
          const fig = RENDER[x.id] ? RENDER[x.id]() : "";
          const note = x.note ? `<p class="ns-fine pr-note"><span>${R(x.note)}</span></p>` : "";
          const side = x.id === "criterios";
          return `<div class="lbl-slide ns-slide pr-slide if-slide-${x.id}${side ? " if-side" : ""}" data-slide="${x.id}" role="group" aria-roledescription="diapositiva" aria-label="${i + 1} de ${slides.length}"${fmt(x)}>
            <div class="lbl-copy"><p class="ns-eyebrow"><span>${String(i + 1).padStart(2, "0")}</span>${esc(String(x.name || "").split(" · ").pop())}</p><h2 class="lbl-h">${R(x.title)}</h2>${para(x.text)}${note}</div>
            ${fig ? x.id === "apodos" || x.id === "quienes" || x.id === "objetivo" || x.id === "hallazgos" || side ? `<figure class="lbl-fig">${fig}</figure>` : `<figure class="lbl-fig"><div class="if-scene2"${x.id === "titulos" ? " data-g=\"ver\"" : x.id === "conclusion" ? " data-n=\"0\"" : ""}><div class="if-art">${window.academiaInfluArte ? window.academiaInfluArte[x.id](x) : ""}${x.id === "hallazgos" ? `<p class="ns-fine if-fake-l">Cada ventana representa 1 de cada 10 publicaciones.</p>` : ""}</div>${fig}</div></figure>` : ""}</div>`;
        }).join("")}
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
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const $ = s => root.querySelector(s), $$ = s => [...root.querySelectorAll(s)];
    const raf = [];
    /* cifras que cuentan desde 0 cada vez que se entra en la diapositiva */
    const count = el => {
      const to = +el.dataset.ifCount, dec = String(to).includes(".") ? 1 : 0, show = v => { el.textContent = nf(v.toFixed(dec).replace(".", ",")) + (el.dataset.ifSuf || ""); };
      if (still) return show(to);
      const t0 = performance.now(), d = 1100;
      const step = t => { const p = Math.min(1, (t - t0) / d); show(to * (1 - Math.pow(1 - p, 3))); if (p < 1) raf.push(requestAnimationFrame(step)); };
      raf.push(requestAnimationFrame(step));
    };
    const enter = s => { s.querySelectorAll("[data-if-count]").forEach(count); };
    const mo = new MutationObserver(ms => ms.forEach(m => { if (m.target.matches(".lbl-slide") && !m.target.hidden) enter(m.target); }));
    $$(".lbl-slide").forEach(s => mo.observe(s, { attributes: true, attributeFilter: ["hidden"] }));
    $$(".lbl-slide").filter(s => !s.hidden).forEach(enter);

    /* 5 · títulos: encender puntos */
    const titSet = k => {
      const box = $("[data-if-tit]"); if (!box) return;
      const g = DATA.titulos.find(t => t.k === k), n = dotsFor(k);
      box.dataset.on = k;
      const sc = box.closest(".if-scene2"); if (sc) sc.dataset.g = k;
      box.querySelectorAll(".if-dots i").forEach((d, i) => d.classList.toggle("on", i < n));
      box.querySelector("[data-if-tit-n]").textContent = n;
      box.querySelector("[data-if-tit-l]").textContent = ` de 100: ${g.b.toLowerCase()}`;
      box.querySelectorAll("[data-if-tit-b]").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.ifTitB === k)));
      box.querySelector("[data-if-tit-out]").textContent = g.t;
    };
    titSet("ver");

    /* 8 · puntuación */
    const crit = () => {
      const box = $("[data-if-crit]"); if (!box) return;
      let s = 0;
      box.querySelectorAll(".if-mx-q").forEach(q => { const v = +q.querySelector("input:checked").value; s += v; q.querySelectorAll("label").forEach((l, j) => l.classList.toggle("on", j < v)); });
      const b = band(s);
      box.querySelector("[data-if-crit-n]").textContent = s;
      box.querySelector(".if-mx-r").dataset.k = b.k;
      box.querySelector("[data-if-crit-out]").textContent = b.b;
      box.querySelector("[data-if-gauge]").style.left = `${((s - 2.5) / 13) * 100}%`;
    };
    crit();
    const onInput = e => { if (e.target.matches("[data-if-crit-r]")) crit(); };

    /* 5 · el recorrido avanza solo hasta que se toca */
    let paso = 0, auto = 0;
    const goStep = k => {
      const box = $("[data-if-who]"); if (!box) return;
      paso = k; box.dataset.paso = k;
      box.querySelectorAll("[data-if-step]").forEach((b, i) => { b.setAttribute("aria-pressed", String(i === k)); b.parentElement.classList.toggle("done", i < k); });
      const v = box.querySelector("[data-if-step-v]"); v.innerHTML = step(k);
      v.classList.remove("in"); void v.offsetWidth; v.classList.add("in");
    };
    if (!still) auto = setInterval(() => { const box = $("[data-if-who]"); if (box && box.offsetParent && box.dataset.on === "0") goStep((paso + 1) % FLOW.length); }, 3200);

    const onClick = e => {
      const t = e.target.closest("button"); if (!t || !root.contains(t)) return;
      const d = t.dataset;
      if (d.ifDefB != null) {
        const box = t.closest("[data-if-def]"), x = DEF[+d.ifDefB];
        box.querySelectorAll("[data-if-def-b]").forEach(b => b.setAttribute("aria-pressed", String(b === t)));
        const o = box.querySelector("[data-if-def-out]"); o.dataset.k = x.k; o.textContent = x.t;
      } else if (d.ifWhoB != null) {
        const box = t.closest("[data-if-who]"); box.dataset.on = d.ifWhoB;
        box.querySelectorAll("[data-if-who-b]").forEach(b => b.setAttribute("aria-pressed", String(b === t)));
      } else if (d.ifStep != null) { clearInterval(auto); goStep(+d.ifStep); }
      else if (d.ifTitB != null) titSet(d.ifTitB);
      else if (d.ifCol != null) {
        const [s, n] = DATA.notas[+d.ifCol], b = band(s);
        $$("[data-if-col]").forEach(c => c.setAttribute("aria-pressed", String(c === t)));
        const o = $("[data-if-hist-out]"); o.dataset.k = b.k;
        o.textContent = `${s} puntos: ${n} publicaciones (${String(n / 10).replace(".", ",")} %). ${b.b}.`;
      } else if (d.ifTemaB != null) {
        const box = t.closest("[data-if-tema]");
        box.querySelectorAll("[data-if-tema-b]").forEach(b => b.setAttribute("aria-selected", String(b === t)));
        box.style.setProperty("--c", TC[TEMAS[+d.ifTemaB].k]);
        const v = box.querySelector("[data-if-tema-v]"); v.innerHTML = temaBody(TEMAS[+d.ifTemaB]);
        v.classList.remove("in"); void v.offsetWidth; v.classList.add("in");
        const art = box.closest(".if-scene2").querySelector(".if-art"); if (window.academiaInfluArte) art.innerHTML = window.academiaInfluArte.tema(TEMAS[+d.ifTemaB].k);
      } else if (d.ifChk != null) {
        const on = t.getAttribute("aria-pressed") !== "true"; t.setAttribute("aria-pressed", String(on));
        $(`[data-if-flag="${d.ifChk}"]`).classList.toggle("on", on);
        const n = $$("[data-if-chk][aria-pressed=true]").length, o = $("[data-if-end-out]");
        t.closest(".if-scene2").dataset.n = n;
        o.dataset.k = n === 4 ? "neg" : "0";
        o.textContent = n === 4 ? "Cuatro alarmas. Mucho alcance no es lo mismo que mucha evidencia: busca a un profesional con título que puedas comprobar."
          : n ? `${n} de 4 alarmas. Sigue preguntando.` : "Pasa la publicación de ejemplo por las cuatro preguntas.";
      }
    };
    root.addEventListener("click", onClick);
    root.addEventListener("input", onInput);
    return { go: base.go, dispose() { clearInterval(auto); mo.disconnect(); raf.forEach(cancelAnimationFrame); root.removeEventListener("click", onClick); root.removeEventListener("input", onInput); base.dispose(); } };
  }

  window.academiaInflu = { html, mount, DATA, SRC };
})();
