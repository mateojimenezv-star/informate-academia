/* Cuadro de texto a medida en las diapositivas (etiquetado, Nutri-Score, decisiones, ultraprocesados, proteína, azúcar y refresco), como el de gbd.js.
   En cada diapositiva se guardan bx, by (desplazamiento) y bw (ancho), en % del ancho; bal (alineación) y bbg (fondo).
   En pantallas estrechas solo se aplican la alineación y el fondo: el cuadro ocupa todo el ancho (cuadro.css). */
window.academiaCuadro = (() => {
  let W = 1000;   /* ancho real de la miniatura en px (depende de la escala de la interfaz) */
  const AL = ["left", "center", "right", "justify"], BG = ["papel", "suave"];
  const num = (v, a, b) => { const n = parseFloat(v); return isFinite(n) ? Math.max(a, Math.min(b, n)) : null; };
  const r1 = v => Math.round(v * 10) / 10;

  /* lo que se añade a la etiqueta de la diapositiva: variables CSS y atributos (lo usa fmt en etiquetado.js) */
  function parts(s) {
    const st = [], at = [], x = num(s.bx, -100, 100), y = num(s.by, -100, 100), w = num(s.bw, 20, 100);
    if (x || y) { st.push(`--cq-x:${x || 0}`, `--cq-y:${y || 0}`); at.push("data-cq-move"); }
    if (w) { st.push(`--cq-w:${w}`); at.push("data-cq-w"); }
    if (AL.includes(s.bal)) at.push(`data-cq-al="${s.bal}"`);
    if (BG.includes(s.bbg)) at.push(`data-cq-bg="${s.bbg}"`);
    return { st, at: at.join(" ") };
  }

  /* editor: la diapositiva en pequeño. get() devuelve la diapositiva guardada, all() todas, api es el recurso (html),
     save(cambios) guarda (null = quitar ese ajuste). Devuelve { refresh }. */
  function editor(host, { api, all, id, save }) {
    host.innerHTML = `<p class="fmt-l">Cuadro de texto</p><p class="gb-ed-help">Arrastra el cuadro para moverlo. Tira del punto de la esquina para cambiar su ancho. También puedes moverlo con las flechas del teclado.</p>
      <div class="gb-ed-tools"><div role="group" aria-label="Alineación">${[["left", "Izquierda"], ["center", "Centro"], ["right", "Derecha"], ["justify", "Justificado"]].map(([k, t]) => `<button type="button" class="mini" data-al="${k}">${t}</button>`).join("")}</div>
        <div role="group" aria-label="Fondo del cuadro">${[["", "Sin fondo"], ["papel", "Fondo blanco"], ["suave", "Fondo rosa"]].map(([k, t]) => `<button type="button" class="mini" data-bg="${k}">${t}</button>`).join("")}</div>
        <label class="fmt-f">Ancho <input type="range" min="20" max="100" step="1" data-w aria-label="Ancho del cuadro de texto"><output></output></label>
        <button type="button" class="mini" data-reset>Volver a su sitio</button></div>
      <div class="gb-ed-view"><div class="gb-ed-scale"></div></div><p class="gb-ed-help">En el móvil el cuadro ocupa todo el ancho: allí solo cambian la alineación y el fondo.</p>`;
    const view = host.querySelector(".gb-ed-view"), sc = host.querySelector(".gb-ed-scale"), rng = host.querySelector("[data-w]"), out = host.querySelector("output");
    const get = () => all().find(s => s.id === id);
    let slide = null, copy = null, k = 1;
    const rel = el => { const a = el.getBoundingClientRect(), b = slide.getBoundingClientRect(); return { l: (a.left - b.left) / k / W * 100, r: (a.right - b.left) / k / W * 100, t: (a.top - b.top) / k / W * 100, b: (a.bottom - b.top) / k / W * 100, w: a.width / k / W * 100, H: b.height / k / W * 100 }; };
    function fit() { W = sc.offsetWidth || 1000; k = view.clientWidth / W || 1; sc.style.transform = `scale(${k})`; view.style.height = Math.ceil(sc.offsetHeight * k) + "px"; }
    function draw() {
      const s = get(); if (!s) return;
      sc.innerHTML = api.html(all()); window.academiaFijos?.apply(sc.firstElementChild, all());
      sc.querySelectorAll(".lbl-slide").forEach(n => { n.hidden = n.dataset.slide !== id; });
      slide = sc.querySelector(`.lbl-slide[data-slide="${id}"]`); copy = slide && slide.querySelector(".lbl-copy");
      host.querySelector(".gb-ed-tools").hidden = !copy;
      sc.querySelectorAll("a, button, input").forEach(n => { n.tabIndex = -1; });
      if (copy) {
        copy.tabIndex = 0; copy.setAttribute("aria-label", "Cuadro de texto: muévelo con las flechas");
        copy.insertAdjacentHTML("beforeend", '<span class="gb-ed-grip" aria-hidden="true"></span>');
        host.querySelectorAll("[data-al]").forEach(b => { const on = (s.bal || "justify") === b.dataset.al; b.classList.toggle("on", on); b.setAttribute("aria-pressed", on); });
        host.querySelectorAll("[data-bg]").forEach(b => { const on = (s.bbg || "") === b.dataset.bg; b.classList.toggle("on", on); b.setAttribute("aria-pressed", on); });
      }
      fit();
      if (copy) { rng.value = Math.round(num(s.bw, 20, 100) || rel(copy).w); out.textContent = rng.value + "%"; }
    }
    /* aplica a la vista sin volver a pintarla, y no deja que el cuadro se salga de la diapositiva */
    function put(b) {
      if (b.bw) { slide.style.setProperty("--cq-w", b.bw); slide.setAttribute("data-cq-w", ""); }
      slide.setAttribute("data-cq-move", "");
      const set = () => { slide.style.setProperty("--cq-x", b.bx); slide.style.setProperty("--cq-y", b.by); };
      set(); let q = rel(copy);
      if (q.r > 99) { b.bx -= q.r - 99; set(); q = rel(copy); }
      if (q.l < 1) b.bx += 1 - q.l;
      if (q.t < 1) b.by += 1 - q.t; else if (q.b > q.H - 1) b.by -= Math.max(0, Math.min(q.b - q.H + 1, q.t - 1));
      b.bx = r1(b.bx); b.by = r1(b.by); set(); return b;
    }
    const cur = () => { const s = get(); return { bx: num(s.bx, -100, 100) || 0, by: num(s.by, -100, 100) || 0, bw: num(s.bw, 20, 100) }; };
    const keep = b => save({ bx: b.bx || null, by: b.by || null, bw: b.bw || null });
    sc.addEventListener("pointerdown", e => {
      if (!copy || !copy.contains(e.target) || e.button) return; e.preventDefault(); copy.focus({ preventScroll: true });
      const grip = e.target.classList.contains("gb-ed-grip"), b0 = cur(), w0 = rel(copy).w, x0 = e.clientX, y0 = e.clientY; let b = b0, moved = false;
      copy.setPointerCapture(e.pointerId); copy.classList.add("drag");
      const mv = ev => { const dx = (ev.clientX - x0) / k / W * 100, dy = (ev.clientY - y0) / k / W * 100; if (!moved && Math.hypot(dx, dy) < .4) return; moved = true; b = grip ? put({ ...b0, bw: r1(Math.max(20, Math.min(98, w0 + dx))) }) : put({ ...b0, bx: b0.bx + dx, by: b0.by + dy }); if (b.bw) { rng.value = b.bw; out.textContent = Math.round(b.bw) + "%"; } };
      const end = () => { copy.removeEventListener("pointermove", mv); copy.removeEventListener("pointerup", end); copy.removeEventListener("pointercancel", end); copy.classList.remove("drag"); if (moved) { keep(b); fit(); } };
      copy.addEventListener("pointermove", mv); copy.addEventListener("pointerup", end); copy.addEventListener("pointercancel", end);
    });
    sc.addEventListener("click", e => { e.preventDefault(); e.stopPropagation(); });
    sc.addEventListener("keydown", e => { const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (!d || e.target !== copy) return; e.preventDefault(); const b = cur(); keep(put({ ...b, bx: b.bx + d[0], by: b.by + d[1] })); });
    rng.addEventListener("input", e => { e.stopPropagation(); if (!copy) return; out.textContent = rng.value + "%"; keep(put({ ...cur(), bw: +rng.value })); fit(); });
    rng.addEventListener("change", e => e.stopPropagation());
    host.addEventListener("click", e => { const b = e.target.closest("button"); if (!b || !host.contains(b) || sc.contains(b)) return; e.stopPropagation(); if (b.dataset.al) save({ bal: b.dataset.al === "justify" ? null : b.dataset.al }); else if ("bg" in b.dataset) save({ bbg: b.dataset.bg || null }); else if ("reset" in b.dataset) save({ bx: null, by: null, bw: null, bal: null, bbg: null }); else return; draw(); });
    draw(); if ("ResizeObserver" in window) new ResizeObserver(fit).observe(view); sc.addEventListener("load", fit, true);
    return { refresh: draw };
  }

  return { parts, editor };
})();
