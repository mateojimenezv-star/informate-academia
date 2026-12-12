/* Edición de las fuentes y de los demás textos de las diapositivas (rótulos de gráficos, botones, mensajes…),
   que están escritos en el código de cada recurso. No hay que tocar cada recurso: en cada diapositiva se guarda
   ov = { "texto original": "texto nuevo" } y aquí se sustituye al pintarla y cada vez que la página cambia un texto.
   - Las cifras que se calculan solas van como {n} («{n} g de azúcar»): el número se conserva.
   - Una fuente se edita entera, con los enlaces como [texto](https://…).
   - Dejar el texto vacío lo borra (se oculta). El título, el texto y la nota tienen sus propios campos y no pasan por aquí.
   window.academiaFijos.apply(root, slides) y .editor(host, { api, slides, id, save }). */
window.academiaFijos = (() => {
  const NUM = /\d+(?:[.,]\d+)*/g;
  const norm = s => String(s ?? "").replace(/\s+/g, " ").trim();
  const tpl = s => s.replace(NUM, "{n}");
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const COPY = ".lbl-h, .lbl-text, .pr-note, .gb-note, script, style, .lbl-bar";   /* ya tienen campo propio, o son la navegación */
  const SLIDE = "[data-slide], [data-sec]";

  function lookup(ov, text) {
    if (Object.prototype.hasOwnProperty.call(ov, text)) return ov[text];
    const k = tpl(text);
    if (k === text || !Object.prototype.hasOwnProperty.call(ov, k)) return null;
    const nums = text.match(NUM) || []; let i = 0;
    return ov[k].replace(/\{n\}/g, () => nums[i++] ?? "");
  }

  /* ---------- fuentes: el párrafo entero, con sus enlaces ---------- */
  function sources(el) {
    const out = new Set();
    el.querySelectorAll('a[href^="http"]').forEach(a => { const p = a.closest("p, li, figcaption, small, div"); if (p && el.contains(p)) out.add(p); });
    el.querySelectorAll("p").forEach(p => { if (/^(Fuentes?|Estudio):/.test(norm(p.textContent))) out.add(p); });
    return [...out].filter(p => !p.closest(COPY));
  }
  const serial = n => n.nodeType === 3 ? n.nodeValue : n.nodeName === "A" ? `[${n.textContent}](${n.getAttribute("href")})` : [...n.childNodes].map(serial).join("");
  const linked = t => esc(t).replace(/\[([^\]]*)\]\((https?:\/\/[^\s)]+)\)|(https?:\/\/[^\s<]+[^\s<.,;])/g,
    (_, label, url, bare) => `<a href="${url || bare}" target="_blank" rel="noopener">${label || url || bare}</a>`);

  const gone = v => v === "" || v === "-";   /* borrado (el guion era la forma antigua) */

  /* ---------- sustituir ---------- */
  const done = new WeakMap();   /* nodo → lo que le hemos puesto (para no sustituir dos veces) */
  function textNodes(el, skipSources) {
    const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), out = [], src = skipSources ? sources(el) : [];
    let n; while ((n = w.nextNode())) { const p = n.parentElement; if (p && !p.closest(COPY) && !src.some(s => s.contains(n)) && norm(n.nodeValue)) out.push(n); }
    return out;
  }
  function paint(slide, ov) {
    sources(slide).forEach(p => {
      if (p.dataset.tx !== undefined) return;
      const v = lookup(ov, norm(serial(p))); if (v === null) return;
      p.dataset.tx = ""; if (gone(v)) p.hidden = true; else p.innerHTML = linked(v);
    });
    textNodes(slide, true).forEach(n => {
      if (done.get(n) === n.nodeValue || n.parentElement.closest("[data-tx]")) return;
      const v = lookup(ov, norm(n.nodeValue)); if (v === null) return;
      const lead = n.nodeValue.match(/^\s*/)[0], tail = n.nodeValue.match(/\s*$/)[0];
      const next = gone(v) ? "" : lead + v + tail;
      done.set(n, next); n.nodeValue = next;
    });
  }
  function apply(root, slides) {
    if (!root) return;
    const map = new Map((slides || []).filter(s => s && s.ov && Object.keys(s.ov).length).map(s => [s.id, s.ov]));
    if (!map.size) return;
    const run = () => root.querySelectorAll(SLIDE).forEach(el => { const ov = map.get(el.dataset.slide || el.dataset.sec); if (ov) paint(el, ov); });
    run();
    new MutationObserver(run).observe(root, { childList: true, characterData: true, subtree: true });
  }

  /* ---------- reunir los textos de una diapositiva: se monta fuera de la pantalla y se pulsa todo ---------- */
  function collect(api, slides, id) {
    const box = document.createElement("div");
    box.setAttribute("aria-hidden", "true"); box.inert = false;
    box.style.cssText = "position:fixed;left:-20000px;top:0;width:1000px;visibility:hidden";
    box.innerHTML = api.html(slides.map(({ ov, ...s }) => s));
    document.body.appendChild(box);
    const root = box.firstElementChild, texts = new Set(), refs = new Set();
    let inst = null;
    try {
      inst = api.mount(root, { still: true });
      const el = root.querySelector(`[data-slide="${id}"], [data-sec="${id}"]`);
      const scan = () => {
        sources(el).forEach(p => refs.add(norm(serial(p))));
        textNodes(el, true).forEach(n => { const t = norm(n.nodeValue); if (/[\p{L}\d]/u.test(t)) texts.add(t); });
      };
      scan();
      const btns = [...el.querySelectorAll("button")];
      btns.forEach(a => { a.click(); scan(); if (btns.length <= 30) btns.forEach(b => { b.click(); scan(); }); });
      el.querySelectorAll('input[type="range"]').forEach(r => {
        const min = +r.min || 0, max = +r.max || 100, step = +r.step || 1;
        [min, min + step, min + 2 * step, (min + max) / 2, max].forEach(v => { r.value = v; r.dispatchEvent(new Event("input", { bubbles: true })); scan(); });
      });
    } finally {
      try { inst && inst.dispose && inst.dispose(); } catch {}
      box.remove();
    }
    /* los que solo cambian en las cifras se juntan en uno con {n} */
    const groups = new Map();
    texts.forEach(t => { const k = tpl(t); if (!groups.has(k)) groups.set(k, []); groups.get(k).push(t); });
    return { refs: [...refs], texts: [...groups].map(([k, l]) => l.length > 1 && /\p{L}/u.test(k) ? [k] : l).flat() };
  }

  /* ---------- editor ---------- */
  function editor(host, { api, slides, id, save }) {
    const slide = slides.find(s => s.id === id) || {}; let ov = { ...slide.ov };
    const own = new Set(["title", "text", "note", "question"].flatMap(k => String(slide[k] || "").replace(/\[\/?[a-z](=[^\]]*)?\]/g, "").split("\n")).map(norm));
    let found;
    try { found = collect(api, slides, id); } catch (e) { console.error(e); host.innerHTML = `<p class="gb-ed-help">No se han podido leer los textos de esta diapositiva.</p>`; return; }
    const has = key => Object.prototype.hasOwnProperty.call(ov, key);
    const field = (key, i, label) => {
      const hidden = has(key) && gone(ov[key]), value = hidden ? "" : has(key) ? ov[key] : key;
      return `<div class="tx-f"><label class="pf"><span>${esc(label)}</span><textarea class="ed-text tx-in" rows="${Math.min(5, Math.ceil((value || key).length / 70) || 1)}" data-tx="${esc(key)}" placeholder="Borrado: no se ve">${esc(value)}</textarea></label>
        <div class="tx-acts"><button type="button" class="mini danger" data-tx-del${hidden ? " hidden" : ""}>Borrar</button><button type="button" class="mini" data-tx-undo${has(key) ? "" : " hidden"}>Recuperar el original</button></div></div>`;
    };
    const texts = found.texts.filter(t => !own.has(t));
    host.innerHTML = `<p class="gb-ed-help">Cambia o borra lo que quieras. Deja <b>{n}</b> donde va una cifra que se calcula sola.</p>
      ${found.refs.length ? `<p class="fmt-l">Fuentes</p><p class="gb-ed-help">Los enlaces se escriben así: [texto que se ve](https://dirección)</p>${found.refs.map((r, i) => field(r, i, "Fuente " + (i + 1))).join("")}` : ""}
      ${texts.length ? `<p class="fmt-l">Rótulos, botones y mensajes</p>${texts.map((t, i) => field(t, i, t.length > 60 ? t.slice(0, 57) + "…" : t)).join("")}` : ""}`;
    host.querySelectorAll(".tx-f").forEach(f => {
      const el = f.querySelector("[data-tx]"), del = f.querySelector("[data-tx-del]"), undo = f.querySelector("[data-tx-undo]"), key = el.dataset.tx;
      const set = value => {
        if (value === null) delete ov[key]; else ov[key] = value;
        del.hidden = value !== null && gone(value); undo.hidden = value === null; save(key, value);
      };
      el.addEventListener("input", e => { e.stopPropagation(); const v = el.value.trim(); set(v === key ? null : v); });
      del.addEventListener("click", () => { el.value = ""; set(""); });
      undo.addEventListener("click", () => { el.value = key; set(null); });
    });
  }

  return { apply, editor, serial, linked };
})();
