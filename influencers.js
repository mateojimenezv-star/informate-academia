/* Recurso «¿Cuánta desinformación sobre nutrición hay en redes?» (bloque «influ»): diapositivas interactivas.
   Se usa dentro de la Academia (textos editables) y en influencers.html (textos por defecto).
   Reutiliza la navegación de etiquetado.js (window.academiaLabel).
   window.academiaInflu.html(slides) devuelve el marcado; mount(root) le da vida y devuelve { go, dispose }.
   Los títulos y textos vienen de data.js (influSlides); las cifras, las fuentes (SRC) y los rótulos están aquí.
   Todo lo del estudio sale del artículo (Shine et al., JMIR Form Res 2026;10:e95982, acceso abierto CC BY 4.0). */
(() => {
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const R = t => window.academiaRich ? window.academiaRich.html(t) : esc(t);
  const para = t => window.academiaRich ? window.academiaRich.paras(t, "lbl-text") : esc(t).split(/\n+/).filter(Boolean).map(x => `<p class="lbl-text">${x}</p>`).join("");
  const nf = n => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ".");

  const SRC = {
    a: `Shine D, Knight-Agarwal C, O’Neil M, Fujita M, Minehan M. <i>JMIR Form Res.</i> 2026;10:e95982. <a href="https://formative.jmir.org/2026/1/e95982" target="_blank" rel="noopener">doi:10.2196/95982</a>`,
    b: `Vosoughi S, Roy D, Aral S. <i>Science.</i> 2018;359(6380):1146-1151 (noticias en Twitter). <a href="https://doi.org/10.1126/science.aap9559" target="_blank" rel="noopener">doi:10.1126/science.aap9559</a>`,
    c: `DataReportal, octubre de 2026. <a href="https://datareportal.com/social-media-users" target="_blank" rel="noopener">datareportal.com/social-media-users</a>`
  };
  const fine = (...k) => `<p class="ns-fine pr-ref">Fuente: ${k.map(x => SRC[x]).join(" · ")}</p>`;
  const panel = (body, extra = "") => `<div class="ns-panel pr-panel if-panel" style="--tint:#8E1B4C"${extra}>${body}</div>`;
  const count = (n, suf = "") => `<span data-if-count="${n}"${suf ? ` data-if-suf="${suf}"` : ""}>0</span>`;
  const bars = (rows, max, suf = "") => `<div class="if-bars">${rows.map(([l, n, k], i) => `<div class="if-bar${k ? " is-" + k : ""}" style="--v:${n / max};--i:${i}"><span>${esc(l)}</span><span><i></i></span><b>${n}${suf}</b></div>`).join("")}</div>`;

  /* ---------- 1 · contexto: el mundo, lleno en casi 7 de cada 10 partes (65 % de altura ≈ 69 % del área) ---------- */
  const globe = () => { const id = "ifg" + Math.random().toString(36).slice(2, 7); return `<svg class="if-globe" viewBox="0 0 200 200" role="img" aria-label="Casi 7 de cada 10 personas del mundo">
      <defs><clipPath id="${id}"><circle cx="100" cy="100" r="90"/></clipPath></defs>
      <circle class="if-gl-bg" cx="100" cy="100" r="90"/>
      <g clip-path="url(#${id})"><g class="if-gl-fill"><path class="if-gl-wave" d="M-180 73q22.5-9 45 0t45 0 45 0 45 0 45 0 45 0 45 0 45 0V200H-180z"/></g></g>
      <path class="if-gl-line" d="M10 100h180M22 55h156M22 145h156M100 10v180M100 10c-62 48-62 132 0 180M100 10c62 48 62 132 0 180"/>
      <circle class="if-gl-rim" cx="100" cy="100" r="90"/></svg>`; };
  const ctxFig = () => panel(`
    <div class="if-world">${globe()}
      <div><p class="if-hero"><b data-if-count="5810">0</b><span>millones de identidades de usuario</span></p>
        <p class="if-ratio">Casi <b>7 de cada 10</b> personas del mundo</p></div></div>
    <p class="ns-fine">Una identidad no siempre es una persona: hay cuentas duplicadas.</p>
    ${fine("c", "b")}`);

  /* ---------- 2 · las dos preguntas del estudio: ¿cuánto? y ¿cómo? ---------- */
  const GOALS = [["¿Cuánto?", "Cuantificar el contenido de baja calidad, indicativo de desinformación."], ["¿Cómo?", "Describir de qué forma se cuenta esa desinformación."]];
  const goFig = () => `<div class="if-go">${GOALS.map(([h, t], i) => `<div class="if-go-${i ? "como" : "cuanto"}" style="--i:${i}"><b>${h}</b><p>${t}</p>${window.academiaInfluArte ? i ? window.academiaInfluArte.objetivo("selfie") : window.academiaInfluArte.objetivo("moviles") + window.academiaInfluArte.cuanto() : ""}</div>`).join("")}</div>`;

  /* ---------- 2 · la pregunta ---------- */
  const PREG = [[100, "influencers de nutrición"], [2, "redes: Instagram y TikTok"], [12, "meses de publicaciones"], [1000, "publicaciones analizadas"]];
  const pregFig = () => panel(`
    <p class="if-study"><span>El estudio</span><cite lang="en">Nutrition in the Influencer Era: Content Analysis of Nutrition Information Shared by Macro- and Mega-Influencers on Instagram and TikTok</cite><small>JMIR Formative Research · 2026</small></p>
    <ul class="if-facts">${PREG.map(([n, t], i) => `<li class="if-in" style="--i:${i}"><b class="if-num">${count(n)}</b><span>${t}</span></li>`).join("")}</ul>
    ${fine("a")}`);

  /* ---------- 3 · qué se midió ---------- */
  const art = (k, ...a) => window.academiaInfluArte ? window.academiaInfluArte[k](...a) : "";
  const stage = (scene, body, cls = "") => `<div class="if-stage ${cls}" data-n="0"><div class="if-scene">${scene}</div>${panel(body)}</div>`;
  const evFig = () => stage(art("balanza"), `
    <ul class="if-vs">
      <li class="if-in" style="--i:0"><em lang="en">misinformation</em><strong>Desinformación</strong>Contradice el peso de la evidencia, haya o no intención.</li>
      <li class="if-in" style="--i:3"><em lang="en">disinformation</em><strong>Bulo intencionado</strong>Se difunde a sabiendas, para engañar. No se midió.</li>
    </ul>
    <p class="ns-cap">La evidencia se sopesaba por:</p>
    <ul class="if-chips">${["Calidad", "Aplicabilidad", "Fortalezas", "Limitaciones"].map((x, i) => `<li class="if-in" style="--i:${5 + i * 2}">${x}</li>`).join("")}</ul>
    ${fine("a")}`);

  /* ---------- 4 · cómo se midió ---------- */
  const CRIT = [["Coherencia", "¿Encaja con la práctica nutricional basada en la evidencia?"], ["Utilidad", "¿Ayuda a entender la comida y la salud sin miedo ni prohibiciones innecesarias?"], ["Riesgo", "¿Contribuye a propagar desinformación?"]];
  const metFig = () => `<div class="if-stage if-col1"><div class="if-scene">${art("cadena")}</div>${panel(`
    <ul class="if-steps">${[[37364, "publicaciones recogidas"], [1000, "al azar: 10 por cuenta"], [2, "investigadores por separado, y un tercero desempata"]].map(([n, t], i) => `<li class="if-in" style="--i:${i}"><b class="if-num">${count(n)}</b>${t}</li>`).join("")}</ul>
    <ol class="if-crit">${CRIT.map(([h, t], i) => `<li class="if-in" style="--i:${i + 3}"><div><strong>${h}</strong>${t}</div><span class="if-score" aria-hidden="true">${[0, 1, 2, 3, 4].map(j => `<i style="--j:${i * 5 + j}"></i>`).join("")}</span></li>`).join("")}</ol>
    <p class="ns-fine">Antes, 10 nutricionistas y dietistas probaron los criterios con 20 publicaciones: acuerdo considerable (κ de Fleiss = 0,62).</p>
    ${fine("a")}`)}</div>`;

  /* ---------- 5 · el resultado ---------- */
  const NOTAS = [[3, 315], [4, 86], [5, 24], [6, 242], [7, 118], [8, 47], [9, 59], [10, 28], [11, 26], [12, 46], [13, 6], [14, 2], [15, 1]];
  const band = s => s <= 7 ? "neg" : s === 8 ? "0" : "pos";
  const BAND = { neg: "Desinformación", 0: "Neutra", pos: "Alta calidad" };
  /* 100 casillas de 10 publicaciones: la parte de cada color que cae dentro de la casilla i */
  const tile = i => { const p = v => Math.max(0, Math.min(100, (v - i) * 100)); return `<i style="--i:${i};--a:${p(78.5)}%;--b:${p(83.2)}%"></i>`; };
  const resFig = () => `<div class="if-hold">${panel(`
    <div class="if-res-a"><p class="ns-cap">Cada casilla son 10 publicaciones</p>
      <div class="if-mosaic" aria-hidden="true">${Array.from({ length: 100 }, (_, i) => tile(i)).join("")}</div>
      <div class="if-legend"><span class="neg">Desinformación · ${count(785)}</span><span>Neutra · ${count(47)}</span><span class="pos">Alta calidad · ${count(168)}</span></div></div>
    <div class="if-res-b"><p class="ns-cap">Notas obtenidas, de 3 a 15</p>
      <div class="if-hist" role="group" aria-label="Publicaciones según su puntuación">${NOTAS.map(([s, n], i) => `<button type="button" class="if-col if-col-${band(s)}" data-if-col="${i}" style="--v:${n / 315};--i:${i}" aria-pressed="false" aria-label="${s} puntos: ${n} publicaciones"><i></i><span>${s}</span></button>`).join("")}</div>
      <p class="pr-out ns-cap" role="status" aria-live="polite" data-if-hist-out>Toca una barra. La más alta es la nota mínima.</p></div>
    ${fine("a")}`)}${art("hallazgos")}</div>`;

  /* ---------- 6 · quién publica ---------- */
  const TITULOS = [
    { b: "Verificable", n: 24, t: "24 de 100 tenían una titulación en nutrición comprobable. Solo 9 eran dietistas y 2 nutricionistas con credencial verificada.", leaf: 1 },
    { b: "No reconocido", n: 23, t: "23 usaban títulos de nutrición que no se podían comprobar o que no eran una acreditación profesional reconocida." },
    { b: "Otra área", n: 42, t: "42 tenían titulación en otra cosa: medicina (14), quiropráctica (6), naturopatía (4) y otras. Saber de otra área no es saber de nutrición." },
    { b: "Sin título", n: 34, t: "34 no tenían ninguna titulación universitaria conocida." }
  ];
  const NICKS = ["cancer coach", "carnivore diet coach", "testosterone coach", "biohacker", "crunchy mom", "clean eating expert", "food ingredients detective", "human biologist", "food activist", "holistic health coach"];
  const person2 = `<svg viewBox="0 0 20 28" aria-hidden="true" focusable="false"><circle cx="10" cy="6" r="5"/><path d="M2 27v-7a8 8 0 0 1 16 0v7z"/></svg>`;
  const marquee = (list, cls) => `<div class="if-marq ${cls}"><ul lang="en">${[...list, ...list].map(x => `<li>${x}</li>`).join("")}</ul></div>`;
  const whoFig = () => stage(art("diploma"), `
    <div class="if-tabs if-tabs4" role="group" aria-label="Tipo de titulación">${TITULOS.map((t, i) => `<button type="button" data-if-tit="${i}" aria-pressed="${i === 0}"><b>${t.n}</b>${t.b}</button>`).join("")}</div>
    <div class="if-crowd is-leaf" data-if-crowd aria-hidden="true">${Array.from({ length: 100 }, (_, i) => `<i class="${i < 24 ? "on" : ""}" style="--i:${i}">${person2}</i>`).join("")}</div>
    <p class="pr-out ns-cap" role="status" aria-live="polite" data-if-tit-out>${TITULOS[0].t}</p>
    <p class="ns-fine">Los grupos se solapan: por eso no suman 100. Así se presentaban algunos:</p>
    ${marquee(NICKS.slice(0, 5), "")}${marquee(NICKS.slice(5), "is-back")}
    ${fine("a")}`);

  /* ---------- 7 · cinco temas ---------- */
  const PRODUCTOS = [["Suplementos", 76], ["Alimentación", 71], ["Libros propios", 63], ["Asesorías de pago", 46], ["«Biohacking»", 22], ["Tienda en Amazon", 17]];
  const TEMAS = [
    { k: "miedo", b: "Alarmismo", en: "fearmongering", d: "Palabras como «tóxico» o «veneno», riesgos inflados y relatos de conspiración. Incluye quimiofobia: miedo irracional a lo «químico».", q: "Nos están drogando y envenenando en masa con 10.000 químicos casi sin regular.", s: "¿Intenta asustarte?" },
    { k: "salud", b: "Salutismo", en: "healthism", d: "La salud como deber moral de cada uno. Lo «natural» o «limpio» sería superior, y la comida, una alternativa al tratamiento médico.", q: "Si comieras comida de verdad, el 99 % de tus problemas mejorarían.", s: "¿Te culpa por enfermar?" },
    { k: "abs", b: "Absolutismo", en: "absolutist ideology", d: "Alimentos buenos o malos, reglas rígidas y una sola dieta correcta.", q: "Nunca bebas leche normal.", s: "¿Habla de «siempre» o «nunca»?" },
    { k: "info", b: "Falta de información", en: "insufficient information", d: "Mensajes en parte ciertos, pero sin contexto. Lo que le va bien a uno, contado como consejo para todos.", q: "Nadie engorda por comer demasiadas manzanas.", s: "¿Explica por qué y para quién?" },
    { k: "prod", b: "Venta de productos", en: "product promotion", d: "Códigos, enlaces y marcas «favoritas», casi siempre sin avisar de que es publicidad.", q: "Comenta «gominola» y te envío el enlace.", s: "¿Hay algo que comprar?" }
  ];
  const temaBody = i => { const t = TEMAS[i]; return `
    <p class="ns-cap"><strong>${t.b}</strong> · <em lang="en">${t.en}</em></p>
    <p class="ns-cap">${t.d}</p>
    <div class="if-phone"><p class="if-phone-top"><i></i><span>@nutri.verdad</span></p><blockquote>«${esc(t.q)}»</blockquote><p class="if-phone-like" aria-hidden="true">♥ 48,2 mil · comentarios 1.930</p></div>
    ${i === 4 ? bars(PRODUCTOS, 100, " %") : ""}
    <p class="if-sign"><b>Pregúntate:</b> ${t.s}</p>`; };
  const temasFig = () => stage(`<div data-if-tema-art>${art("tema", "miedo")}</div>`, `
    <div class="if-tabs" role="tablist" aria-label="Los cinco temas">${TEMAS.map((t, i) => `<button type="button" role="tab" data-if-tema="${i}" aria-selected="${i === 0}">${t.b}</button>`).join("")}</div>
    <div class="if-tema" role="tabpanel" data-if-tema-v>${temaBody(0)}</div>
    <p class="ns-fine">Frases traducidas de publicaciones que cita el estudio.</p>
    ${fine("a")}`, "if-temas");

  /* ---------- 8 · por qué convence ---------- */
  const PORQUE = [
    ["emo", "Emoción", "Con miedo o ira pensamos con menos calma."],
    ["nat", "Lo «natural»", "Se prefirió la vitamina C natural a la sintética, aun sabiendo que eran iguales."],
    ["his", "Historias", "Un testimonio emotivo suele pesar más que un dato."],
    ["ver", "«La verdad oculta»", "Quien dice destaparla parece más auténtico."],
    ["cer", "Cercanía", "La confianza con quien seguimos puede empujar a comprar."]
  ];
  const whyFig = () => `<div class="if-stage if-col1">${panel(`
    <ul class="if-why">${PORQUE.map(([k, h, t], i) => `<li class="if-in" style="--i:${i * 2}">${art("icono", k)}<strong>${h}</strong>${t}</li>`).join("")}</ul>
    <div class="if-net">${art("contagio")}</div>
    <p class="ns-cap">En Twitter, las noticias falsas llegaron más lejos y más rápido que las verdaderas. No se midió con publicaciones de nutrición.</p>
    ${fine("a", "b")}`)}</div>`;

  const ICO = {
    miedo: `<path d="M12 3l9.5 17h-19z"/><path d="M12 10v4.5M12 17.5v.5"/>`
  };

  /* ---------- 9 · en definitiva: el filtro de 4 preguntas ---------- */
  const FILTRO = [
    { b: "¿Quién lo dice? ¿Puedo comprobar su título?", f: "¿Título?" },
    { b: "¿Me intenta asustar?", f: "Miedo" },
    { b: "¿Habla en «nunca» o «siempre»?", f: "Todo o nada" },
    { b: "¿Me vende algo?", f: "Código: AHORRA" }
  ];
  const endFig = () => stage(art("conclusion"), `
    <div class="if-post" aria-hidden="true">
      <div class="if-post-top"><i></i><span><b>@nutri.verdad</b><small>2,1 M seguidores</small></span></div>
      <div class="if-post-img"><svg viewBox="0 0 24 24">${ICO.miedo}</svg><b>«Lo que no quieren que sepas»</b><u class="if-scan"></u>${[0, 1, 2, 3].map(i => `<s style="--i:${i}">♥</s>`).join("")}</div>
      ${FILTRO.map((f, i) => `<span class="if-flag" data-if-flag="${i}">${f.f}</span>`).join("")}
    </div>
    <div class="if-check" role="group" aria-label="Cuatro preguntas antes de creerte una publicación">${FILTRO.map((f, i) => `<button type="button" class="if-in" style="--i:${i * 2}" data-if-chk="${i}" aria-pressed="false"><i aria-hidden="true"></i>${f.b}</button>`).join("")}</div>
    <p class="pr-out ns-cap" role="status" aria-live="polite" data-if-end-out>Pasa la publicación por las cuatro preguntas.</p>
    <p class="ns-fine">Límites del estudio: solo cuentas de más de 100.000 seguidores, sobre todo de EE. UU., en inglés, y sin las historias de Instagram.</p>
    ${fine("a")}`, "if-end");

  const RENDER = { contexto: ctxFig, pregunta: pregFig, evidencia: evFig, metodo: metFig, resultado: resFig, quienes: whoFig, temas: temasFig, porque: whyFig, conclusion: endFig };
  /* diapositivas con ilustración al lado de la figura */
  const ART = { pregunta: "" };

  function html(slides) {
    const fmt = x => (window.academiaLabel ? window.academiaLabel.fmt(x) : "");
    return `<section class="lbl ns pr inf" aria-roledescription="presentación" aria-label="¿Cuánta desinformación sobre nutrición hay en redes?" tabindex="-1">
      <div class="lbl-stage">
        ${slides.map((x, i) => {
          let fig = RENDER[x.id] ? RENDER[x.id]() : "";
          if (fig && x.id in ART) fig = `<div class="if-scene2"${ART[x.id]}><div class="if-art">${window.academiaInfluArte ? window.academiaInfluArte[x.id](x) : ""}</div>${fig}</div>`;
          if (fig && x.id === "pregunta") fig += goFig();
          const note = x.note ? `<p class="ns-fine pr-note"><span>${R(x.note)}</span></p>` : "";
          return `<div class="lbl-slide ns-slide pr-slide if-slide-${x.id}" data-slide="${x.id}" role="group" aria-roledescription="diapositiva" aria-label="${i + 1} de ${slides.length}"${fmt(x)}>
            <div class="lbl-copy"><p class="ns-eyebrow"><span>${String(i + 1).padStart(2, "0")}</span>${esc(String(x.name || "").split(" · ").pop())}</p><h2 class="lbl-h">${R(x.title)}</h2>${para(x.text)}${note}</div>
            ${fig ? `<figure class="lbl-fig">${fig}</figure>` : ""}</div>`;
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
    const run = el => {
      const to = +el.dataset.ifCount, dec = String(to).includes(".") ? 1 : 0, show = v => { el.textContent = nf(v.toFixed(dec).replace(".", ",")) + (el.dataset.ifSuf || ""); };
      if (still) return show(to);
      const t0 = performance.now(), d = 1100;
      const tick = t => { const p = Math.max(0, Math.min(1, (t - t0) / d)); show(to * (1 - Math.pow(1 - p, 3))); if (p < 1) raf.push(requestAnimationFrame(tick)); };
      raf.push(requestAnimationFrame(tick));
    };
    const enter = s => s.querySelectorAll("[data-if-count]").forEach(run);
    const mo = new MutationObserver(ms => ms.forEach(m => { if (m.target.matches(".lbl-slide") && !m.target.hidden) enter(m.target); }));
    $$(".lbl-slide").forEach(s => mo.observe(s, { attributes: true, attributeFilter: ["hidden"] }));
    $$(".lbl-slide").filter(s => !s.hidden).forEach(enter);

    /* los cinco temas pasan solos hasta que se toca uno */
    let tema = 0, auto = 0;
    const setTema = i => {
      const v = $("[data-if-tema-v]"); if (!v) return;
      tema = i;
      $$("[data-if-tema]").forEach((b, k) => b.setAttribute("aria-selected", String(k === i)));
      v.innerHTML = temaBody(i); v.classList.remove("in"); void v.offsetWidth; v.classList.add("in");
      $("[data-if-tema-art]").innerHTML = art("tema", TEMAS[i].k);
    };
    if (!still) auto = setInterval(() => { const v = $("[data-if-tema-v]"); if (v && v.offsetParent) setTema((tema + 1) % TEMAS.length); }, 5000);

    const onClick = e => {
      const t = e.target.closest("button"); if (!t || !root.contains(t)) return;
      const d = t.dataset;
      if (d.ifCol != null) {
        const [s, n] = NOTAS[+d.ifCol];
        $$("[data-if-col]").forEach(c => c.setAttribute("aria-pressed", String(c === t)));
        $("[data-if-hist-out]").textContent = `${s} puntos: ${n} publicaciones (${String(n / 10).replace(".", ",")} %). ${BAND[band(s)]}.`;
      } else if (d.ifTit != null) {
        const x = TITULOS[+d.ifTit], c = $("[data-if-crowd]");
        $$("[data-if-tit]").forEach(b => b.setAttribute("aria-pressed", String(b === t)));
        c.classList.toggle("is-leaf", !!x.leaf);
        c.querySelectorAll("i").forEach((p, k) => p.classList.toggle("on", k < x.n));
        $("[data-if-tit-out]").textContent = x.t;
      } else if (d.ifTema != null) { clearInterval(auto); setTema(+d.ifTema); }
      else if (d.ifChk != null) {
        const on = t.getAttribute("aria-pressed") !== "true"; t.setAttribute("aria-pressed", String(on));
        $(`[data-if-flag="${d.ifChk}"]`).classList.toggle("on", on);
        const n = $$("[data-if-chk][aria-pressed=true]").length, o = $("[data-if-end-out]");
        t.closest(".if-stage").dataset.n = n;
        o.dataset.k = n === 4 ? "neg" : "0";
        o.textContent = n === 4 ? "Cuatro alarmas. Mucho alcance no es mucha evidencia: busca a un profesional con un título que puedas comprobar."
          : n ? `${n} de 4 alarmas. Sigue preguntando.` : "Pasa la publicación por las cuatro preguntas.";
      }
    };
    root.addEventListener("click", onClick);
    return { go: base.go, dispose() { clearInterval(auto); mo.disconnect(); raf.forEach(cancelAnimationFrame); root.removeEventListener("click", onClick); base.dispose(); } };
  }

  window.academiaInflu = { html, mount, SRC };
})();
