/* Textos de toda la web: la administradora puede cambiar el texto, el color de palabras concretas, el tamaño, la letra y la alineación
   (también justificado) de cualquier texto fijo de la aplicación: menú, botones, avisos, rótulos de las visualizaciones…
   Cómo funciona: se guarda un cambio por cada texto de origen («Recursos» → «Mis recursos») en acad_settings, clave «textos».
   Un observador aplica los cambios cada vez que la aplicación dibuja algo, así que sirve para todas las vistas.
   Un mismo texto que aparezca en varios sitios cambia en todos. Los textos de los documentos y de las diapositivas se siguen
   editando en Editar contenido (con su barra de formato); la portada, en Portada web. Marcas de formato: data.js (academiaRich). */
window.Textos = (() => {
  const R = window.academiaRich;
  /* fuera: lo que ya tiene su propio editor o es un dato (pacientes, títulos de documentos, bloques), la portada y las barras */
  const OUT = "#portada, .rt-bar, .p-panel, .toast, .save-state, .edit-pill, .pat, .account-name, .about p, .blk-p, .blk-h, .blk-li, .item-title, .sec-title, .file-title, .lbl-text, textarea, input, select, option, script, style, svg, canvas, noscript, [contenteditable=false]";
  /* fuentes bajo cada gráfico o imagen: se editan (y se borran) enteras, con autores y enlaces */
  const REFS = ".pr-ref, .gb-ref, .dc-ref, .up-ref";
  const srcOf = el => window.academiaFijos.serial(el).replace(/\s+/g, " ").trim();
  const ALIGN = ["left", "center", "right", "justify"];
  let map = { t: {}, a: {}, h: {}, p: {}, s: {}, w: {}, m: [] }, layout = false, sel = null, lay = null, save = () => {}, editing = false, obs = null, bar = null, cur = null, busy = false, started = false;

  const keyOf = el => el.textContent.replace(/\s+/g, " ").trim();
  const worth = k => k.length > 1 && !/^[\d\s/%·:.,+\-–—×()]+$/.test(k);
  /* las etiquetas que pone el propio formato (rt-f, negrita dentro de un texto cambiado) no son textos aparte: tienen la misma
     clave que el original y, si se tratan como texto, el cambio se vuelve a aplicar encima cada vez (el tamaño crecía solo) */
  const ours = el => !!(el.closest("rt-f") || el.parentElement?.closest("[data-txv]:not(.pr-ref, .gb-ref, .dc-ref, .up-ref)"));
  const eligible = el => {
    if (el.nodeType !== 1 || el.closest(OUT) || ours(el)) return false;
    if (el.matches(REFS)) return true;
    /* dentro de una fuente no se edita trozo a trozo (salvo los cambios ya guardados así) */
    if (el.parentElement?.closest(REFS)) return map.t[el.__k ?? keyOf(el)] !== undefined;
    return el.__k !== undefined || (el.childElementCount === 0 && worth(keyOf(el)));
  };

  function apply(el) {
    if (!eligible(el)) return;
    /* texto de origen. Solo se vuelve a leer si lo que se ve no es un cambio nuestro (o la aplicación lo ha sustituido):
       si no, el texto ya editado pasaría a ser el «original» y el siguiente cambio se perdería al recargar */
    if (el.childElementCount === 0 && (el.dataset.txv === undefined || keyOf(el) !== el.__shown)) { el.__k = keyOf(el); delete el.dataset.txv; }
    const ref = el.matches(REFS);
    if (ref && el.__orig === undefined) { el.__k = keyOf(el); el.__orig = el.innerHTML; el.__src = srcOf(el); delete el.dataset.txv; }
    const k = el.__k, v = map.t[k], a = map.a[k];
    if (v !== undefined && el.dataset.txv !== v) { el.innerHTML = ref ? window.academiaFijos.linked(v) : R.html(v); el.dataset.txv = v; el.__shown = keyOf(el); }
    else if (v === undefined && el.dataset.txv !== undefined) { if (ref) el.innerHTML = el.__orig; else el.textContent = k; delete el.dataset.txv; }
    if (ref) el.classList.toggle("tx-vacio", v === "" && !editing);   /* borrada: fuera, sin dejar hueco */
    if (ALIGN.includes(a)) { el.style.display = "block"; el.style.textAlign = a; el.dataset.txa = "1"; }
    else if (el.dataset.txa) { el.style.display = ""; el.style.textAlign = ""; delete el.dataset.txa; }
    if (editing && !layout) { el.contentEditable = "true"; el.dataset.tx = "e"; }
  }
  const applyTree = root => { apply(root); root.querySelectorAll("*").forEach(apply); };
  const run = fn => { busy = true; obs?.takeRecords(); try { fn(); } finally { obs?.takeRecords(); busy = false; } };

  function watch() {
    if (obs) return;
    const q = new Set(); let t = 0;
    obs = new MutationObserver(ms => {
      if (busy) return;
      for (const m of ms) { if (m.addedNodes.length) q.add(m.target); for (const n of m.addedNodes) if (n.nodeType === 1) q.add(n); }
      if (!t) t = setTimeout(() => { t = 0; run(() => { q.forEach(n => n.isConnected && n.nodeType === 1 && applyTree(n)); q.clear(); layoutAll(); }); }, 30);
    });
    obs.observe(document.body, { childList: true, subtree: true });
  }

  /* ---------- lectura de lo escrito: tramo a tramo, sin etiquetas anidadas ---------- */
  const hexOf = c => { const m = /^rgb\((\d+), (\d+), (\d+)/.exec(c); return m ? "#" + m.slice(1).map(x => (+x).toString(16).padStart(2, "0")).join("") : /^#[0-9a-f]{6}$/i.test(c) ? c : ""; };
  function runsOf(el) {
    const out = [], w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    for (let t; (t = w.nextNode());) {
      const s = { text: t.nodeValue, b: "", c: "", t: "", f: "" };
      for (let n = t.parentElement; n && n !== el; n = n.parentElement) {
        if (/^(B|STRONG)$/.test(n.tagName) || /^(bold|[6-9]00)$/.test(n.style.fontWeight)) s.b = "1";
        if (!s.c) s.c = hexOf(n.style.color || "");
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
  function store(el, value) {
    const k = el.__k; if (k === undefined) return;
    if (!keyOf(el)) value = "";   /* borrado: se guarda vacío; «Texto original» o «Restaurar todos» lo recuperan */
    if (value === (el.matches(REFS) ? el.__src : k)) delete map.t[k]; else map.t[k] = value;
    el.dataset.txv = map.t[k] ?? ""; if (map.t[k] === undefined) delete el.dataset.txv;
    el.__shown = keyOf(el);
    persist();
  }
  const persist = () => { for (const k of Object.keys(map.a)) if (!map.a[k]) delete map.a[k]; save(JSON.stringify(map)); };
  const hasLay = () => Object.keys(map.h).length || Object.keys(map.p).length || Object.keys(map.s).length || Object.keys(map.w).length || map.m.length;


  /* ---------- mover, cambiar de tamaño y borrar (párrafos, textos e imágenes) ----------
     Borrar = ocultar: lo de alrededor se recoloca solo (el hueco se cierra). Soltar sobre otro elemento lo coloca antes o después de él
     y todo se reajusta; soltarlo en un sitio libre lo deja desplazado. Se guarda por «clave» (texto o imagen), como los textos. */
  const CAND = "img, svg, h1, h2, h3, h4, p, .blk-p, .blk-h, .blk-li, .blk-quote";
  const SKIP = ".rt-bar, .tx-lay, .toast, .p-panel, button, textarea, input, select, option, script, style, noscript";
  const hash = str => { let h = 0; for (let i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) | 0; return (h >>> 0).toString(36); };
  /* data-mv: piezas con nombre propio (dibujos y números de las guías). Se mueven libres, aunque sean pequeñas, iguales entre sí o vayan dentro de un botón */
  function lk(el) {
    if (el.dataset.mv) return "m:" + el.dataset.mv;
    if (el.tagName === "IMG") return "i:" + (el.getAttribute("src") || "").split("/").pop();
    /* la clave se calcula una sola vez, con el dibujo aún intacto: al moverlo cambian su estilo y su clase */
    if (el instanceof SVGElement) return (el.__lk ??= "s:" + hash(el.outerHTML.slice(0, 400)));
    return "t:" + (el.__k ?? keyOf(el));
  }
  const view = () => document.getElementById("view");
  const isCand = el => el.nodeType === 1 && view()?.contains(el) && !ours(el) && (!!el.dataset.mv || (!el.closest(SKIP) && !(el instanceof SVGElement && (el.tagName !== "svg" || el.parentElement?.closest("svg"))) && (!/^(IMG|svg)$/.test(el.tagName) || (!el.closest("a, summary, label") && (el.dataset.txh || (el.getBoundingClientRect().width >= 40 && el.getBoundingClientRect().height >= 24))))
    && ((el.matches(CAND) && (/^(IMG|svg)$/.test(el.tagName) || worth(keyOf(el)))) || (el.childElementCount === 0 && worth(keyOf(el)) && !el.closest("h1, h2, h3, h4, p, .blk-p, .blk-h, .blk-li, .blk-quote, summary, label, svg")))));
  const allCands = () => [...(view()?.querySelectorAll("*") || [])].filter(isCand);
  /* el contenedor de referencia para el ancho: el más cercano con container-type (la diapositiva); si no hay, el padre */
  const box = el => { for (let n = el.parentElement; n && n !== document.body; n = n.parentElement) if (getComputedStyle(n).containerType !== "normal") return n; return null; };
  const widthPct = el => { const b = box(el) || el.parentElement, cw = b.getBoundingClientRect().width; return cw ? Math.round(el.getBoundingClientRect().width / cw * 100) : 50; };
  function layoutOne(el) {
    const k = lk(el), p = map.p[k], z = map.s[k], hide = !!map.h[k];
    el.style.translate = p ? `${p[0] / (z || 1)}px ${p[1] / (z || 1)}px` : "";
    el.style.zoom = z && z !== 1 ? z : "";
    const w = map.w[k], cq = box(el);
    if (w) { el.style.width = cq ? "calc(" + w + " * 1cqi)" : w + "%"; el.dataset.txw = "1"; } else if (el.dataset.txw) { el.style.width = ""; delete el.dataset.txw; }
    if (hide) { el.dataset.txh = "1"; el.style.display = layout ? "" : "none"; }
    else if (el.dataset.txh) { delete el.dataset.txh; el.style.display = ""; }
    el.classList.toggle("tx-ghost", hide && layout); el.classList.toggle("tx-cand", layout);
  }
  function layoutAll() {
    if (!hasLay() && !layout && !document.querySelector("[data-txh], .tx-cand")) return;
    run(() => {
      const list = allCands(), by = new Map();
      list.forEach(el => { const k = lk(el); (by.get(k) || by.set(k, []).get(k)).push(el); });
      list.forEach(layoutOne);
      for (const [k, t, w] of map.m) {
        const a = by.get(k)?.[0], b = (by.get(t) || []).find(x => x !== a);
        if (!a || !b || a.contains(b) || b.contains(a)) continue;
        if (w === "a" ? b.nextElementSibling === a : a.nextElementSibling === b) continue;
        b.parentNode.insertBefore(a, w === "a" ? b.nextSibling : b);
      }
    });
  }
  const candAt = (x, y, not) => {
    for (let el = document.elementFromPoint(x, y); el && el !== document.body; el = el.parentElement) {
      if (el.closest(".tx-lay, .tx-bar")) return null;
      if (not && (el === not || not.contains(el))) continue;
      if (isCand(el)) return el;
    }
    return null;
  };
  const dropAt = (e, not) => { const t = candAt(e.clientX, e.clientY, not); return t?.dataset.mv ? null : t; };
  function drawLay() {
    lay?.remove(); lay = null;
    if (!layout || !sel?.isConnected) return;
    const k = lk(sel), r = sel.getBoundingClientRect(), img = !!sel.dataset.mv || sel.tagName === "IMG" || sel instanceof SVGElement, hid = !!map.h[k];
    lay = document.createElement("div"); lay.className = "tx-lay";
    lay.innerHTML = `<button type="button" data-l="del">${hid ? "Mostrar" : "Borrar"}</button>` +
      (img ? `<button type="button" data-l="min" aria-label="Más pequeña">−</button><button type="button" data-l="mag" aria-label="Más grande">+</button>` : "") +
      (img ? "" : `<button type="button" data-l="nar" aria-label="Menos ancho">◂</button><button type="button" data-l="wid" aria-label="Más ancho">▸</button><button type="button" data-l="full">Todo el ancho</button>`) +
      `<button type="button" data-l="home">Volver a su sitio</button>`;
    lay.style.left = Math.max(8, Math.min(innerWidth - 300, r.left)) + "px";
    lay.style.top = Math.max(8, r.top - 44) + "px";
    document.body.append(lay);
    lay.addEventListener("mousedown", e => e.preventDefault());
    lay.addEventListener("click", e => {
      const b = e.target.closest("button"); if (!b || !sel) return;
      const k = lk(sel), a = b.dataset.l;
      if (a === "del") { if (map.h[k]) delete map.h[k]; else map.h[k] = 1; }
      else if (a === "min" || a === "mag") { const z = Math.round((map.s[k] || 1) * (a === "mag" ? 1.15 : 1 / 1.15) * 100) / 100; if (Math.abs(z - 1) < .03) delete map.s[k]; else map.s[k] = Math.max(.2, Math.min(3, z)); }
      else if (a === "nar" || a === "wid") { const cur = map.w[k] || widthPct(sel); map.w[k] = Math.max(15, Math.min(100, cur + (a === "wid" ? 10 : -10))); }
      else if (a === "full") {
        const b = box(sel) || sel.parentElement, was = sel.style.translate; sel.style.translate = ""; delete map.p[k]; map.w[k] = 100; layoutAll();
        const dx = b.getBoundingClientRect().left - sel.getBoundingClientRect().left; if (Math.abs(dx) > 1) map.p[k] = [Math.round(dx), 0];
      }
      else if (a === "home") { delete map.w[k]; delete map.p[k]; delete map.s[k]; delete map.h[k]; const had = map.m.length; map.m = map.m.filter(m => m[0] !== k); persist(); if (had !== map.m.length) return setTimeout(() => location.reload(), 600); }
      persist(); layoutAll(); drawLay();
    });
  }
  function onDown(ev) {
    if (!editing || !layout || ev.button !== 0 || ev.target.closest(".tx-bar, .tx-lay")) return;
    const el = candAt(ev.clientX, ev.clientY);
    if (!el) { sel = null; return drawLay(); }
    ev.preventDefault();
    const k = lk(el), z = map.s[k] || 1, base = map.p[k] || [0, 0], x0 = ev.clientX, y0 = ev.clientY; let moved = false;
    const mv = e => {
      const dx = e.clientX - x0, dy = e.clientY - y0;
      if (!moved && Math.hypot(dx, dy) < 5) return;
      if (!moved) { moved = true; el.style.pointerEvents = "none"; el.style.zIndex = "60"; el.style.transition = "none"; lay?.remove(); lay = null; }
      el.style.translate = `${(base[0] + dx) / z}px ${(base[1] + dy) / z}px`;
      document.querySelectorAll(".tx-drop").forEach(n => n.classList.remove("tx-drop"));
      if (!el.dataset.mv) dropAt(e, el)?.classList.add("tx-drop");
    };
    const up = e => {
      removeEventListener("pointermove", mv); removeEventListener("pointerup", up);
      document.querySelectorAll(".tx-drop").forEach(n => n.classList.remove("tx-drop"));
      el.style.pointerEvents = ""; el.style.zIndex = ""; el.style.transition = "";
      sel = el;
      if (moved) {
        const t = !el.dataset.mv && dropAt(e, el), tk = t && lk(t);
        if (t && tk !== k && !t.contains(el) && !el.contains(t)) {
          const r = t.getBoundingClientRect(), cs = getComputedStyle(t.parentElement), row = /^row/.test(cs.flexDirection) && cs.display.includes("flex");
          const after = row ? e.clientX > r.left + r.width / 2 : e.clientY > r.top + r.height / 2;
          delete map.p[k]; el.style.translate = "";
          map.m = map.m.filter(m => m[0] !== k); map.m.push([k, tk, after ? "a" : "b"]);
        } else map.p[k] = [Math.round(base[0] + e.clientX - x0), Math.round(base[1] + e.clientY - y0)];
        persist(); layoutAll();
      }
      drawLay();
    };
    addEventListener("pointermove", mv); addEventListener("pointerup", up);
  }
  function setLayout(on) {
    layout = on; document.body.classList.toggle("tx-layout", on); sel = null; drawLay();
    document.querySelectorAll("[data-tx=e]").forEach(n => { n.removeAttribute("contenteditable"); delete n.dataset.tx; });
    bar?.querySelector("[data-fm=lay]")?.classList.toggle("on", on);
    hint(on ? "Arrastra un texto o una imagen para moverlo. Suéltalo sobre otro para colocarlo antes o después. Pulsa para borrar o cambiar el tamaño." : "Pulsa sobre cualquier texto y escríbelo. Selecciona palabras para darles formato.");
    run(() => applyTree(document.body)); layoutAll();
  }

  /* ---------- barra de formato ---------- */
  function keepSel() {
    const sel = getSelection(); if (!editing || !sel.rangeCount) return;
    const r = sel.getRangeAt(0), el = (r.startContainer.nodeType === 1 ? r.startContainer : r.startContainer.parentElement)?.closest("[data-tx=e]");
    if (!el || !el.contains(r.endContainer)) return;
    const pre = document.createRange(); pre.selectNodeContents(el); pre.setEnd(r.startContainer, r.startOffset);
    const a = pre.toString().length; cur = { el, a, z: a + r.toString().length };
    bar.querySelector(".tx-what").textContent = r.toString() ? "«" + r.toString().slice(0, 28) + "»" : "Todo el texto";
    showSize();
  }
  const sizeNow = () => R.size.ofRuns(runsOf(cur.el), cur.a === cur.z ? 0 : cur.a);
  const showSize = () => R.size.show(bar, cur?.el?.isConnected ? sizeNow() : 100);
  function resize(dir) {
    if (!cur?.el?.isConnected) return format("t", "");   /* avisa de que falta elegir un texto */
    const n = R.size.next(sizeNow(), dir);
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
    const el = cur?.el; if (!el || !el.isConnected) return hint("Pulsa antes sobre un texto de la página.");
    const k = el.__k, ref = el.matches(REFS);
    if (ref && !["align", "reset"].includes(key)) return hint("Las fuentes no llevan formato: escribe o borra directamente.");
    if (key === "align") { if (value) map.a[k] = value; else delete map.a[k]; run(() => apply(el)); return persist(); }
    if (key === "reset") { delete map.t[k]; delete map.a[k]; run(() => { delete el.dataset.txv; if (ref) el.innerHTML = el.__orig; else el.textContent = k; apply(el); }); return persist(); }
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
    const m = marks(split);
    run(() => { el.innerHTML = R.html(m); }); store(el, m);
    el.focus({ preventScroll: true }); if (cur.a !== cur.z) selectRange(el, cur.a, cur.z);
  }
  const hint = t => { const s = bar?.querySelector(".tx-what"); if (s) s.textContent = t; };

  function makeBar() {
    bar = document.createElement("div"); bar.className = "rt-bar tx-bar"; bar.setAttribute("role", "toolbar"); bar.setAttribute("aria-label", "Formato de los textos de la web");
    const al = (v, t, d) => `<button type="button" data-al="${v}" title="${t}" aria-label="${t}"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="${d}"/></svg></button>`;
    bar.innerHTML = `<span class="tx-what">Pulsa sobre cualquier texto y escríbelo. Selecciona palabras para darles formato.</span>
      <button type="button" data-fm="b" title="Negrita" aria-label="Negrita"><b>B</b></button>
      <label class="rt-col" title="Color de la selección"><span aria-hidden="true">A</span><i class="rt-sw"></i><input type="color" value="#8E1B4C" data-fm-color aria-label="Color de la selección"></label>
      <button type="button" data-fm="nc" title="Devuelve la selección al color de letra original">Color original</button>
      ${R.size.control}
      <select data-fm="f" aria-label="Letra"><option value="-">Letra</option><option value="">La de la web</option><option value="serif">Serif</option><option value="redonda">Redondeada</option></select>
      ${al("left", "Alinear a la izquierda", "M4 6h16M4 10h10M4 14h16M4 18h10")}${al("center", "Centrar", "M4 6h16M7 10h10M4 14h16M7 18h10")}${al("right", "Alinear a la derecha", "M4 6h16M10 10h10M4 14h16M10 18h10")}${al("justify", "Justificar", "M4 6h16M4 10h16M4 14h16M4 18h16")}
      <button type="button" data-fm="x">Quitar formato</button><button type="button" data-fm="reset">Texto original</button>
      <select data-go aria-label="Ir a otra página"><option value="">Ir a…</option><option value="#/planificacion">Planificación</option><option value="#/recursos">Recursos</option><option value="#/pacientes">Pacientes</option></select>
      <button type="button" data-fm="lay" title="Mover, cambiar de tamaño o borrar textos e imágenes">Mover y borrar</button><button type="button" data-fm="all">Restaurar todos</button><button type="button" data-fm="end"><b>Terminar</b></button>`;
    let armed = false;
    bar.addEventListener("mousedown", ev => { if (ev.target.closest("button, label")) ev.preventDefault(); });
    bar.addEventListener("click", ev => {
      const b = ev.target.closest("button"); if (!b) return;
      if (b.dataset.al) return format("align", b.dataset.al);
      if (b.dataset.sz) return resize(+b.dataset.sz);
      const f = b.dataset.fm;
      if (f === "end") return stop();
      if (f === "nc") return format("c", "");
      if (f === "lay") return setLayout(!layout);
      if (f === "all") {
        if (!armed) { armed = true; b.textContent = "¿Seguro? Pulsa otra vez"; return setTimeout(() => { armed = false; b.textContent = "Restaurar todos"; }, 3000); }
        map = { t: {}, a: {}, h: {}, p: {}, s: {}, w: {}, m: [] }; persist(); return setTimeout(() => location.reload(), 900);
      }
      if (f) format(f);
    });
    bar.addEventListener("input", ev => { if (ev.target.matches("[data-fm-color]")) bar.querySelector(".rt-sw").style.background = ev.target.value; });
    bar.addEventListener("change", ev => {
      const t = ev.target;
      if (t.matches("[data-fm-color]")) return format("c", t.value);
      if (t.matches("[data-go]")) { if (t.value) location.hash = t.value; t.value = ""; return; }
      if (t.matches("select") && t.value !== "-") { format(t.dataset.fm, t.value); t.value = "-"; }
    });
    document.body.append(bar);
  }

  function start() {
    editing = true; document.body.classList.add("tx-editing"); makeBar();
    run(() => applyTree(document.body));
    document.getElementById("btn-textos")?.setAttribute("aria-pressed", "true");
  }
  function stop() {
    if (layout) setLayout(false);
    editing = false; document.body.classList.remove("tx-editing"); bar?.remove(); bar = null; cur = null;
    document.querySelectorAll("[data-tx=e]").forEach(n => { n.removeAttribute("contenteditable"); delete n.dataset.tx; });
    document.getElementById("btn-textos")?.setAttribute("aria-pressed", "false");
    run(() => applyTree(document.body));
  }

  function init() {
    if (started) return; started = true;
    document.addEventListener("input", ev => {
      const el = ev.target.closest?.("[data-tx=e]"); if (!editing || !el) return;
      store(el, el.matches(REFS) ? srcOf(el) : marks(runsOf(el)));
    });
    document.addEventListener("keydown", ev => { if (editing && ev.target.closest?.("[data-tx=e]") && ev.key === "Enter") { ev.preventDefault(); ev.target.blur(); } });
    document.addEventListener("focusout", ev => { if (editing && ev.target.closest?.("[data-tx=e]")) setTimeout(() => run(() => applyTree(document.body)), 0); });
    document.addEventListener("paste", ev => { if (editing && ev.target.closest?.("[data-tx=e]")) { ev.preventDefault(); document.execCommand("insertText", false, ev.clipboardData.getData("text/plain").replace(/\s+/g, " ")); } });
    document.addEventListener("pointerdown", onDown, true);
    addEventListener("scroll", () => { if (lay) drawLay(); }, true);
    document.addEventListener("keydown", ev => { if (editing && layout && sel && (ev.key === "Delete" || ev.key === "Backspace")) { ev.preventDefault(); map.h[lk(sel)] = 1; persist(); layoutAll(); drawLay(); } });
    document.addEventListener("selectionchange", () => { if (editing && bar) keepSel(); });
    /* con el modo activo, los botones y enlaces no hacen su función: sirven para escribir en ellos (Ir a… cambia de página) */
    document.addEventListener("click", ev => {
      if (!editing || ev.target.closest(".tx-bar, .tx-lay, #btn-textos, #btn-edit")) return;
      if (ev.target.closest("a, button, summary, label, [role=button], [role=tab]")) { ev.preventDefault(); ev.stopPropagation(); }
    }, true);
  }

  /* la aplicación llama a esto con lo guardado y la función para guardar */
  function load(json, saver) {
    try { const o = JSON.parse(json || "{}"); map = { t: o.t || {}, a: o.a || {}, h: o.h || {}, p: o.p || {}, s: o.s || {}, w: o.w || {}, m: o.m || [] }; } catch { map = { t: {}, a: {}, h: {}, p: {}, s: {}, w: {}, m: [] }; }
    if (saver) save = saver;
    init(); watch();
    run(() => { applyTree(document.body); layoutAll(); });
  }
  return { load, start, stop, toggle: () => (editing ? stop() : start()), get editing() { return editing; } };
})();
