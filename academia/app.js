/* Academia informate.nutrición — app estática. Contenido en localStorage, editable desde la propia web. */
(() => {
  const KEY = "academia-informate-v1";
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = (s = "") => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const uid = (p = "x") => p + Math.random().toString(36).slice(2, 8);
  const clone = o => JSON.parse(JSON.stringify(o));
  const hasGsap = typeof window.gsap !== "undefined";
  const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches || !hasGsap;
  if (hasGsap && window.ScrollTrigger) gsap.registerPlugin(ScrollTrigger);

  /* ---------- estado ---------- */
  let store;
  try { store = JSON.parse(localStorage.getItem(KEY)); } catch { store = null; }
  if (!store || !store.areas || !store.areas.recursos || !store.areas.planificacion) store = clone(window.SEED);
  let editing = false;
  let route = { area: "recursos", itemId: null };
  let mm = null;

  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(store)); } catch {} };
  const area = () => store.areas[route.area];
  const allItems = a => a.sections.flatMap(s => s.items);
  const findItem = id => {
    for (const s of area().sections) { const i = s.items.findIndex(x => x.id === id); if (i > -1) return { sec: s, item: s.items[i], idx: i }; }
    return null;
  };
  const stats = a => { const it = allItems(a); const d = it.filter(x => x.done).length; return { done: d, total: it.length, pct: it.length ? d / it.length : 0 }; };

  let toastT;
  const toast = msg => { const t = $("#toast"); t.textContent = msg; t.classList.add("show"); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove("show"), 2200); };

  /* ---------- iconos ---------- */
  const I = {
    plan: '<rect x="4" y="5" width="16" height="15" rx="2.5"/><path d="M8 3v4M16 3v4M4 10h16"/>',
    compra: '<path d="M5 7h14l-1.4 11a2 2 0 0 1-2 1.7H8.4a2 2 0 0 1-2-1.7z"/><path d="M9 7a3 3 0 0 1 6 0"/>',
    guia: '<path d="M4 5.5A1.5 1.5 0 0 1 5.5 4H11v16H5.5A1.5 1.5 0 0 1 4 18.5zM13 4h5.5A1.5 1.5 0 0 1 20 5.5v13a1.5 1.5 0 0 1-1.5 1.5H13z"/>',
    receta: '<path d="M6 11h12v3a6 6 0 0 1-12 0z"/><path d="M9 7c0-1.2 1-1.2 1-2.4M13 7c0-1.2 1-1.2 1-2.4"/>',
    nota: '<path d="M6 4h9l3 3v13H6z"/><path d="M9 11h6M9 15h6"/>',
    up: '<path d="M6 14l6-6 6 6"/>', down: '<path d="M6 10l6 6 6-6"/>', trash: '<path d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13"/>', plus: '<path d="M12 5v14M5 12h14"/>',
    check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>'
  };
  const ico = (n, c = "") => `<svg viewBox="0 0 24 24" class="${c}" aria-hidden="true">${I[n] || I.nota}</svg>`;
  const TYPES = { plan: "Plan", compra: "Lista de compra", guia: "Guía", receta: "Receta", nota: "Nota" };
  const BTYPES = { h: "Subtítulo", p: "Párrafo", li: "Viñeta", check: "Casilla" };

  /* ---------- piezas ---------- */
  const words = t => esc(t).split(/\s+/).filter(Boolean).map(w => `<span class="w">${w}</span>`).join(" ");
  const cover = () => `
    <div class="cover" aria-hidden="true">
      <div class="glow"></div>
      <svg viewBox="0 0 400 330" preserveAspectRatio="xMidYMid slice">
        <g class="spin" style="transform-origin:200px 165px"><circle cx="200" cy="165" r="132" fill="none" stroke="#fff" stroke-opacity=".28" stroke-width="1.5" stroke-dasharray="3 11" stroke-linecap="round"/></g>
        <g class="turn" style="transform-origin:200px 165px">
          <circle cx="200" cy="165" r="104" fill="#fff" fill-opacity=".12"/>
          <circle cx="200" cy="165" r="78" fill="#F2F3EE"/>
          <circle cx="200" cy="165" r="58" fill="none" stroke="#1C2A2E" stroke-opacity=".12" stroke-width="1.5"/>
          <path d="M170 176c8-30 38-40 64-30-6 28-34 44-64 30z" fill="#2F6B4F"/>
          <path d="M172 176c18-8 34-16 52-28" stroke="#F2F3EE" stroke-width="2" fill="none" stroke-linecap="round"/>
          <circle cx="226" cy="190" r="14" fill="#8E1B4C"/><circle cx="226" cy="190" r="5" fill="#FFD84D"/>
        </g>
        <g class="fl"><circle cx="70" cy="84" r="9" fill="#FFD84D"/></g>
        <g class="fl"><path d="M330 70c14 2 22 12 22 26-14-2-22-12-22-26z" fill="#F2F3EE" fill-opacity=".85"/></g>
        <g class="fl"><circle cx="338" cy="256" r="12" fill="#2F6B4F" stroke="#F2F3EE" stroke-width="2"/></g>
        <g class="fl"><rect x="52" y="244" width="22" height="22" rx="6" fill="#F2F3EE" fill-opacity=".85" transform="rotate(18 63 255)"/></g>
      </svg>
    </div>`;

  /* ---------- lista ---------- */
  function renderList() {
    const a = area(), s = stats(a), pct = Math.round(s.pct * 100);
    const secs = a.sections.map((sec, si) => {
      const done = sec.items.filter(i => i.done).length;
      const head = editing
        ? `<div class="sec-head"><h2 class="sec-title" style="flex:1"><input class="ed-input" data-f="sec-title" data-sid="${sec.id}" value="${esc(sec.title)}" aria-label="Nombre de la sección"></h2>
            <button class="mini" data-act="sec-up" data-sid="${sec.id}" aria-label="Subir sección" ${si === 0 ? "disabled" : ""}>${ico("up")}</button>
            <button class="mini" data-act="sec-down" data-sid="${sec.id}" aria-label="Bajar sección" ${si === a.sections.length - 1 ? "disabled" : ""}>${ico("down")}</button>
            <button class="mini danger" data-act="sec-del" data-sid="${sec.id}" aria-label="Eliminar sección">${ico("trash")}</button></div>`
        : `<h2 class="sec-head"><button class="sec-toggle" type="button" data-act="sec-toggle" data-sid="${sec.id}" aria-expanded="${!sec.closed}" aria-controls="body-${sec.id}"><span class="sec-title">${esc(sec.title)}</span><span class="sec-count">${done}/${sec.items.length}</span>${ico("down", "chev")}</button></h2>`;
      const items = sec.items.map((it, ii) => editing
        ? `<div class="ed-item"><div class="ed-bar"><select class="ed-select" data-f="item-type" data-iid="${it.id}" aria-label="Tipo">${Object.entries(TYPES).map(([k, v]) => `<option value="${k}" ${it.type === k ? "selected" : ""}>${v}</option>`).join("")}</select>
            <input class="ed-input" style="flex:1;min-width:140px;width:auto" data-f="item-title" data-iid="${it.id}" value="${esc(it.title)}" aria-label="Título del documento"></div>
            <div class="ed-bar"><a class="mini" href="#/${route.area}/${it.id}" aria-label="Editar contenido">${ico("nota")}</a>
            <button class="mini" data-act="item-up" data-iid="${it.id}" aria-label="Subir" ${ii === 0 ? "disabled" : ""}>${ico("up")}</button>
            <button class="mini" data-act="item-down" data-iid="${it.id}" aria-label="Bajar" ${ii === sec.items.length - 1 ? "disabled" : ""}>${ico("down")}</button>
            <button class="mini danger" data-act="item-del" data-iid="${it.id}" aria-label="Eliminar">${ico("trash")}</button></div></div>`
        : `<div class="item ${it.done ? "done" : ""}">
            <button class="check" data-act="toggle-item" data-iid="${it.id}" aria-pressed="${!!it.done}" aria-label="Marcar «${esc(it.title)}» como completado"><span class="circle">${ico("check")}</span></button>
            <a class="item-link" href="#/${route.area}/${it.id}"><span class="item-ico">${ico(it.type)}</span><span class="item-title">${esc(it.title)}</span></a></div>`
      ).join("");
      const add = editing ? `<button class="ed-add" data-act="item-add" data-sid="${sec.id}">${ico("plus")} Añadir documento</button>` : "";
      const closed = sec.closed && !editing;
      return `<section class="sec${closed ? " closed" : ""}">${head}<div class="sec-body" id="body-${sec.id}" ${closed ? "hidden" : ""}>${items}${add}</div></section>`;
    }).join("");

    const title = editing ? `<input class="ed-input" data-f="area-title" value="${esc(a.title)}" aria-label="Título de la página">` : words(a.title);
    const about = editing
      ? `<textarea class="ed-text" data-f="area-intro" aria-label="Descripción">${esc(a.intro)}</textarea>`
      : `<p>${esc(a.intro)}</p>`;
    return `<div class="page">
      <div class="col-main">
        <h1 class="title">${title}</h1>
        <div class="progress" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pct}"><i style="transform:scaleX(${s.pct})"></i></div>
        <p class="progress-label"><span class="n">${s.done}</span> de ${s.total} completadas (<span class="p">${pct}</span>%)</p>
        ${secs}
        ${editing ? `<button class="ed-add" data-act="sec-add">${ico("plus")} Añadir sección</button>` : ""}
      </div>
      <aside class="aside">${cover()}<div class="about"><h3>Acerca de</h3><span class="tag">${esc(a.tag || "Contenido")}</span>${about}</div></aside>
    </div>`;
  }

  /* ---------- documento ---------- */
  function renderDoc(f) {
    const { sec, item } = f;
    const blocks = editing
      ? item.blocks.map((b, i) => `<div class="ed-row">
          <div class="ed-ctl"><select class="ed-select" data-f="blk-type" data-bi="${i}" aria-label="Tipo de bloque">${Object.entries(BTYPES).map(([k, v]) => `<option value="${k}" ${b.t === k ? "selected" : ""}>${v}</option>`).join("")}</select></div>
          <div class="ed-meta">${b.t === "p" ? `<textarea class="ed-text" data-f="blk-text" data-bi="${i}" aria-label="Texto">${esc(b.text)}</textarea>` : `<input class="ed-input" data-f="blk-text" data-bi="${i}" value="${esc(b.text)}" aria-label="Texto">`}</div>
          <div class="ed-ctl"><button class="mini" data-act="blk-up" data-bi="${i}" aria-label="Subir" ${i === 0 ? "disabled" : ""}>${ico("up")}</button>
            <button class="mini" data-act="blk-down" data-bi="${i}" aria-label="Bajar" ${i === item.blocks.length - 1 ? "disabled" : ""}>${ico("down")}</button>
            <button class="mini danger" data-act="blk-del" data-bi="${i}" aria-label="Eliminar bloque">${ico("trash")}</button></div></div>`).join("")
        + `<div class="ed-bar" style="margin-top:12px">${Object.entries(BTYPES).map(([k, v]) => `<button class="ed-add" data-act="blk-add" data-t="${k}">${ico("plus")} ${v}</button>`).join("")}</div>`
      : item.blocks.map((b, i) => {
          if (b.t === "h") return `<h2 class="blk-h">${esc(b.text)}</h2>`;
          if (b.t === "li") return `<p class="blk-li">${esc(b.text)}</p>`;
          if (b.t === "check") return `<div class="blk-check ${b.done ? "on" : ""}"><button class="check" data-act="toggle-block" data-bi="${i}" aria-pressed="${!!b.done}" aria-label="Marcar «${esc(b.text)}»"><span class="circle">${ico("check")}</span></button><span class="txt">${esc(b.text)}</span></div>`;
          return `<p class="blk-p">${esc(b.text)}</p>`;
        }).join("");
    const title = editing
      ? `<input class="ed-input" data-f="item-title" data-iid="${item.id}" value="${esc(item.title)}" aria-label="Título">`
      : words(item.title);
    const checks = item.blocks.filter(b => b.t === "check"), cd = checks.filter(b => b.done).length;
    return `<article class="doc">
      <p class="crumb">${esc(area().title)} · ${esc(sec.title)}${checks.length ? ` · <span class="cc">${cd}/${checks.length}</span> en la cesta` : ""}</p>
      <h1 class="title">${title}</h1>
      <div class="body">${blocks}</div>
      <div class="doc-actions">
        <button class="btn-line ${item.done ? "on" : ""}" data-act="doc-done">${ico("check")} ${item.done ? "Completado" : "Marcar como completado"}</button>
        ${checks.length && !editing ? `<button class="btn-line" data-act="uncheck-all">Vaciar la cesta</button>` : ""}
      </div></article>`;
  }

  /* ---------- render + movimiento ---------- */
  function render(animate = true, focusSel = null) {
    if (mm) { mm.revert(); mm = null; }
    const f = route.itemId ? findItem(route.itemId) : null;
    if (route.itemId && !f) { location.hash = "#/" + route.area; return; }
    $("#view").innerHTML = f ? renderDoc(f) : renderList();
    $$(".nav-item").forEach(n => { if (n.dataset.nav === route.area) n.setAttribute("aria-current", "page"); else n.removeAttribute("aria-current"); });
    $("#btn-back").hidden = !route.itemId;
    $("#btn-continue").hidden = editing;
    $("#edit-pill").hidden = !editing;
    document.title = (f ? f.item.title + " · " : "") + area().title + " · informate.nutrición";
    moveInk();
    if (animate) motion(!!f);
    if (focusSel) { const el = focusSel.startsWith("LAST:") ? $$(focusSel.slice(5)).pop() : $(focusSel); if (el) el.focus({ preventScroll: false }); }
  }

  function moveInk() {
    const ink = $(".nav-ink"), act = $('.nav-item[aria-current="page"]');
    if (!ink || !act || getComputedStyle(ink).display === "none") return;
    const y = act.offsetTop; ink.style.height = act.offsetHeight + "px";
    if (hasGsap && !calm()) gsap.to(ink, { y, duration: .28, ease: "power3.out", overwrite: true });
    else ink.style.transform = `translateY(${y}px)`;
  }

  function motion(isDoc) {
    if (!hasGsap) return;
    mm = gsap.matchMedia();
    mm.add("(prefers-reduced-motion: no-preference)", () => {
      const tl = gsap.timeline({ defaults: { ease: "power3.out" } });
      tl.from(".title .w", { yPercent: 70, autoAlpha: 0, duration: .65, stagger: .045 });
      if (!isDoc) {
        tl.from(".progress i", { scaleX: 0, duration: 1, ease: "power2.inOut" }, "-=.35")
          .from(".sec", { y: 14, autoAlpha: 0, duration: .5, stagger: .07 }, "-=.7")
          .from(".aside", { y: 22, autoAlpha: 0, duration: .7 }, 0.15);
        const n = $(".progress-label .n"), tot = stats(area()).done, o = { v: 0 };
        if (n) gsap.to(o, { v: tot, duration: 1, ease: "power2.out", onUpdate: () => (n.textContent = Math.round(o.v)) });
        if (window.ScrollTrigger) {
          const st = { trigger: "#view", start: "top top", end: "bottom bottom", scrub: .6 };
          gsap.to(".turn", { rotation: 180, ease: "none", scrollTrigger: st });
          gsap.to(".spin", { rotation: -90, ease: "none", scrollTrigger: st });
          $$(".fl").forEach((el, i) => gsap.to(el, { y: (i % 2 ? -1 : 1) * 22, x: (i % 2 ? 1 : -1) * 10, rotation: (i % 2 ? 1 : -1) * 18, ease: "none", scrollTrigger: st }));
        }
      } else {
        tl.from(".crumb, .doc-actions", { autoAlpha: 0, y: 8, duration: .4, stagger: .1 }, 0)
          .from(".body > *", { y: 12, autoAlpha: 0, duration: .45, stagger: { each: .04, amount: .5 } }, "-=.4");
      }
      return () => {};
    });
  }

  function setProgress() {
    const s = stats(area()), bar = $(".progress i"), pct = Math.round(s.pct * 100);
    if (!bar) return;
    $(".progress").setAttribute("aria-valuenow", pct);
    $(".progress-label .n").textContent = s.done;
    $(".progress-label .p").textContent = pct;
    if (calm()) bar.style.transform = `scaleX(${s.pct})`;
    else gsap.to(bar, { scaleX: s.pct, duration: .55, ease: "power3.out", overwrite: true });
  }

  /* ---------- acciones ---------- */
  const move = (arr, i, d) => { const j = i + d; if (j < 0 || j >= arr.length) return false; [arr[i], arr[j]] = [arr[j], arr[i]]; return true; };
  const curItem = () => (route.itemId ? findItem(route.itemId) : null);

  const acts = {
    "toggle-item"(el) {
      const f = findItem(el.dataset.iid); f.item.done = !f.item.done; save();
      el.setAttribute("aria-pressed", f.item.done); el.closest(".item").classList.toggle("done", f.item.done);
      const c = el.closest(".sec").querySelector(".sec-count"); if (c) c.textContent = `${f.sec.items.filter(i => i.done).length}/${f.sec.items.length}`;
      setProgress();
    },
    "sec-toggle"(el) {
      const sec = area().sections.find(x => x.id === el.dataset.sid); sec.closed = !sec.closed; save();
      const box = el.closest(".sec"), body = $("#body-" + sec.id);
      el.setAttribute("aria-expanded", !sec.closed); box.classList.toggle("closed", !!sec.closed); body.hidden = !!sec.closed;
      if (!sec.closed && !calm()) gsap.from(body, { autoAlpha: 0, y: -6, duration: .24, ease: "power3.out", clearProps: "all" });
    },
    "toggle-block"(el) {
      const f = curItem(), b = f.item.blocks[+el.dataset.bi]; b.done = !b.done; save();
      el.setAttribute("aria-pressed", b.done); el.closest(".blk-check").classList.toggle("on", b.done);
      const cc = $(".cc"), ch = f.item.blocks.filter(x => x.t === "check"); if (cc) cc.textContent = `${ch.filter(x => x.done).length}/${ch.length}`;
    },
    "uncheck-all"() { curItem().item.blocks.forEach(b => { if (b.t === "check") b.done = false; }); save(); render(false); toast("Cesta vaciada"); },
    "doc-done"(el) {
      const f = curItem(); f.item.done = !f.item.done; save(); render(false);
      toast(f.item.done ? "Marcado como completado" : "Marcado como pendiente");
    },
    "sec-add"() { area().sections.push({ id: uid("s"), title: "Nueva sección", items: [] }); save(); render(false, "LAST:[data-f=sec-title]"); },
    "sec-del"(el) { const s = area().sections.find(x => x.id === el.dataset.sid); if (confirm(`¿Eliminar la sección «${s.title}» y sus ${s.items.length} documentos?`)) { area().sections = area().sections.filter(x => x !== s); save(); render(false); } },
    "sec-up"(el) { const a = area().sections; move(a, a.findIndex(x => x.id === el.dataset.sid), -1); save(); render(false); },
    "sec-down"(el) { const a = area().sections; move(a, a.findIndex(x => x.id === el.dataset.sid), 1); save(); render(false); },
    "item-add"(el) {
      const s = area().sections.find(x => x.id === el.dataset.sid), id = uid("i");
      s.items.push({ id, type: route.area === "planificacion" ? "plan" : "guia", title: "Nuevo documento", done: false, blocks: [{ t: "p", text: "" }] });
      save(); render(false, `[data-iid="${id}"][data-f=item-title]`);
    },
    "item-del"(el) { const f = findItem(el.dataset.iid); if (confirm(`¿Eliminar «${f.item.title}»?`)) { f.sec.items.splice(f.idx, 1); save(); render(false); } },
    "item-up"(el) { const f = findItem(el.dataset.iid); move(f.sec.items, f.idx, -1); save(); render(false); },
    "item-down"(el) { const f = findItem(el.dataset.iid); move(f.sec.items, f.idx, 1); save(); render(false); },
    "blk-add"(el) {
      const f = curItem(), t = el.dataset.t; f.item.blocks.push(t === "check" ? { t, text: "", done: false } : { t, text: "" }); save();
      render(false, "LAST:.ed-row [data-f=blk-text]");
    },
    "blk-del"(el) { curItem().item.blocks.splice(+el.dataset.bi, 1); save(); render(false); },
    "blk-up"(el) { move(curItem().item.blocks, +el.dataset.bi, -1); save(); render(false); },
    "blk-down"(el) { move(curItem().item.blocks, +el.dataset.bi, 1); save(); render(false); }
  };

  $("#view").addEventListener("click", e => { const el = e.target.closest("[data-act]"); if (el && acts[el.dataset.act]) acts[el.dataset.act](el); });

  $("#view").addEventListener("input", e => {
    const el = e.target, f = el.dataset.f; if (!f) return;
    if (f === "area-title") area().title = el.value;
    else if (f === "area-intro") area().intro = el.value;
    else if (f === "sec-title") area().sections.find(s => s.id === el.dataset.sid).title = el.value;
    else if (f === "item-title") findItem(el.dataset.iid).item.title = el.value;
    else if (f === "blk-text") curItem().item.blocks[+el.dataset.bi].text = el.value;
    save();
  });
  $("#view").addEventListener("change", e => {
    const el = e.target, f = el.dataset.f;
    if (f === "item-type") { findItem(el.dataset.iid).item.type = el.value; save(); }
    if (f === "blk-type") { const b = curItem().item.blocks[+el.dataset.bi]; b.t = el.value; if (b.t === "check" && b.done === undefined) b.done = false; save(); render(false); }
  });

  /* ---------- chrome ---------- */
  $("#btn-back").addEventListener("click", () => { location.hash = "#/" + route.area; });

  $("#btn-continue").addEventListener("click", () => {
    const items = allItems(area());
    let next;
    if (route.itemId) { const i = items.findIndex(x => x.id === route.itemId); next = items[i + 1] || items.find(x => !x.done); }
    else next = items.find(x => !x.done);
    if (!next) { toast("¡Todo completado!"); return; }
    location.hash = `#/${route.area}/${next.id}`;
  });

  $("#btn-edit").addEventListener("click", e => {
    editing = !editing;
    e.currentTarget.setAttribute("aria-pressed", editing);
    e.currentTarget.querySelector("span").textContent = editing ? "Terminar edición" : "Editar contenido";
    $("#edit-tools").hidden = !editing;
    render(false);
    toast(editing ? "Modo edición activado" : "Cambios guardados");
  });

  const themeBtn = $("#btn-theme");
  const isDark = () => (document.documentElement.dataset.theme || (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light")) === "dark";
  const syncTheme = () => {
    const d = isDark();
    themeBtn.querySelector("span").textContent = d ? "Modo claro" : "Modo oscuro";
    themeBtn.setAttribute("aria-label", d ? "Cambiar a modo claro" : "Cambiar a modo oscuro");
    $('meta[name="theme-color"]').setAttribute("content", d ? "#14191B" : "#F2F3EE");
  };
  themeBtn.addEventListener("click", () => {
    const next = isDark() ? "light" : "dark";
    document.documentElement.dataset.theme = next;
    try { localStorage.setItem("academia-tema", next); } catch {}
    syncTheme();
  });
  syncTheme();

  $("#btn-export").addEventListener("click", () => {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([JSON.stringify(store, null, 2)], { type: "application/json" }));
    a.download = "academia-informate-copia.json"; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 500);
  });
  $("#file-import").addEventListener("change", async e => {
    const file = e.target.files[0]; if (!file) return;
    try {
      const j = JSON.parse(await file.text());
      if (!j.areas || !j.areas.recursos || !j.areas.planificacion) throw 0;
      if (!confirm("Esto reemplaza todo el contenido actual por el de la copia. ¿Continuar?")) return;
      store = j; save(); render(false); toast("Copia importada");
    } catch { toast("Ese archivo no es una copia válida"); }
    e.target.value = "";
  });
  $("#btn-reset").addEventListener("click", () => { if (confirm("¿Volver al contenido de ejemplo? Se pierden tus cambios.")) { store = clone(window.SEED); save(); render(false); toast("Ejemplo restaurado"); } });

  /* ---------- rutas ---------- */
  function parse() {
    const [, a, id] = (location.hash || "").match(/^#\/(recursos|planificacion)(?:\/([\w-]+))?/) || [];
    route = { area: a || "recursos", itemId: id || null };
    if (!a) history.replaceState(null, "", "#/recursos");
    render(true);
    window.scrollTo(0, 0);
    $("#view").focus({ preventScroll: true });
  }
  window.addEventListener("hashchange", parse);
  window.addEventListener("resize", moveInk);
  parse();
})();
