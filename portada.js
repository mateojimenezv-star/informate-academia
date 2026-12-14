/* Portada pública: una sola página. Primera pantalla: titular, datos sobre una foto de cocina a toda pantalla.
   TODO lo visible sale de un objeto (DEFAULTS o lo publicado en acad_settings, clave «portada»).
   Edición en dos sitios a la vez: escribiendo encima de la página, y en el panel lateral. */
window.Portada = (() => {
  const KEY = "portada", DRAFT = "portada-borrador-v2";

  const DEFAULTS = {
    marca: { nombre: "informate.nutrición", logo: "assets/mateo-avatar.jpg" },
    menu: { boton: "Entrar" },
    hero: {
      titulo1: "Come mejor.", titulo2: "Decide con evidencia.",
      texto: "Soy Mateo, dietista-nutricionista. Aquí tienes tu planificación semana a semana y recursos para entender lo que comes, sin promesas milagro.",
      boton1: "Entrar a la Academia",
      foto: "assets/portada/cocina.svg",
      alt: "Nevera de acero inoxidable de tres puertas en una cocina de madera con luz cálida",
      voltear: false,
      retrato: "assets/mateo-retrato.jpg", retratoAlt: "Mateo, dietista-nutricionista", firma: "Mateo · Dietista-nutricionista",
      nota: "Mejorar tu salud empieza aquí",
      fotoTam: "150",
      stats: [
        { icono: "📚", v: "5", t: "Recursos interactivos" },
        { icono: "🔗", v: "1", t: "Enlace para todo" },
        { icono: "📅", v: "Semanal", t: "Planificación" },
        { icono: "🚫", v: "0", t: "Promesas milagro" }
      ]
    },
    acceso: { titulo: "Infórmate Academia", texto: "Tu planificación nutricional, semana a semana, siempre en el mismo enlace." },
    estilos: {},
    mover: {},
    pie: { aviso: "La información de esta web es divulgativa y no sustituye una consulta individual.", texto: "© informate.nutrición", legal: "Aviso legal y privacidad" },
    colores: {
      oscuro: { fondo: "#0A1A12", superficie: "#12261B", letra: "#F3F7F1", acento: "#9BD94A", botonTexto: "#0A1A12" },
      claro: { fondo: "#F3F7EF", superficie: "#FFFFFF", letra: "#10211A", acento: "#2E6B2A", botonTexto: "#FFFFFF" },
      tipografia: "Bricolage Grotesque"
    }
  };

  const GROUPS = [["marca", "Marca"], ["menu", "Botón superior"], ["hero", "Primera pantalla"], ["acceso", "Formulario de acceso"], ["pie", "Pie de página"], ["colores", "Colores y letra"]];
  const LABELS = {
    nombre: "Nombre de la marca", logo: "Logotipo o foto pequeña", boton: "Texto del botón", titulo1: "Título · línea 1", titulo2: "Título · línea 2 (en color)",
    texto: "Texto", boton1: "Botón principal", stats: "Datos de la franja", icono: "Icono", v: "Valor", t: "Rótulo",
    fotoTam: "Tamaño de tu foto", retrato: "Tu foto (círculo en el margen derecho)", retratoAlt: "Descripción de tu foto", firma: "Texto junto a tu foto", nota: "Texto de la flecha (a la derecha de la nevera)", icono: "Icono (palabra o emoji, p. ej. 🥗)",
    titulo: "Título", foto: "Foto de fondo (cocina)", alt: "Descripción de la foto", voltear: "Voltear la foto en espejo", aviso: "Aviso sanitario", legal: "Enlace legal",
    oscuro: "Modo oscuro", claro: "Modo claro", fondo: "Fondo", superficie: "Tarjetas", letra: "Letra", acento: "Acento (titular, datos, botón)", botonTexto: "Letra del botón", tipografia: "Letra de los títulos"
  };
  const FONTS = ["Bricolage Grotesque", "Instrument Serif", "Fraunces", "Newsreader", "Space Grotesk", "Hanken Grotesk"];
  const ICONS = {
    hoja: '<path d="M5 19c0-9 5-14 14-14 0 9-5 14-14 14zM5 19c3-5 6-8 10-10"/>',
    libro: '<path d="M5 4h10a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3zM5 17a3 3 0 0 1 3-3h10"/>',
    persona: '<circle cx="12" cy="8" r="3.5"/><path d="M5 20c0-4 3-6.5 7-6.5s7 2.5 7 6.5"/>',
    check: '<circle cx="12" cy="12" r="8.5"/><path d="M8.5 12.3l2.4 2.4 4.6-5"/>'
  };
  const IMAGES = ["logo", "foto", "retrato"], LONG = ["texto", "aviso"];

  const clone = o => JSON.parse(JSON.stringify(o));
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const imgUrl = u => /^(https?:\/\/|assets\/|data:image\/(png|jpe?g|webp);)/i.test(u || "") ? esc(u) : "";
  /* un icono es una palabra de la lista (libro, check…), un emoji que escribas o la dirección de una imagen */
  const icon = n => {
    const k = String(n ?? "").trim();
    if (ICONS[k]) return `<svg viewBox="0 0 24 24" aria-hidden="true">${ICONS[k]}</svg>`;
    if (/^(https?:\/\/|assets\/|data:image\/)/i.test(k)) return `<img class="pt-ico-img" src="${imgUrl(k)}" alt="" width="24" height="24">`;
    if (k) return `<span class="pt-emo" aria-hidden="true">${esc(k)}</span>`;
    return `<svg viewBox="0 0 24 24" aria-hidden="true">${ICONS.hoja}</svg>`;
  };
  const arrow = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';

  const isObj = v => v && typeof v === "object" && !Array.isArray(v);
  /* lo guardado se mezcla con lo de serie: un campo nuevo nunca sale vacío; lo que ya no existe se ignora */
  function merge(def, saved) {
    if (isObj(def) && !Object.keys(def).length) return isObj(saved) ? clone(saved) : {};   /* mapa libre: alineaciones */
    if (!isObj(def)) return saved === undefined || saved === null || Array.isArray(def) !== Array.isArray(saved) ? clone(def) : saved;
    const out = {};
    for (const k of Object.keys(def)) out[k] = isObj(def[k]) ? merge(def[k], isObj(saved) ? saved[k] : undefined) : (saved && saved[k] !== undefined && typeof saved[k] === typeof def[k] ? saved[k] : clone(def[k]));
    return out;
  }
  const valid = d => {
    if (!(d && d.hero && Array.isArray(d.hero.stats))) return null;
    /* borradores con la foto de cocina anterior: pasan a la nueva */
    if (String(d.hero.foto).includes("photo-1601760562234")) { delete d.hero.foto; delete d.hero.alt; delete d.hero.voltear; }
    /* borradores y publicaciones con los iconos antiguos: pasan al emoticono que corresponde a cada dato */
    const EMO = { "Recursos interactivos": "📚", "Enlace para todo": "🔗", "Planificación": "📅", "Promesas milagro": "🚫" };
    d.hero.stats.forEach(x => { if (EMO[x.t] && (!x.icono || ICONS[x.icono])) x.icono = EMO[x.t]; });
    return merge(DEFAULTS, d);
  };
  const get = (o, p) => p.split(".").reduce((a, k) => (a == null ? a : a[k]), o);
  function set(o, p, v) { const ks = p.split("."), last = ks.pop(); ks.reduce((a, k) => a[k], o)[last] = v; }

  let data = clone(DEFAULTS), sb = null, root, panel, editing = false, dirty = false, opened = new Set(["hero"]);

  async function load(client) {
    sb = client;
    try {
      if (sb) { const { data: row } = await sb.from("acad_settings").select("value").eq("key", KEY).maybeSingle(); data = valid(row && JSON.parse(row.value)) || clone(DEFAULTS); }
      else data = valid(JSON.parse(localStorage.getItem(KEY))) || clone(DEFAULTS);
    } catch (e) { console.warn("Portada: se usan los textos por defecto", e); data = clone(DEFAULTS); }
    return data;
  }

  /* ---------- la página ---------- */
  const hex = c => /^#[0-9a-f]{6}$/i.test(c);
  function theme() {
    const c = data.colores, map = { fondo: "bg", superficie: "surf", letra: "ink", acento: "acc", botonTexto: "btn" };
    for (const [m, pre] of [["oscuro", "d"], ["claro", "l"]]) for (const [k, v] of Object.entries(map)) if (hex(c[m][k])) root.style.setProperty(`--${pre}-${v}`, c[m][k]);
    root.style.setProperty("--pt-display", `"${FONTS.includes(c.tipografia) ? c.tipografia : FONTS[0]}", "Hanken Grotesk", system-ui, sans-serif`);
  }

  const e = p => `data-e="${p}"`;
  const R = v => window.academiaRich.html(v);   /* texto con formato: [b], [c=#hex], [t=150], [f=serif] */

  function render() {
    theme();
    const d = data, h = d.hero, m = d.marca;
    const pg = root.querySelector(".pt-page"); if (!pg) return;
    pg.innerHTML = `
    <a class="pt-skip" href="#pt-main">Saltar al contenido</a>
    <header class="pt-top" data-g="marca"><div class="pt-wrap pt-top-in">
      <a class="pt-brand" href="#inicio">${imgUrl(m.logo) ? `<img src="${imgUrl(m.logo)}" alt="" width="40" height="40">` : ""}<b translate="no" ${e("marca.nombre")}>${R(m.nombre)}</b></a>
      <button type="button" class="pt-btn pt-sm" data-act="open"><span ${e("menu.boton")}>${R(d.menu.boton)}</span>${arrow}</button>
      <button type="button" class="pt-mode" data-mode aria-label="Cambiar entre modo claro y oscuro"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8"/><path d="M12 4a8 8 0 0 1 0 16z" fill="currentColor"/></svg></button>
    </div></header>
    <main id="pt-main" tabindex="-1">
    <section class="pt-hero" id="inicio" data-g="hero">
      <div class="pt-hero-bg">${imgUrl(h.foto) ? `<img src="${imgUrl(h.foto)}" alt="${esc(h.alt)}" fetchpriority="high">` : ""}</div>
      <div class="pt-wrap">
        <div class="pt-hero-in">
          <h1 class="pt-in" style="--d:0"><span ${e("hero.titulo1")}>${R(h.titulo1)}</span><br><em ${e("hero.titulo2")}>${R(h.titulo2)}</em></h1>
          <p class="pt-lead pt-in" style="--d:1" ${e("hero.texto")}>${R(h.texto)}</p>
          <div class="pt-cta pt-in" style="--d:2"><button type="button" class="pt-btn" data-act="open"><span ${e("hero.boton1")}>${R(h.boton1)}</span>${arrow}</button></div>
          <ul class="pt-stats pt-in" style="--d:3">${h.stats.map((x, i) => `<li>${icon(x.icono)}<span><b ${e(`hero.stats.${i}.v`)}>${R(x.v)}</b><small ${e(`hero.stats.${i}.t`)}>${R(x.t)}</small></span></li>`).join("")}</ul>
        </div>
      </div>
      <div class="pt-side"><div class="pt-arrow"><p class="pt-nota" ${e("hero.nota")}>${R(h.nota)}</p><svg viewBox="0 0 80 32" aria-hidden="true"><path d="M74 16 L7 16"/><path d="M18 7 L7 16 L18 25"/></svg></div><div class="pt-who">${imgUrl(h.retrato) ? `<img src="${imgUrl(h.retrato)}" alt="${esc(h.retratoAlt)}" width="52" height="52">` : ""}<span ${e("hero.firma")}>${R(h.firma)}</span></div></div>
    </section>
    </main>
    <footer class="pt-foot" data-g="pie"><div class="pt-wrap">${d.pie.aviso ? `<span class="pt-warn" ${e("pie.aviso")}>${R(d.pie.aviso)}</span>` : ""}<span ${e("pie.texto")}>${R(d.pie.texto)}</span><a href="legal.html" ${e("pie.legal")}>${R(d.pie.legal)}</a></div></footer>`;
    alignAll();
    if (editing && !moving) markEditable();
    place();
  }

  /* ---------- colocación: tamaño de la foto, posiciones movidas a mano y flecha hacia la nevera ---------- */
  const MOVE = { titulo: ".pt-hero h1", texto: ".pt-lead", boton: ".pt-cta", datos: ".pt-stats", flecha: ".pt-arrow", foto: ".pt-who" };
  let moving = false, ro = null;
  const screenKind = () => matchMedia("(max-width: 700px)").matches ? "m" : "d";   /* móvil y ordenador se colocan por separado */
  function place() {
    const hero = root?.querySelector(".pt-hero"); if (!hero) return;
    const W = hero.clientWidth, H = hero.clientHeight, size = Math.min(320, Math.max(60, +data.hero.fotoTam || 150));
    const img = root.querySelector(".pt-who img");
    if (img) img.style.width = img.style.height = (screenKind() === "m" ? Math.min(120, Math.max(48, Math.round(size * .45))) : size) + "px";
    for (const [k, sel] of Object.entries(MOVE)) {
      const n = root.querySelector(sel); if (!n) continue;
      const m = data.mover[screenKind() + "." + k];
      n.style.translate = m ? `${Math.round(m.x * W)}px ${Math.round(m.y * H)}px` : "";
    }
    aim();
    /* si la portada aún estaba oculta o cambia de tamaño, se vuelve a colocar */
    if (window.ResizeObserver) { ro ||= new ResizeObserver(() => requestAnimationFrame(place)); if (ro.el !== hero) { ro.disconnect(); ro.observe(hero); ro.el = hero; } }
  }
  /* la flecha gira para señalar siempre el punto más cercano de la nevera, esté donde esté */
  function aim() {
    const svg = root.querySelector(".pt-arrow svg"), bg = root.querySelector(".pt-hero-bg"); if (!svg || !bg || !svg.clientWidth) return;
    const a = svg.getBoundingClientRect(), b = bg.getBoundingClientRect(), x = a.left + a.width / 2, y = a.top + a.height / 2;
    const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
    const tx = clamp(x, b.left + b.width * .60, b.left + b.width * .76), ty = clamp(y, b.top + b.height * .27, b.top + b.height * .82);
    svg.style.rotate = (Math.atan2(ty - y, tx - x) * 180 / Math.PI - 180).toFixed(1) + "deg";
  }
  function setMoving(on) {
    moving = on; root.classList.toggle("is-moving", on);
    panel?.classList.toggle("is-min", on);
    const m = panel?.querySelector("[data-min]"); if (m) m.textContent = on ? "Editar" : "Ver";
    if (on) { unmark(); document.activeElement?.blur(); scrollTo(0, 0); } else markEditable();
    bar.querySelector("[data-move]").textContent = on ? "Terminar de mover" : "Mover";
    bar.querySelector(".p-bar-what").textContent = on ? "Arrastra con el ratón el título, el texto, el botón, los datos, la flecha o la foto" : "Selecciona un texto";
    bar.querySelector("[data-size]").value = data.hero.fotoTam;
    requestAnimationFrame(place); setTimeout(place, 60);
  }
  function drag(ev) {
    if (!moving || ev.button || ev.target.closest(".p-bar, .p-panel")) return;
    const hit = Object.entries(MOVE).find(([, sel]) => ev.target.closest(sel)); if (!hit) return;
    const [k, sel] = hit, n = root.querySelector(sel), hero = root.querySelector(".pt-hero"), key = screenKind() + "." + k;
    const start = data.mover[key] || { x: 0, y: 0 }, sx = ev.clientX, sy = ev.clientY;
    ev.preventDefault(); n.setPointerCapture(ev.pointerId);
    const go = e2 => { data.mover[key] = { x: +(start.x + (e2.clientX - sx) / hero.clientWidth).toFixed(4), y: +(start.y + (e2.clientY - sy) / hero.clientHeight).toFixed(4) }; place(); };
    const stop = () => { n.removeEventListener("pointermove", go); n.removeEventListener("pointerup", stop); n.removeEventListener("pointercancel", stop); touch(false, false); };
    n.addEventListener("pointermove", go); n.addEventListener("pointerup", stop); n.addEventListener("pointercancel", stop);
  }

  /* edición en la propia página */
  function markEditable() {
    root.querySelectorAll("[data-e]").forEach(n => { n.contentEditable = "true"; n.spellcheck = true; n.setAttribute("role", "textbox"); });
  }
  const unmark = () => root.querySelectorAll("[data-e]").forEach(n => { n.removeAttribute("contenteditable"); n.removeAttribute("role"); });
  const field_ = p => root.querySelector(`[data-e="${p}"]`);

  /* alineación de cada texto (izquierda, centro, derecha, justificado) */
  const ALIGN = ["left", "center", "right", "justify"];
  function alignAll() {
    root.querySelectorAll("[data-e]").forEach(n => {
      const a = data.estilos[n.dataset.e], on = ALIGN.includes(a), box = n.closest(".pt-hero-in > *");
      n.style.display = on ? "block" : ""; n.style.textAlign = on ? a : ""; n.style.width = on ? "100%" : "";
      if (on && box) box.style.justifySelf = "stretch";
    });
  }

  /* el texto con formato se guarda como marcas: se lee del DOM tramo a tramo (sin etiquetas anidadas) */
  const hexOf = c => { const m = /^rgb\((\d+), (\d+), (\d+)/.exec(c); return m ? "#" + m.slice(1).map(x => (+x).toString(16).padStart(2, "0")).join("") : /^#[0-9a-f]{6}$/i.test(c) ? c : ""; };
  function runsOf(el) {
    const out = [], w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    for (let t; (t = w.nextNode());) {
      const s = { text: t.nodeValue, b: "", c: "", t: "", f: "" };
      for (let n = t.parentElement; n && n !== el; n = n.parentElement) {
        if (/^(B|STRONG)$/.test(n.tagName) || /^(bold|[6-9]00)$/.test(n.style.fontWeight)) s.b = "1";
        if (!s.c) s.c = hexOf(n.style.color || n.getAttribute("color") || "");
        if (!s.t && n.style.fontSize.endsWith("em")) s.t = String(Math.round(parseFloat(n.style.fontSize) * 100));
        const ff = n.style.fontFamily;
        if (!s.f && ff) s.f = /rounded/i.test(ff) ? "redonda" : /display|Georgia/i.test(ff) ? "serif" : "normal";
      }
      if (s.text) out.push(s);
    }
    return out;
  }
  function marks(runs) {
    const m = [];
    for (const r of runs) { const l = m[m.length - 1]; if (l && ["b", "c", "t", "f"].every(k => l[k] === r[k])) l.text += r.text; else m.push({ ...r }); }
    return m.map(r => { let s = r.text.replace(/\n/g, " "); if (r.b) s = `[b]${s}[/b]`; if (r.c) s = `[c=${r.c}]${s}[/c]`; if (r.t) s = `[t=${r.t}]${s}[/t]`; if (r.f) s = `[f=${r.f}]${s}[/f]`; return s; }).join("");
  }

  /* barra de formato: actúa sobre las palabras seleccionadas; sin selección, sobre todo el texto */
  let bar = null, cur = null;
  function keepSel() {
    const sel = getSelection(); if (!editing || !sel.rangeCount) return;
    const r = sel.getRangeAt(0), n = (r.startContainer.nodeType === 1 ? r.startContainer : r.startContainer.parentElement)?.closest("[data-e]");
    if (!n || !root.contains(n) || !n.contains(r.endContainer)) return;
    const pre = document.createRange(); pre.selectNodeContents(n); pre.setEnd(r.startContainer, r.startOffset);
    const a = pre.toString().length; cur = { p: n.dataset.e, a, z: a + r.toString().length };
    bar.querySelector(".p-bar-what").textContent = r.toString() ? "«" + r.toString().slice(0, 24) + "»" : "Todo el texto";
    showSize();
  }
  const sizeNow = () => window.academiaRich.size.ofRuns(runsOf(field_(cur.p)), cur.a === cur.z ? 0 : cur.a);
  const showSize = () => window.academiaRich.size.show(bar, cur && field_(cur.p) ? sizeNow() : 100);
  function resize(dir) {
    if (!cur || !field_(cur.p)) return format("t", "");   /* avisa de que falta elegir un texto */
    const n = window.academiaRich.size.next(sizeNow(), dir);
    format("t", n === 100 ? "" : String(n)); showSize();
  }
  function selectRange(el, a, z) {
    const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), r = document.createRange(); let n, pos = 0, started = false;
    while ((n = w.nextNode())) {
      const end = pos + n.length;
      if (!started && a < end) { r.setStart(n, a - pos); started = true; }
      if (started && z <= end) { r.setEnd(n, z - pos); getSelection().removeAllRanges(); getSelection().addRange(r); return; }
      pos = end;
    }
  }
  function format(key, value) {
    const el = cur && field_(cur.p); if (!el) return say("Pulsa antes sobre un texto de la página.");
    if (key === "align") { if (value) data.estilos[cur.p] = value; else delete data.estilos[cur.p]; touch(true, false); return render(); }
    const runs = runsOf(el), len = runs.reduce((s, r) => s + r.text.length, 0);
    let { a, z } = cur; if (a === z) { a = 0; z = len; }
    const split = []; let pos = 0;
    for (const r of runs) {
      const cuts = [0, a - pos, z - pos, r.text.length].filter(x => x >= 0 && x <= r.text.length).sort((x, y) => x - y);
      for (let i = 0; i < cuts.length - 1; i++) if (cuts[i + 1] > cuts[i]) split.push({ ...r, text: r.text.slice(cuts[i], cuts[i + 1]), in: pos + cuts[i] >= a && pos + cuts[i] < z });
      pos += r.text.length;
    }
    const bold = split.filter(r => r.in).every(r => r.b) ? "" : "1";
    split.forEach(r => { if (!r.in) return; if (key === "x") r.b = r.c = r.t = r.f = ""; else r[key] = key === "b" ? bold : value; });
    set(data, cur.p, marks(split));
    el.innerHTML = R(get(data, cur.p)); el.focus({ preventScroll: true });
    if (cur.a !== cur.z) selectRange(el, cur.a, cur.z);
    touch(true, false);
  }
  function makeBar() {
    bar = document.createElement("div"); bar.className = "p-bar"; bar.setAttribute("role", "toolbar"); bar.setAttribute("aria-label", "Formato del texto");
    const al = (v, t, d) => `<button type="button" data-al="${v}" title="${t}" aria-label="${t}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg></button>`;
    bar.innerHTML = `<span class="p-bar-what">Selecciona un texto</span>
      <button type="button" data-move>Mover</button>
      <label class="p-bar-size">Foto <input type="range" min="60" max="320" step="5" data-size aria-label="Tamaño de tu foto"></label>
      <button type="button" data-unmove>Posiciones originales</button>
      <button type="button" data-fm="b" title="Negrita" aria-label="Negrita"><b>B</b></button>
      <label class="p-bar-col">Color <input type="color" value="#9bd94a" data-fm-color></label>
      <button type="button" data-fm="nc" title="Devuelve la selección al color de letra original">Color original</button>
      ${window.academiaRich.size.control}
      <select data-fm="f" aria-label="Tipo de letra"><option value="-">Letra</option><option value="">La de la página</option><option value="serif">Serif</option><option value="redonda">Redondeada</option></select>
      ${al("left", "Alinear a la izquierda", "M4 6h16M4 10h10M4 14h16M4 18h10")}${al("center", "Centrar", "M4 6h16M7 10h10M4 14h16M7 18h10")}${al("right", "Alinear a la derecha", "M4 6h16M10 10h10M4 14h16M10 18h10")}${al("justify", "Justificar", "M4 6h16M4 10h16M4 14h16M4 18h16")}
      <button type="button" data-fm="x">Quitar formato</button>`;
    bar.addEventListener("mousedown", ev => { if (ev.target.closest("button")) ev.preventDefault(); });
    bar.addEventListener("click", ev => {
      const b = ev.target.closest("button"); if (!b) return;
      if (b.dataset.move !== undefined) return setMoving(!moving);
      if (b.dataset.unmove !== undefined) { data.mover = {}; touch(false, false); return place(); }
      if (b.dataset.al) return format("align", b.dataset.al);
      if (b.dataset.sz) return resize(+b.dataset.sz);
      if (b.dataset.fm === "x") { format("x"); return format("align", ""); }
      if (b.dataset.fm === "nc") return format("c", "");
      format(b.dataset.fm);
    });
    bar.addEventListener("change", ev => {
      const t = ev.target;
      if (t.matches("[data-fm-color]")) return format("c", t.value);
      if (t.matches("select") && t.value !== "-") { format(t.dataset.fm, t.value); t.value = "-"; }
    });
    bar.querySelector("[data-size]").value = data.hero.fotoTam;
    bar.addEventListener("input", ev => { if (ev.target.matches("[data-size]")) { data.hero.fotoTam = ev.target.value; place(); touch(false, false); } });
    root.append(bar);
  }

  /* ---------- acceso (el formulario es de app.js; vive en un diálogo) ---------- */
  const auth = () => document.getElementById("auth");
  function openAuth() {
    if (editing) return;
    const dlg = root.querySelector(".pt-modal"); if (!dlg || dlg.open) return;
    dlg.showModal();
    requestAnimationFrame(() => { const f = dlg.querySelector("input:not([type=checkbox])"); if (f && matchMedia("(pointer: fine)").matches) f.focus({ preventScroll: true }); });
  }

  function mount() {
    if (root) return;
    root = document.getElementById("portada");
    root.innerHTML = `<div class="pt-page"></div><dialog class="pt-modal" aria-label="Acceso"><button type="button" class="pt-x" data-close aria-label="Cerrar"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button><div class="pt-slot"></div></dialog>`;
    const a = auth(); if (a) root.querySelector(".pt-slot").append(a);
    const dlg = root.querySelector(".pt-modal");
    dlg.addEventListener("click", ev => { if (ev.target === dlg || ev.target.closest("[data-close]")) dlg.close(); });
    root.addEventListener("click", ev => {
      if (ev.target.closest(".p-panel, .p-bar, .p-view")) return;
      if (moving) return ev.preventDefault();
      if (editing) {
        if (ev.target.closest("a, button")) ev.preventDefault();
        const g = ev.target.closest("[data-g]")?.dataset.g; if (g && panel) openGroup(g);
        return;
      }
      if (ev.target.closest("[data-act=open]")) return openAuth();
      if (ev.target.closest("[data-mode]")) {
        const h = document.documentElement, light = h.dataset.theme === "light";
        h.dataset.theme = light ? "dark" : "light"; try { localStorage.setItem("academia-tema", h.dataset.theme); } catch {}
        return;
      }
      if (ev.target.closest(".pt-skip")) { ev.preventDefault(); root.querySelector("#pt-main").focus(); }
    });
    /* edición en línea: se escribe encima, sin redibujar mientras tecleas */
    root.addEventListener("input", ev => {
      const n = ev.target.closest?.("[data-e]"); if (!n || !editing) return;
      set(data, n.dataset.e, marks(runsOf(n))); touch(false, false);
    });
    root.addEventListener("keydown", ev => { if (editing && ev.key === "Enter" && ev.target.closest?.("[data-e]")) { ev.preventDefault(); ev.target.blur(); } });
    root.addEventListener("focusout", ev => { if (editing && ev.target.closest?.("[data-e]")) drawPanel(); });
    root.addEventListener("paste", ev => { if (editing && ev.target.closest?.("[data-e]")) { ev.preventDefault(); document.execCommand("insertText", false, ev.clipboardData.getData("text/plain").replace(/\s+/g, " ")); } });
    document.addEventListener("selectionchange", () => { if (editing && bar) keepSel(); });
    root.addEventListener("pointerdown", drag);
    root.addEventListener("dragstart", ev => { if (moving) ev.preventDefault(); });
    addEventListener("resize", place);
    addEventListener("beforeunload", ev => { if (dirty) ev.preventDefault(); });
  }

  function show(opts = {}) {
    mount(); editing = false; moving = false; root.classList.remove("is-moving"); panel?.remove(); panel = null; bar?.remove(); bar = null; view?.remove(); view = null; root.classList.remove("is-editing");
    render(); scrollTo(0, 0);
    if (opts.open) setTimeout(openAuth, 60);
  }
  const open = () => { if (root) openAuth(); };

  /* ---------- vista previa: la administradora ve la portada como un visitante; el editor solo sale con «Editar» ---------- */
  let view = null;
  async function preview(opts) {
    mount(); await load(opts.sb); show();
    document.body.dataset.state = "portada";
    view = document.createElement("div"); view.className = "p-view"; view.setAttribute("role", "toolbar"); view.setAttribute("aria-label", "Portada web");
    view.innerHTML = `<button type="button" data-pv="back">Volver</button><button type="button" data-pv="edit">Editar</button>`;
    view.addEventListener("click", ev => {
      const a = ev.target.closest("button")?.dataset.pv;
      if (a === "edit") return edit(opts);
      if (a === "back") { view.remove(); view = null; opts.onExit(); }
    });
    root.append(view);
  }

  /* ---------- editor lateral ---------- */
  const label = k => LABELS[k] || k;
  function field(path, k, v) {
    const id = "pe-" + path.replace(/\./g, "-"), a = `data-p="${path}" id="${id}"`;
    if (IMAGES.includes(k)) return `<div class="p-f"><label for="${id}">${label(k)}</label><input type="text" ${a} value="${esc(String(v).startsWith("data:") ? "(imagen subida)" : v)}" autocomplete="off"><label class="p-up">Subir imagen<input type="file" accept="image/png,image/jpeg,image/webp" data-up="${path}"></label></div>`;
    if (typeof v === "boolean") return `<div class="p-f p-chk"><input type="checkbox" ${a}${v ? " checked" : ""}><label for="${id}">${label(k)}</label></div>`;
    let input;
    if (k === "fotoTam") return `<div class="p-f"><label for="${id}">${label(k)}</label><input type="range" min="60" max="320" step="5" ${a} value="${esc(v)}"></div>`;
    if (k === "tipografia") input = `<select ${a}>${FONTS.map(f => `<option${f === v ? " selected" : ""}>${f}</option>`).join("")}</select>`;
    else if (k === "icono") input = `<input type="text" list="pt-icons" ${a} value="${esc(v)}" autocomplete="off">`;
    else if (path.includes("colores.") && hex(v)) input = `<input type="color" ${a} value="${esc(v)}">`;
    else if (LONG.includes(k) || String(v).length > 60) input = `<textarea rows="3" ${a}>${esc(v)}</textarea>`;
    else input = `<input type="text" ${a} value="${esc(v)}" autocomplete="off">`;
    return `<div class="p-f"><label for="${id}">${/^\d+$/.test(k) ? "Elemento " + (+k + 1) : label(k)}</label>${input}</div>`;
  }
  function fields(o, path) {
    return Object.entries(o).map(([k, v]) => {
      const p = path ? `${path}.${k}` : k;
      if (Array.isArray(v)) return arr(v, p, k);
      if (isObj(v)) return `<fieldset class="p-sub"><legend>${label(k)}</legend>${fields(v, p)}</fieldset>`;
      return field(p, k, v);
    }).join("");
  }
  function arr(a, path, k) {
    const mv = (n, t) => `<button type="button" data-mv="${path}|${n}|${t}" aria-label="${t < 0 ? "Subir" : "Bajar"} elemento ${n + 1}"${(t < 0 && !n) || (t > 0 && n === a.length - 1) ? " disabled" : ""}>${t < 0 ? "↑" : "↓"}</button>`;
    return `<fieldset class="p-arr"><legend>${label(k)}</legend>${a.map((it, n) => `<div class="p-item"><div class="p-item-h"><b>${n + 1}</b>${mv(n, -1)}${mv(n, 1)}<button type="button" data-del="${path}|${n}" aria-label="Quitar elemento ${n + 1}">Quitar</button></div>
      ${isObj(it) ? fields(it, `${path}.${n}`) : field(`${path}.${n}`, String(n), it)}</div>`).join("")}
      <button type="button" class="p-add" data-add="${path}">+ Añadir</button></fieldset>`;
  }
  function drawPanel() {
    if (!panel) return;
    const body = panel.querySelector(".p-panel-body"), top = body.scrollTop, f = document.activeElement?.id;
    body.innerHTML = `<p class="p-help">Para dar color, tamaño o justificar: selecciona palabras en la página y usa la barra de abajo.</p>` + GROUPS.map(([g, t]) => `<details data-g="${g}"${opened.has(g) ? " open" : ""}><summary>${t}</summary>${fields(data[g], g)}</details>`).join("");
    body.scrollTop = top; if (f) document.getElementById(f)?.focus({ preventScroll: true });
  }
  function openGroup(g) { opened.add(g); panel.classList.remove("is-min"); drawPanel(); panel.querySelector(`details[data-g="${g}"]`)?.scrollIntoView({ block: "start" }); }
  const say = m => { const s = panel?.querySelector(".p-status"); if (s) s.textContent = m; };
  let t;
  function touch(redraw, repaint = true) {
    dirty = true; say("Cambios sin publicar");
    try { localStorage.setItem(DRAFT, JSON.stringify(data)); } catch {}
    if (redraw) drawPanel();
    if (!repaint) return;
    clearTimeout(t); t = setTimeout(render, redraw ? 0 : 250);
  }
  async function publish() {
    say("Publicando…");
    try {
      const value = JSON.stringify(data);
      if (sb) { const { error } = await sb.from("acad_settings").upsert({ key: KEY, value }); if (error) throw error; }
      else localStorage.setItem(KEY, value);
      dirty = false; localStorage.removeItem(DRAFT); say("Publicado. Ya lo ve quien abra el enlace.");
    } catch (err) { console.error(err); say("No se pudo publicar: " + (err.message || err) + ". Tus cambios siguen aquí."); }
  }
  async function upload(file, path) {
    if (!file) return;
    say("Subiendo imagen…");
    try {
      const bmp = await createImageBitmap(file), k = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
      const c = Object.assign(document.createElement("canvas"), { width: Math.round(bmp.width * k), height: Math.round(bmp.height * k) });
      c.getContext("2d").drawImage(bmp, 0, 0, c.width, c.height);
      if (sb) {
        const blob = await new Promise(r => c.toBlob(r, "image/webp", .86)), name = `${Date.now()}.webp`;
        const { error } = await sb.storage.from("portada").upload(name, blob, { contentType: blob.type });
        if (error) throw error;
        set(data, path, sb.storage.from("portada").getPublicUrl(name).data.publicUrl);
      } else set(data, path, c.toDataURL("image/webp", .8));
      touch(true);
    } catch (err) { console.error(err); say("No se pudo subir: " + (err.message || err) + ". ¿Has ejecutado supabase/portada.sql?"); }
  }

  async function edit(opts) {
    mount(); await load(opts.sb);
    root.querySelector(".pt-modal")?.close(); view?.remove(); view = null;
    editing = true; dirty = false; moving = false; root.classList.remove("is-moving");
    let draft = null; try { draft = valid(JSON.parse(localStorage.getItem(DRAFT))); } catch {}
    if (draft && JSON.stringify(draft) !== JSON.stringify(data)) { data = draft; dirty = true; }
    root.classList.add("is-editing"); document.body.dataset.state = "portada";
    panel?.remove();
    panel = document.createElement("aside"); panel.className = "p-panel"; panel.setAttribute("aria-label", "Editor de la portada");
    panel.innerHTML = `<div class="p-panel-head"><strong>Editar portada</strong><button type="button" data-min>Ver</button><button type="button" data-exit>Salir</button></div>
      <datalist id="pt-icons">${Object.keys(ICONS).map(n => `<option value="${n}">`).join("")}</datalist>
      <p class="p-status" role="status">${dirty ? "Tienes un borrador sin publicar" : "Escribe sobre cualquier texto de la página o usa este panel"}</p>
      <div class="p-panel-body"></div>
      <div class="p-panel-foot"><button type="button" class="p-pub">Publicar</button><button type="button" data-discard>Descartar cambios</button><button type="button" data-reset>Textos originales</button></div>`;
    root.append(panel); bar?.remove(); makeBar(); cur = null; drawPanel(); render(); scrollTo(0, 0);

    panel.addEventListener("toggle", ev => { const g = ev.target.dataset?.g; if (g) ev.target.open ? opened.add(g) : opened.delete(g); }, true);
    panel.addEventListener("input", ev => {
      const p = ev.target.dataset.p; if (!p) return;
      set(data, p, ev.target.type === "checkbox" ? ev.target.checked : ev.target.value);
      touch(false);
    });
    panel.addEventListener("change", ev => { if (ev.target.dataset.up) upload(ev.target.files[0], ev.target.dataset.up); });
    let armed = null;
    panel.addEventListener("click", async ev => {
      const b = ev.target.closest("button"); if (!b) return;
      const d = b.dataset;
      const sure = () => { if (armed === b) { armed = null; return true; } armed = b; const old = b.textContent; b.textContent = "¿Seguro? Pulsa otra vez"; setTimeout(() => { if (armed === b) armed = null; b.textContent = old; }, 3000); return false; };
      if (b.classList.contains("p-pub")) return publish();
      if (d.min !== undefined && moving) return setMoving(false);
      if (d.min !== undefined) { panel.classList.toggle("is-min"); b.textContent = panel.classList.contains("is-min") ? "Editar" : "Ver"; return; }
      if (d.exit !== undefined) { editing = false; moving = false; root.classList.remove("is-moving"); unmark(); panel.remove(); panel = null; bar?.remove(); bar = null; root.classList.remove("is-editing"); return opts.onExit(); }
      if (d.add) { const a = get(data, d.add), last = a[a.length - 1]; a.push(isObj(last) ? Object.fromEntries(Object.entries(clone(last)).map(([k, v]) => [k, typeof v === "string" && k !== "icono" ? "" : v])) : ""); return touch(true); }
      if (d.del) { const [p, n] = d.del.split("|"), a = get(data, p); if (a.length <= 1) return say("Deja al menos un elemento."); if (!sure()) return; a.splice(+n, 1); return touch(true); }
      if (d.mv) { const [p, n, dir] = d.mv.split("|"), a = get(data, p), i = +n, j = i + +dir; if (j < 0 || j >= a.length) return; [a[i], a[j]] = [a[j], a[i]]; return touch(true); }
      if (d.discard !== undefined) { if (!sure()) return; localStorage.removeItem(DRAFT); await load(sb); dirty = false; drawPanel(); render(); return say("Cambios descartados"); }
      if (d.reset !== undefined) { if (!sure()) return; data = clone(DEFAULTS); return touch(true); }
    });
  }

  return { load, show, preview, open, get data() { return data; } };
})();
