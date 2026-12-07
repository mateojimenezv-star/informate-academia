/* Editor de textos para las páginas sueltas (portada inicio-nevera.html y vistas sueltas de los recursos).
   Mismo sistema que «Editar textos» dentro de la Academia (app.js): cada cambio se guarda en acad_settings con la clave
   «txt:<texto original>» y se aplica a todas las veces que aparece ese texto, aquí y en la Academia.
   Solo la administradora ve el botón «Editar textos». Admite el formato de academiaRich (data.js): color de palabras,
   negrita, tamaño, letra y alineación/justificado.
   Necesita: config.js, supabase-js y data.js cargados antes. Con ?demo en la URL funciona sin base de datos (solo en este navegador). */
(() => {
  const cfg = window.APP_CONFIG || {}, rich = window.academiaRich;
  if (!rich) return;
  const DEMO = new URLSearchParams(location.search).has("demo"), DEMO_KEY = "academia-textos-demo";
  const sb = !DEMO && window.supabase && cfg.SUPABASE_URL ? window.supabase.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_ANON_KEY, { auth: { persistSession: true, autoRefreshToken: true } }) : null;
  const $ = (s, r = document) => r.querySelector(s);
  const norm = s => String(s ?? "").replace(/\s+/g, " ").trim();
  let T = {}, admin = false, mode = false, cur = null;

  /* ---------- qué textos se pueden editar ---------- */
  const SKIP = "script, style, noscript, svg, input, textarea, select, option, [aria-live], .te-ui, .skip, [data-no-editar]";
  const isCand = el => {
    if (el.closest(SKIP)) return false;
    if (el.children.length && ![...el.children].every(k => k.classList.contains("w"))) return false;
    const t = norm(el.textContent);
    return t.length > 1 && /\p{L}{2}/u.test(t);
  };
  /* lo que hay dentro de un texto ya cambiado (sus colores, negritas…) no es un texto aparte */
  const inOverride = el => { for (let p = el.parentElement; p; p = p.parentElement) if (p._v) return true; return false; };
  function apply() {
    document.body.querySelectorAll("*").forEach(el => {
      if (el._te === undefined) el._te = !inOverride(el) && isCand(el);
      if (!el._te) return;
      const now = norm(el.textContent);
      if (el._o === undefined || (now !== el._o && now !== el._s)) el._o = now;
      const v = T["txt:" + el._o] || "";
      if (v) { if (el._v !== v) { el.innerHTML = rich.html(v); el._v = v; el._s = norm(el.textContent); } }
      else if (el._v) { el.textContent = el._o; el._v = null; el._s = el._o; }
      if (mode) el.setAttribute("data-te", ""); else el.removeAttribute("data-te");
    });
  }
  /* los recursos cambian de diapositiva sin recargar: se vuelve a aplicar cuando cambia la página */
  let raf = 0;
  new MutationObserver(() => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; apply(); }); }).observe(document.body, { childList: true, subtree: true });

  /* ---------- cargar y guardar ---------- */
  async function load() {
    if (DEMO) { try { T = JSON.parse(localStorage.getItem(DEMO_KEY) || "{}"); } catch { T = {}; } admin = true; return; }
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
  }
  async function flush() {
    clearTimeout(saveT); if (!pending.size) return;
    const rows = [...pending].map(([key, value]) => ({ key, value })); pending.clear();
    if (DEMO) { localStorage.setItem(DEMO_KEY, JSON.stringify(T)); status("Guardado"); return; }
    const { error } = await sb.from("acad_settings").upsert(rows, { onConflict: "key" });
    status(error ? "No se pudo guardar: " + error.message : "Guardado", !!error);
  }
  addEventListener("beforeunload", () => { if (pending.size) flush(); });

  /* ---------- interfaz (solo administradora) ---------- */
  const css = `
  .te-ui { font: 500 14px/1.4 var(--font, system-ui, sans-serif); color: var(--ink, #1B2528); }
  .te-toggle { position: fixed; left: 16px; bottom: 16px; z-index: 90; display: inline-flex; align-items: center; gap: 8px; min-height: 44px; padding: 0 16px; border: 1px solid var(--line-ui, #8A9296); border-radius: 999px; background: var(--panel, #fff); box-shadow: 0 10px 30px -12px rgb(0 0 0 / .35); cursor: pointer; font-weight: 700; }
  .te-toggle[aria-pressed="true"] { background: var(--ink, #1B2528); color: var(--bg, #EFECE5); }
  .te-toggle svg { width: 18px; height: 18px; fill: none; stroke: currentColor; stroke-width: 1.8; stroke-linecap: round; }
  .te-on [data-te] { outline: 1.5px dashed var(--accent, #8E1B4C); outline-offset: 3px; border-radius: 3px; cursor: text; }
  .te-on a, .te-on button { cursor: text; }
  @media (hover: hover) { .te-on [data-te]:hover { background: var(--accent-soft, #F6E9EE); color: var(--ink, #1B2528); } }
  .te-pop { position: fixed; z-index: 95; width: min(420px, calc(100vw - 16px)); display: grid; gap: 10px; padding: 14px; border: 1px solid var(--line-ui, #8A9296); border-radius: 12px; background: var(--panel, #fff); box-shadow: 0 2px 4px rgb(0 0 0 / .06), 0 28px 60px -24px rgb(0 0 0 / .5); }
  .te-pop[hidden], .te-toggle[hidden] { display: none; }
  .te-h { margin: 0; font-weight: 700; } .te-h span { display: block; font-weight: 400; font-size: 13px; color: var(--ink-soft, #5A6366); }
  .te-pop textarea { width: 100%; min-height: 96px; resize: vertical; padding: 10px; border: 1px solid var(--line-ui, #8A9296); border-radius: 8px; background: var(--bg, #EFECE5); color: inherit; font: inherit; }
  .te-bar { display: flex; flex-wrap: wrap; gap: 6px; }
  .te-bar button, .te-bar select, .te-col { min-height: 36px; min-width: 36px; padding: 0 9px; border: 1px solid var(--line-ui, #8A9296); border-radius: 8px; background: var(--bg, #EFECE5); color: inherit; font: inherit; cursor: pointer; display: inline-grid; place-items: center; }
  .te-bar svg { width: 18px; height: 18px; fill: none; stroke: currentColor; stroke-width: 1.8; stroke-linecap: round; }
  .te-col { position: relative; grid-auto-flow: column; gap: 6px; font-weight: 800; } .te-col i { width: 14px; height: 14px; border-radius: 4px; background: var(--accent, #8E1B4C); }
  .te-col input { position: absolute; inset: 0; opacity: 0; cursor: pointer; }
  .te-foot { display: flex; justify-content: space-between; align-items: center; gap: 8px; }
  .te-foot button { min-height: 40px; padding: 0 14px; border-radius: 8px; border: 1px solid var(--line-ui, #8A9296); background: transparent; color: inherit; font: inherit; font-weight: 700; cursor: pointer; }
  .te-foot .te-ok { background: var(--leaf, #1E7A4C); border-color: var(--leaf, #1E7A4C); color: #fff; }
  .te-st { font-size: 13px; color: var(--ink-soft, #5A6366); } .te-st.err { color: var(--danger, #B3261E); }
  .te-ui :focus-visible { outline: 3px solid var(--accent, #8E1B4C); outline-offset: 2px; }`;
  const AL = [["l", "Alinear a la izquierda", "M4 6h16M4 10h10M4 14h16M4 18h10"], ["c", "Centrar", "M4 6h16M7 10h10M4 14h16M7 18h10"], ["r", "Alinear a la derecha", "M4 6h16M10 10h10M4 14h16M10 18h10"], ["j", "Justificar", "M4 6h16M4 10h16M4 14h16M4 18h16"]];
  let toggle, pop, ta, st;
  function buildUI() {
    const style = document.createElement("style"); style.textContent = css; document.head.appendChild(style);
    toggle = document.createElement("button");
    toggle.className = "te-ui te-toggle"; toggle.type = "button"; toggle.setAttribute("aria-pressed", "false");
    toggle.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 6h14M12 6v13M9 19h6"/></svg><span>Editar textos</span>`;
    pop = document.createElement("div");
    pop.className = "te-ui te-pop"; pop.hidden = true; pop.setAttribute("role", "dialog"); pop.setAttribute("aria-label", "Editar un texto de la web");
    pop.innerHTML = `<p class="te-h">Texto de la web<span>Cambia este texto en todos los sitios donde aparece. Selecciona una parte para darle formato; sin selección, se aplica a todo.</span></p>
      <div class="te-bar" role="toolbar" aria-label="Formato">
        <button type="button" data-f="b" aria-label="Negrita" title="Negrita"><b>B</b></button>
        <label class="te-col" title="Color de la selección"><span aria-hidden="true">A</span><i></i><input type="color" value="#8E1B4C" data-f="c" aria-label="Color de la selección"></label>
        <select data-f="t" aria-label="Tamaño de la selección"><option value="">Tamaño</option><option value="75">Pequeño</option><option value="125">Grande</option><option value="150">Más grande</option><option value="200">Enorme</option></select>
        ${AL.map(([k, l, d]) => `<button type="button" data-al="${k}" aria-label="${l}" title="${l}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg></button>`).join("")}
        <button type="button" data-f="x" title="Quitar formato">Quitar formato</button>
      </div>
      <textarea aria-label="Texto"></textarea>
      <div class="te-foot"><button type="button" data-act="reset">Volver al original</button><span class="te-st" role="status"></span><button type="button" class="te-ok" data-act="ok">Listo</button></div>`;
    document.body.append(toggle, pop);
    ta = $("textarea", pop); st = $(".te-st", pop);
    toggle.addEventListener("click", () => setMode(!mode));
    ta.addEventListener("input", () => commit());
    let sel = [0, 0]; const keep = () => { sel = [ta.selectionStart, ta.selectionEnd]; };
    ["select", "keyup", "mouseup", "focus"].forEach(ev => ta.addEventListener(ev, keep));
    const wrap = (open, close) => {
      let [a, z] = sel; if (a === z) { a = 0; z = ta.value.length; }
      const part = ta.value.slice(a, z), out = open ? part.split("\n").map(l => (l.trim() ? open + l + close : l)).join("\n") : rich.plain(part);
      ta.value = ta.value.slice(0, a) + out + ta.value.slice(z); ta.focus(); ta.setSelectionRange(a, a + out.length); keep(); commit();
    };
    const align = k => {
      const v = ta.value; let [a, z] = sel, s = 0, e = v.length;
      if (a !== z) { s = v.lastIndexOf("\n", a - 1) + 1; e = v.indexOf("\n", z); if (e < 0) e = v.length; }
      const RX = /\[a=[lcrj]\]|\[\/a\]/g;
      const out = v.slice(s, e).split("\n").map(l => (l.trim() ? (k === "l" ? l.replace(RX, "") : `[a=${k}]${l.replace(RX, "")}[/a]`) : l)).join("\n");
      ta.value = v.slice(0, s) + out + v.slice(e); ta.focus(); ta.setSelectionRange(s, s + out.length); keep(); commit();
    };
    pop.addEventListener("mousedown", e => { if (e.target.closest(".te-bar button")) e.preventDefault(); });
    pop.addEventListener("click", e => {
      const b = e.target.closest("button"); if (!b) return;
      if (b.dataset.al) align(b.dataset.al);
      else if (b.dataset.f === "b") wrap("[b]", "[/b]");
      else if (b.dataset.f === "x") wrap(null);
      else if (b.dataset.act === "reset") { ta.value = cur ? cur._o : ""; commit(); }
      else if (b.dataset.act === "ok") close();
    });
    pop.addEventListener("input", e => { if (e.target.matches("[data-f=c]")) $(".te-col i", pop).style.background = e.target.value; });
    pop.addEventListener("change", e => {
      const t = e.target;
      if (t.matches("[data-f=c]")) wrap(`[c=${t.value}]`, "[/c]");
      if (t.matches("[data-f=t]") && t.value) { wrap(`[t=${t.value}]`, "[/t]"); t.value = ""; }
    });
    /* con el modo activo, pulsar un texto lo abre y nada más de la página se dispara (enlaces, botones, la nevera…) */
    document.addEventListener("click", e => {
      if (!mode || e.target.closest(".te-ui")) return;
      e.preventDefault(); e.stopPropagation();
      const el = e.target.closest("[data-te]") || e.target.querySelector?.("[data-te]");
      if (el) open(el); else close();
    }, true);
    document.addEventListener("keydown", e => { if (e.key === "Escape" && !pop.hidden) close(); });
  }
  function commit() {
    if (!cur) return;
    const key = "txt:" + cur._o, val = norm(ta.value) === cur._o ? "" : ta.value;
    save(key, val); apply();
  }
  function open(el) {
    cur = el; ta.value = T["txt:" + el._o] || el._o; pop.hidden = false;
    const r = el.getBoundingClientRect(), w = pop.offsetWidth, h = pop.offsetHeight;
    pop.style.left = Math.max(8, Math.min(r.left, innerWidth - w - 8)) + "px";
    pop.style.top = Math.max(8, r.bottom + 8 + h <= innerHeight - 8 ? r.bottom + 8 : r.top - h - 8) + "px";
    ta.focus();
  }
  function close() { pop.hidden = true; cur = null; flush(); }
  function setMode(v) {
    mode = v; document.body.classList.toggle("te-on", v);
    toggle.setAttribute("aria-pressed", String(v)); $("span", toggle).textContent = v ? "Terminar textos" : "Editar textos";
    if (!v) close(); apply();
  }
  function status(t, err) { if (st) { st.textContent = t; st.classList.toggle("err", !!err); } }

  load().catch(() => {}).finally(() => { apply(); if (admin) buildUI(); });
})();
