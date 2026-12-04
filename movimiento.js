/* Sistema de movimiento de Infórmate Academia: las mismas curvas y duraciones en la web y en los recursos.
   CSS: variables --ease-* y --dur-* al principio de styles.css. JS: window.academiaMotion (curvas para GSAP y la Web Animations API).
   Si el sistema pide «reducir movimiento», calm() es true: nada se anima y todo se ve en su estado final. */
(() => {
  /* curva de Bézier cúbica (como cubic-bezier() de CSS) convertida en función 0–1 para GSAP */
  const bez = (x1, y1, x2, y2) => {
    const cx = 3 * x1, bx = 3 * (x2 - x1) - cx, ax = 1 - cx - bx;
    const cy = 3 * y1, by = 3 * (y2 - y1) - cy, ay = 1 - cy - by;
    const sx = t => ((ax * t + bx) * t + cx) * t, sy = t => ((ay * t + by) * t + cy) * t, dx = t => (3 * ax * t + 2 * bx) * t + cx;
    const solve = x => {
      let t = x;
      for (let i = 0; i < 8; i++) { const e = sx(t) - x; if (Math.abs(e) < 1e-6) return t; const d = dx(t); if (Math.abs(d) < 1e-6) break; t -= e / d; }
      let lo = 0, hi = 1; t = x;
      for (let i = 0; i < 40 && lo < hi; i++) { const v = sx(t); if (Math.abs(v - x) < 1e-6) break; if (x > v) lo = t; else hi = t; t = (lo + hi) / 2; }
      return t;
    };
    return p => (p <= 0 ? 0 : p >= 1 ? 1 : sy(solve(p)));
  };

  /* out: entrar y responder · inOut: moverse dentro de la pantalla · settle: asentarse con un rebote mínimo (sin muelles exagerados) */
  const CURVES = { out: [0.23, 1, 0.32, 1], inOut: [0.77, 0, 0.175, 1], settle: [0.34, 1.26, 0.64, 1] };
  const ease = {}, css = {};
  Object.entries(CURVES).forEach(([k, v]) => { ease[k] = bez(...v); css[k] = `cubic-bezier(${v.join(", ")})`; });
  /* duraciones en ms: pulsar, cambio de estado, paneles, entradas */
  const dur = { press: 160, ui: 240, panel: 320, enter: 560 };
  const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

  if (window.gsap) {
    gsap.defaults({ ease: ease.out });
    gsap.config({ nullTargetWarn: false });   /* una vista sin secciones no es un error */
  }

  /* contador: anima el número que ya está escrito en el elemento, desde «from» hasta su valor, y termina con el texto exacto */
  function count(el, { from = 0, dur: d = 900, delay = 0 } = {}) {
    if (!el) return;
    /* una animación anterior del mismo número nunca debe pisar el valor nuevo */
    if (el._count) { cancelAnimationFrame(el._count); el._count = 0; }
    clearTimeout(el._countT);
    const final = el.textContent, to = parseInt(final, 10);
    if (calm() || !isFinite(to) || to === from) return;
    const t0 = performance.now() + delay;
    el.textContent = String(from);
    const step = now => {
      const p = Math.min(1, Math.max(0, (now - t0) / d));
      el.textContent = p >= 1 ? final : String(Math.round(from + (to - from) * ease.out(p)));
      el._count = p >= 1 ? 0 : requestAnimationFrame(step);
    };
    el._count = requestAnimationFrame(step);
    /* si el navegador no pinta (pestaña en segundo plano), el valor final llega igualmente */
    el._countT = setTimeout(() => { if (el._count) { cancelAnimationFrame(el._count); el._count = 0; } el.textContent = final; }, delay + d + 120);
  }

  /* revelado al hacer scroll: los elementos que quedan por debajo del borde inferior entran al aparecer (clase .rv → .rv.in, en styles.css) */
  let io = null;
  function reveal(els) {
    if (calm() || !("IntersectionObserver" in window)) return [];
    if (!io) io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }), { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
    const fold = innerHeight * 0.92, out = [];
    els.forEach(el => { if (el.getBoundingClientRect().top + scrollY > fold) { el.classList.add("rv"); io.observe(el); out.push(el); } });
    return out;
  }
  const resetReveal = () => { if (io) io.disconnect(); };

  window.academiaMotion = { ease, css, dur, calm, count, reveal, resetReveal, bez };
})();
