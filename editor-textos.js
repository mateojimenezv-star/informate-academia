/* «Editar la web»: editor solo para la administradora, el mismo en la portada, la Academia y las vistas sueltas.
   Permite cambiar cualquier texto (también los sueltos y los de los dibujos), su formato, el aspecto de cualquier elemento
   (color, fondo, tamaño, alineación, ocultar), las imágenes, el destino de los enlaces y los colores generales.

   Todo se guarda en acad_settings con claves que empiezan por «txt:» (así vale la regla pública de supabase/textos-web.sql):
     txt:<texto original>          un texto (vale para todas las veces que aparece)
     txt:@t|<página>|<selector>    un texto muy corto o numérico (solo ese sitio)
     txt:@sty|<página>|<selector>  aspecto de un elemento (JSON)
     txt:@img|<src original>       imagen sustituida
     txt:@href|<href original>     destino de un enlace
     txt:@var|<variable CSS>       color general
   Necesita: config.js, supabase-js y data.js cargados antes. Con ?demo en la URL funciona sin base de datos (solo en este navegador). */
(() => {
  const cfg = window.APP_CONFIG || {}, rich = window.academiaRich;
  if (!rich) return;
  const DEMO = new URLSearchParams(location.search).has("demo"), DEMO_KEY = "academia-textos-demo";
  const sb = DEMO ? null : window.academiaSb || (window.supabase && cfg.SUPABASE_URL ? window.supabase.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_ANON_KEY, { auth: { persistSession: true, autoRefreshToken: true } }) : null);
  const $ = (s, r = document) => r.querySelector(s);
  const norm = s => String(s ?? "").replace(/\s+/g, " ").trim();
  let T = {}, admin = false, mode = false, cur = null;

  /* ---------- claves ---------- */
  const page = () => (location.pathname.split("/").pop() || "index.html") + (/^#\//.test(location.hash) ? location.hash : "");
  function selector(el) {
    const parts = [];
    for (let n = el; n && n !== document.body; n = n.parentElement) {
      if (n.id) { parts.unshift("#" + CSS.escape(n.id)); return parts.join(">"); }
      let i = 1; for (let s = n.previousElementSibling; s; s = s.previousElementSibling) if (s.localName === n.localName) i++;
      parts.unshift(`${n.localName}:nth-of-type(${i})`);
    }
    return "body>" + parts.join(">");
  }
  const textKey = el => (/\p{L}{2}/u.test(el._o) ? "txt:" + el._o : `txt:@t|${page()}|${selector(el)}`);

  /* ---------- qué es un texto ---------- */
  const SKIP = "script, style, noscript, textarea, select, option, [aria-live], .te-ui, .rt-bar, .toast, [data-no-editar]";
  const isSvg = el => el instanceof SVGElement;
  const isText = el => {
    if (el.closest(SKIP) || el.localName === "input") return false;
    if (isSvg(el) && el.localName !== "text" && el.localName !== "tspan") return false;
    if (el.children.length && ![...el.children].every(k => k.classList.contains("w"))) return false;
    return !!norm(el.textContent);
  };
  /* un texto suelto junto a otras etiquetas se envuelve en <te-t> para poder editarlo sin tocar el diseño */
  function wrapLoose() {
    const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT), loose = [];
    for (let n = w.nextNode(); n; n = w.nextNode()) {
      const p = n.parentElement;
      if (!p || isSvg(p) || p.localName === "te-t" || !norm(n.data) || p.closest(SKIP) || inOverride(n)) continue;
      if (!p.children.length || [...p.children].every(k => k.classList.contains("w"))) continue;
      if (mode || T["txt:" + norm(n.data)]) loose.push(n);
    }
    loose.forEach(n => { const t = document.createElement("te-t"); n.replaceWith(t); t.append(n); });
  }
  /* lo que hay dentro de un texto ya cambiado (sus colores, negritas…) no es un texto aparte */
  const inOverride = node => { for (let p = node.parentElement; p; p = p.parentElement) if (p._v) return true; return false; };

  /* ---------- aplicar lo guardado ---------- */
  const PROPS = ["color", "background-color", "font-size", "text-align", "fill"];
  const safeUrl = u => /^(https?:\/\/|data:image\/|mailto:|tel:|#|\/|\.\/|[\w-]+(\.[\w-]+)*(\/|\.html|\.png|\.jpe?g|\.webp|\.svg|$))/i.test(u.trim()) && !/^\s*(javascript|vbscript|data:(?!image\/))/i.test(u);
  function applyText(el) {
    if (el._te === undefined) el._te = !inOverride(el) && isText(el);
    if (!el._te) return;
    const now = norm(el.textContent);
    if (el._o === undefined || (now !== el._o && now !== el._s)) { el._o = now; el._v = null; }
    const v = T[textKey(el)] || "";
    if (v) { if (el._v !== v) { if (isSvg(el)) el.textContent = rich.plain(v); else el.innerHTML = rich.html(v); el._v = v; el._s = norm(el.textContent); } }
    else if (el._v) { el.textContent = el._o; el._v = null; el._s = el._o; }
  }
  const styled = new Set();
  function applyStyles() {
    const here = `txt:@sty|${page()}|`;
    styled.forEach(el => { PROPS.forEach(p => el.style.removeProperty(p)); el.removeAttribute("data-te-off"); });
    styled.clear();
    Object.keys(T).forEach(k => {
      if (!k.startsWith(here) || !T[k]) return;
      let el, s; try { el = $(k.slice(here.length)); s = JSON.parse(T[k]); } catch { return; }
      if (!el) return;
      PROPS.forEach(p => { if (s[p]) el.style.setProperty(p, s[p], "important"); });
      if (s.hide) el.setAttribute("data-te-off", "");
      styled.add(el);
    });
  }
  function applyAttr(el, attr, prefix) {
    const now = el.getAttribute(attr); if (now === null) return;
    const mem = "_a" + attr;
    if (!el[mem] || (now !== el[mem].o && now !== el[mem].s)) el[mem] = { o: now, s: now };
    const v = T[prefix + el[mem].o], next = v && safeUrl(v) ? v : el[mem].o;
    if (now !== next) el.setAttribute(attr, next);
    el[mem].s = next;
  }
  const VARS = ["--accent", "--bg", "--ink", "--panel", "--leaf"];
  let observer = null;
  function apply() {
    observer?.disconnect();
    VARS.forEach(v => { const c = T["txt:@var|" + v]; if (c) document.documentElement.style.setProperty(v, c); else document.documentElement.style.removeProperty(v); });
    wrapLoose();
    document.body.querySelectorAll("*").forEach(applyText);
    document.body.querySelectorAll("img").forEach(i => { if (!i.closest(".te-ui")) applyAttr(i, "src", "txt:@img|"); });
    document.body.querySelectorAll("a[href]").forEach(a => { if (!a.closest(".te-ui")) applyAttr(a, "href", "txt:@href|"); });
    applyStyles();
    observer?.observe(document.body, { childList: true, subtree: true, characterData: true });
  }
  /* las diapositivas y las vistas de la Academia cambian sin recargar: se vuelve a aplicar */
  let raf = 0;
  observer = new MutationObserver(list => {
    if (list.every(m => (m.target.nodeType === 1 ? m.target : m.target.parentElement)?.closest(".te-ui"))) return;
    if (!raf) raf = requestAnimationFrame(() => { raf = 0; apply(); });
  });
  addEventListener("hashchange", () => { if (mode) close(); setTimeout(apply, 60); });

  /* ---------- cargar y guardar ---------- */
  async function load() {
    T = {}; admin = false;
    if (DEMO) { try { T = JSON.parse(localStorage.getItem(DEMO_KEY) || "{}"); } catch {} admin = true; return; }
    if (!sb) return;
    const { data } = await sb.from("acad_settings").select("key,value").like("key", "txt:%");
    (data || []).forEach(r => { T[r.key] = r.value; });
    const { data: { session } } = await sb.auth.getSession();
    if (session) {
      const { data: p } = await sb.from("profiles").select("role").eq("id", session.user.id).maybeSingle();
      admin = !!p && p.role === "admin";
    }
  }
  const pending = new Map(); let saveT = 0;
  function save(key, value) {
    T[key] = value; pending.set(key, value); status("Guardando…");
    clearTimeout(saveT); saveT = setTimeout(flush, 600);
    apply();
  }
  async function flush() {
    clearTimeout(saveT); if (!pending.size) return;
    const rows = [...pending].map(([key, value]) => ({ key, value })); pending.clear();
    if (DEMO) { try { localStorage.setItem(DEMO_KEY, JSON.stringify(T)); status("Guardado"); } catch { status("No cabe en este navegador", true); } return; }
    const { error } = await sb.from("acad_settings").upsert(rows, { onConflict: "key" });
    if (error) rows.forEach(r => pending.set(r.key, r.value));
    status(error ? "No se pudo guardar: " + error.message : "Guardado", !!error);
  }
  addEventListener("beforeunload", () => { if (pending.size) flush(); });

  /* ---------- interfaz ---------- */
  const css = `
  te-t { display: inline; }
  [data-te-off] { display: none !important; }
  .te-on [data-te-off] { display: revert !important; opacity: .3; }
  .te-ui { font: 500 14px/1.4 var(--font, system-ui, sans-serif); color: var(--ink, #1B2528); }
  .te-toggle { position: fixed; left: 16px; bottom: 16px; z-index: 190; display: inline-flex; align-items: center; gap: 8px; min-height: 44px; padding: 0 16px; border: 1px solid var(--line-ui, #8A9296); border-radius: 999px; background: var(--panel, #fff); box-shadow: 0 10px 30px -12px rgb(0 0 0 / .35); cursor: pointer; font-weight: 700; }
  .te-toggle[aria-pressed="true"] { background: var(--accent, #8E1B4C); border-color: transparent; color: var(--on-accent, #fff); }
  @media (max-width: 760px) { .te-toggle { bottom: 76px; } }
  .te-on [data-te-sel] { outline: 2px solid var(--accent, #8E1B4C) !important; outline-offset: 2px; }
  @media (hover: hover) { .te-on *:hover:not(:has(*:hover)):not(.te-ui, .te-ui *) { outline: 1.5px dashed var(--accent, #8E1B4C); outline-offset: 2px; cursor: pointer; } }
  .te-pop { position: fixed; z-index: 195; top: 12px; bottom: 12px; right: 12px; width: min(340px, calc(100vw - 24px)); overflow: auto; display: flex; flex-direction: column; gap: 14px; padding: 16px; border: 1px solid var(--line-ui, #8A9296); border-radius: 14px; background: var(--panel, #fff); box-shadow: 0 28px 70px -24px rgb(0 0 0 / .55); }
  .te-pop.te-left { right: auto; left: 12px; }
  @media (max-width: 760px) { .te-pop, .te-pop.te-left { top: auto; left: 8px; right: 8px; bottom: 8px; width: auto; max-height: 55vh; } }
  .te-pop[hidden], .te-pop [hidden], .te-toggle[hidden] { display: none !important; }
  .te-sec { display: grid; gap: 8px; margin: 0; padding: 0 0 14px; border: 0; border-bottom: 1px solid var(--line, #E3DFD6); min-width: 0; }
  .te-h { margin: 0; font-weight: 700; } .te-note { margin: 0; font-size: 13px; color: var(--ink-soft, #5A6366); }
  .te-pop textarea, .te-pop input[type=url] { width: 100%; padding: 9px; border: 1px solid var(--line-ui, #8A9296); border-radius: 8px; background: var(--bg, #EFECE5); color: inherit; font: inherit; }
  .te-pop textarea { min-height: 90px; resize: vertical; }
  .te-row { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; }
  .te-ui button, .te-ui select, .te-chip { min-height: 36px; min-width: 36px; padding: 0 10px; border: 1px solid var(--line-ui, #8A9296); border-radius: 8px; background: var(--bg, #EFECE5); color: inherit; font: inherit; cursor: pointer; display: inline-flex; align-items: center; justify-content: center; gap: 6px; }
  .te-ui .te-toggle { border-radius: 999px; }
  .te-ui svg { width: 18px; height: 18px; fill: none; stroke: currentColor; stroke-width: 1.8; stroke-linecap: round; }
  .te-chip { position: relative; } .te-chip i { width: 14px; height: 14px; border-radius: 4px; border: 1px solid rgb(0 0 0 / .2); }
  .te-chip input[type=color] { position: absolute; inset: 0; width: 100%; height: 100%; opacity: 0; cursor: pointer; }
  .te-ui .te-ok { background: var(--leaf, #1E7A4C); border-color: transparent; color: #fff; font-weight: 700; }
  .te-st { margin: 0; font-size: 13px; color: var(--ink-soft, #5A6366); } .te-st.err { color: var(--danger, #B3261E); }
  .te-ui :focus-visible { outline: 3px solid var(--accent, #8E1B4C); outline-offset: 2px; }`;
  const AL = [["l", "left", "Alinear a la izquierda", "M4 6h16M4 10h10M4 14h16M4 18h10"], ["c", "center", "Centrar", "M4 6h16M7 10h10M4 14h16M7 18h10"], ["r", "right", "Alinear a la derecha", "M4 6h16M10 10h10M4 14h16M10 18h10"], ["j", "justify", "Justificar", "M4 6h16M4 10h16M4 14h16M4 18h16"]];
  const alBtns = attr => AL.map(([k, v, l, d]) => `<button type="button" ${attr}="${attr === "data-al" ? k : v}" aria-label="${l}" title="${l}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg></button>`).join("");
  const colorChip = (attr, label) => `<label class="te-chip">${label}<i></i><input type="color" value="#8e1b4c" ${attr} aria-label="${label}"></label>`;
  let toggle, pop, ta, st, sel = [0, 0], textEl = null;

  function buildUI() {
    if (toggle) { toggle.hidden = false; return; }
    toggle = document.createElement("button");
    toggle.className = "te-ui te-toggle"; toggle.type = "button"; toggle.setAttribute("aria-pressed", "false");
    toggle.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16z"/></svg><span>Editar la web</span>`;
    const wrap = document.createElement("div"); wrap.className = "te-ui"; wrap.append(toggle);
    pop = document.createElement("div");
    pop.className = "te-ui te-pop"; pop.hidden = true; pop.setAttribute("role", "dialog"); pop.setAttribute("aria-label", "Editar la web");
    pop.innerHTML = `
      <p class="te-note">Pulsa cualquier cosa para editarla. Para usar la página mientras editas (abrir la nevera, cambiar de apartado), pulsa con <b>Ctrl</b>.</p>
      <div class="te-row"><button type="button" data-act="up" title="Elegir el bloque que contiene a este">Elegir el bloque de fuera</button><button type="button" data-act="side" title="Mover este panel al otro lado">Cambiar de lado</button></div>
      <fieldset class="te-sec" data-s="text"><p class="te-h">Texto</p>
        <textarea aria-label="Texto"></textarea>
        <div class="te-row" data-s="fmt"><button type="button" data-f="b" aria-label="Negrita"><b>B</b></button>${colorChip("data-f='c'", "Color")}
          <select data-f="t" aria-label="Tamaño de la selección"><option value="">Tamaño</option><option value="75">Pequeño</option><option value="125">Grande</option><option value="150">Más grande</option><option value="200">Enorme</option></select>
          <select data-f="f" aria-label="Letra de la selección"><option value="">Letra</option><option value="normal">Normal</option><option value="serif">Serif</option><option value="redonda">Redondeada</option></select>
          ${alBtns("data-al")}<button type="button" data-f="x">Quitar formato</button></div>
        <p class="te-note">Selecciona una parte para darle formato solo a ella.</p>
        <button type="button" data-act="reset-text">Volver al texto original</button></fieldset>
      <fieldset class="te-sec" data-s="img"><p class="te-h">Imagen</p>
        <input type="file" accept="image/*" data-img="file" aria-label="Subir una imagen">
        <input type="url" data-img="url" placeholder="o pega la dirección de una imagen" aria-label="Dirección de la imagen">
        <button type="button" data-act="reset-img">Volver a la imagen original</button></fieldset>
      <fieldset class="te-sec" data-s="link"><p class="te-h">Enlace</p>
        <input type="url" data-link aria-label="Dirección a la que lleva">
        <button type="button" data-act="reset-link">Volver al enlace original</button></fieldset>
      <fieldset class="te-sec" data-s="box"><p class="te-h">Aspecto de lo seleccionado</p>
        <div class="te-row">${colorChip("data-sty='color'", "Letra")}${colorChip("data-sty='background-color'", "Fondo")}
          <button type="button" data-size="-1" aria-label="Letra más pequeña">A−</button><button type="button" data-size="1" aria-label="Letra más grande">A+</button></div>
        <div class="te-row">${alBtns("data-align")}</div>
        <div class="te-row"><button type="button" data-act="hide">Ocultar</button><button type="button" data-act="reset-box">Quitar cambios de aspecto</button></div></fieldset>
      <fieldset class="te-sec"><p class="te-h">Colores de toda la web</p>
        <div class="te-row">${[["--accent", "Principal"], ["--bg", "Fondo"], ["--ink", "Texto"], ["--panel", "Tarjetas"], ["--leaf", "Completado"]].map(([v, l]) => colorChip(`data-var='${v}'`, l)).join("")}</div>
        <p class="te-note">Valen igual en modo claro y oscuro: revisa los dos.</p>
        <button type="button" data-act="reset-vars">Volver a los colores originales</button></fieldset>
      <p class="te-st" role="status"></p>
      <button type="button" class="te-ok" data-act="ok">Cerrar el panel</button>`;
    document.body.append(wrap, pop);
    ta = $("textarea", pop); st = $(".te-st", pop);
    toggle.addEventListener("click", () => setMode(!mode));
    ta.addEventListener("input", commitText);
    const keep = () => { sel = [ta.selectionStart, ta.selectionEnd]; };
    ["select", "keyup", "mouseup", "focus"].forEach(ev => ta.addEventListener(ev, keep));
    pop.addEventListener("mousedown", e => { if (e.target.closest("[data-s=fmt] button")) e.preventDefault(); });
    pop.addEventListener("click", onClick);
    pop.addEventListener("input", e => { const chip = e.target.closest(".te-chip"); if (chip) $("i", chip).style.background = e.target.value; });
    pop.addEventListener("change", onChange);
    /* con el modo activo, pulsar selecciona y nada más de la página se dispara; con Ctrl (o ⌘) la página funciona normal */
    document.addEventListener("click", e => {
      if (!mode || e.target.closest(".te-ui")) return;
      if (e.ctrlKey || e.metaKey) {
        const a = e.target.closest("a[href]");
        if (a) { e.preventDefault(); location.href = a.getAttribute("href"); }
        return;
      }
      e.preventDefault(); e.stopPropagation();
      select(e.target.closest("text, tspan") || (isSvg(e.target) ? e.target.closest("svg") : e.target));
    }, true);
    document.addEventListener("keydown", e => { if (e.key === "Escape" && mode && !pop.hidden) { e.stopPropagation(); close(); } }, true);
  }

  /* ---------- selección ---------- */
  function select(el) {
    $("[data-te-sel]")?.removeAttribute("data-te-sel");
    cur = el; el.setAttribute("data-te-sel", "");
    textEl = el._te ? el : null;
    if (!textEl) { const inner = [...el.querySelectorAll("*")].filter(x => x._te); if (inner.length === 1) textEl = inner[0]; }
    if (!textEl) { for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) if (p._v) { textEl = p; break; } }
    const img = el.localName === "img" ? el : el.querySelector(":scope > img"), link = el.closest("a[href]");
    pop.hidden = false;
    $("[data-s=text]", pop).hidden = !textEl;
    $("[data-s=img]", pop).hidden = !img;
    $("[data-s=link]", pop).hidden = !link;
    $("[data-s=box]", pop).hidden = false;
    if (textEl) { ta.value = T[textKey(textEl)] || textEl._o; $("[data-s=fmt]", pop).hidden = isSvg(textEl); sel = [0, 0]; }
    if (img) { $("[data-img=url]", pop).value = ""; $("[data-img=file]", pop).value = ""; }
    if (link) $("[data-link]", pop).value = link.getAttribute("href");
    $("[data-act=hide]", pop).textContent = el.hasAttribute("data-te-off") ? "Mostrar" : "Ocultar";
    status("");
  }
  const imgOf = () => (cur.localName === "img" ? cur : cur.querySelector(":scope > img"));
  const styKey = () => `txt:@sty|${page()}|${selector(cur)}`;
  const styGet = () => { try { return JSON.parse(T[styKey()] || "{}"); } catch { return {}; } };
  function styPut(patch) {
    if (!cur) return;
    const s = patch ? { ...styGet(), ...patch } : {};
    Object.keys(s).forEach(k => { if (!s[k]) delete s[k]; });
    save(styKey(), Object.keys(s).length ? JSON.stringify(s) : "");
  }
  function commitText() {
    if (!textEl) return;
    save(textKey(textEl), norm(ta.value) === textEl._o ? "" : ta.value);
  }
  function wrapSel(open, closeTag) {
    let [a, z] = sel; if (a === z) { a = 0; z = ta.value.length; }
    const part = ta.value.slice(a, z), out = open ? part.split("\n").map(l => (l.trim() ? open + l + closeTag : l)).join("\n") : rich.plain(part);
    ta.value = ta.value.slice(0, a) + out + ta.value.slice(z); ta.focus(); ta.setSelectionRange(a, a + out.length); sel = [a, a + out.length]; commitText();
  }
  function alignSel(k) {
    const v = ta.value; let [a, z] = sel, s = 0, e = v.length;
    if (a !== z) { s = v.lastIndexOf("\n", a - 1) + 1; e = v.indexOf("\n", z); if (e < 0) e = v.length; }
    const RX = /\[a=[lcrj]\]|\[\/a\]/g;
    const out = v.slice(s, e).split("\n").map(l => (l.trim() ? (k === "l" ? l.replace(RX, "") : `[a=${k}]${l.replace(RX, "")}[/a]`) : l)).join("\n");
    ta.value = v.slice(0, s) + out + v.slice(e); ta.focus(); ta.setSelectionRange(s, s + out.length); sel = [s, s + out.length]; commitText();
  }
  function onClick(e) {
    const b = e.target.closest("button"); if (!b) return;
    const d = b.dataset;
    if (d.al) alignSel(d.al);
    else if (d.f === "b") wrapSel("[b]", "[/b]");
    else if (d.f === "x") wrapSel(null);
    else if (d.align) styPut({ "text-align": d.align });
    else if (d.size) { const now = parseFloat(getComputedStyle(cur).fontSize) || 16; styPut({ "font-size": Math.max(8, Math.min(140, Math.round(now + +d.size * Math.max(1, now * .08)))) + "px" }); }
    else if (d.act === "up") { if (cur?.parentElement && cur.parentElement !== document.body) select(cur.parentElement); }
    else if (d.act === "side") pop.classList.toggle("te-left");
    else if (d.act === "reset-text") { ta.value = textEl._o; commitText(); }
    else if (d.act === "reset-img") { const i = imgOf(); if (i?._asrc) save("txt:@img|" + i._asrc.o, ""); }
    else if (d.act === "reset-link") { const a = cur.closest("a[href]"); if (a?._ahref) { save("txt:@href|" + a._ahref.o, ""); $("[data-link]", pop).value = a.getAttribute("href"); } }
    else if (d.act === "hide") { const off = cur.hasAttribute("data-te-off"); styPut({ hide: off ? "" : "1" }); b.textContent = off ? "Ocultar" : "Mostrar"; }
    else if (d.act === "reset-box") styPut(null);
    else if (d.act === "reset-vars") VARS.forEach(v => { if (T["txt:@var|" + v]) save("txt:@var|" + v, ""); });
    else if (d.act === "ok") close();
  }
  async function onChange(e) {
    const t = e.target;
    if (t.matches("[data-f=c]")) wrapSel(`[c=${t.value}]`, "[/c]");
    else if (t.matches("[data-f=t]") && t.value) { wrapSel(`[t=${t.value}]`, "[/t]"); t.value = ""; }
    else if (t.matches("[data-f=f]") && t.value) { wrapSel(`[f=${t.value}]`, "[/f]"); t.value = ""; }
    else if (t.matches("[data-sty]")) styPut(isSvg(cur) && t.dataset.sty === "color" ? { fill: t.value } : { [t.dataset.sty]: t.value });
    else if (t.matches("[data-var]")) save("txt:@var|" + t.dataset.var, t.value);
    else if (t.matches("[data-img]")) {
      const i = imgOf(); if (!i?._asrc) return;
      let url = t.value.trim();
      if (t.dataset.img === "file") { if (!t.files[0]) return; try { url = await shrink(t.files[0]); } catch { status("No se pudo leer esa imagen", true); return; } }
      if (url && safeUrl(url)) save("txt:@img|" + i._asrc.o, url);
    } else if (t.matches("[data-link]")) {
      const a = cur.closest("a[href]"), url = t.value.trim();
      if (!a?._ahref) return;
      if (url && !safeUrl(url)) { status("Esa dirección no vale", true); return; }
      save("txt:@href|" + a._ahref.o, url === a._ahref.o ? "" : url);
    }
  }
  /* la imagen subida se reduce y se guarda junto al resto de cambios (sin depósito aparte) */
  async function shrink(file) {
    const bmp = await createImageBitmap(file), k = Math.min(1, 1200 / Math.max(bmp.width, bmp.height));
    const c = document.createElement("canvas"); c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
    c.getContext("2d").drawImage(bmp, 0, 0, c.width, c.height);
    return c.toDataURL("image/webp", .82);
  }
  function close() { pop.hidden = true; $("[data-te-sel]")?.removeAttribute("data-te-sel"); cur = textEl = null; flush(); }
  function setMode(v) {
    mode = v; document.body.classList.toggle("te-on", v);
    toggle.setAttribute("aria-pressed", String(v)); $("span", toggle).textContent = v ? "Terminar de editar" : "Editar la web";
    if (v) {
      apply();
      pop.hidden = false; cur = textEl = null;
      ["text", "img", "link", "box"].forEach(s => { $(`[data-s=${s}]`, pop).hidden = true; });
    } else close();
  }
  function status(t, err) { if (st) { st.textContent = t; st.classList.toggle("err", !!err); } }

  const style = document.createElement("style"); style.textContent = css; document.head.appendChild(style);
  const start = () => load().catch(() => {}).finally(() => {
    apply();
    if (admin) buildUI(); else if (toggle) { if (mode) setMode(false); toggle.hidden = true; }
  });
  start();
  /* en la Academia se puede iniciar o cerrar sesión sin recargar */
  let who;
  sb?.auth.onAuthStateChange((ev, session) => {
    const id = session?.user?.id || "";
    if (who !== undefined && id !== who) setTimeout(start, 0);
    who = id;
  });
})();
