/* Apartado Nutri-Score: 5 diapositivas interactivas.
   Se usa dentro de la Academia (bloque «nutri», textos editables) y en nutriscore.html (textos por defecto).
   Reutiliza la navegación y el monigote de etiquetado.js (window.academiaLabel) y sus estilos (etiquetado.css).
   window.academiaNutri.html(slides) devuelve el marcado; mount(root) le da vida y devuelve { dispose }.
   Los textos de cada diapositiva vienen de data.js (nutriSlides); aquí solo están los rótulos de las visualizaciones. */
(() => {
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const R = t => window.academiaRich ? window.academiaRich.html(t) : esc(t); /* texto con formato (data.js) */
  const para = t => window.academiaRich ? window.academiaRich.paras(t, "lbl-text") : esc(t).split(/\n+/).filter(Boolean).map(x => `<p class="lbl-text">${x}</p>`).join("");
  const IMG = "assets/nutriscore/";
  const LET = ["A", "B", "C", "D", "E"];
  const COL = ["#038141", "#85BB2F", "#FECB02", "#EE8100", "#E63E11"];

  /* ---------- logotipo Nutri-Score dibujado: nítido a cualquier tamaño; el anillo blanco marca la nota ---------- */
  const logo = (act = -1, cls = "") => `<div class="nsl ${cls}" style="--i:${Math.max(act, 0)};--c:${COL[Math.max(act, 0)]}" role="img" aria-label="Nutri-Score${act >= 0 ? " " + LET[act] : ""}">
      <span class="nsl-t" aria-hidden="true">NUTRI-SCORE</span>
      <span class="nsl-row" aria-hidden="true">${LET.map(l => `<span class="nsl-l nsl-${l.toLowerCase()}">${l}</span>`).join("")}<span class="nsl-ring"${act < 0 ? " hidden" : ""}>${act >= 0 ? LET[act] : ""}</span></span></div>`;
  const setLogo = (el, i) => {
    if (!el) return;
    el.style.setProperty("--i", i); el.style.setProperty("--c", COL[i]);
    const r = el.querySelector(".nsl-ring"); r.hidden = false; r.textContent = LET[i];
    el.setAttribute("aria-label", "Nutri-Score " + LET[i]);
  };

  /* ---------- iconos de nutrientes (trazo) ---------- */
  const NI = {
    kcal: '<path d="M12 3c1 3.2 5.5 5.4 5.5 10.5a5.5 5.5 0 0 1-11 0c0-2.4 1.1-4 2.2-5 0 2.2 1 3.3 2.2 3.3 0-3.3-1-5.6 1.1-8.8z"/>',
    grasa: '<path d="M12 3.5S6 10 6 14.2a6 6 0 0 0 12 0C18 10 12 3.5 12 3.5z"/><path d="M9.3 14.6a2.8 2.8 0 0 0 2.4 2.6"/>',
    azucar: '<path d="M5 8.2 12 4.4l7 3.8v7.6l-7 3.8-7-3.8z"/><path d="M5 8.2l7 3.8 7-3.8M12 12v7.6"/>',
    sal: '<path d="M8 10h8l1 10H7z"/><path d="M8.6 10V7.5a3.4 3.4 0 0 1 6.8 0V10"/><path d="M11 6.8h.01M13 6.8h.01M12 5h.01"/>',
    fibra: '<path d="M12 21V9"/><path d="M12 9c-2.8-.8-4-2.8-4-5.2 2.8.2 4 2.2 4 5.2zM12 9c2.8-.8 4-2.8 4-5.2-2.8.2-4 2.2-4 5.2zM12 14.5c-2.8-.8-4-2.8-4-5.2 2.8.2 4 2.2 4 5.2zM12 14.5c2.8-.8 4-2.8 4-5.2-2.8.2-4 2.2-4 5.2z"/>',
    prot: '<path d="M12 3.5c-3.4 0-6 5.8-6 10a6 6 0 0 0 12 0c0-4.2-2.6-10-6-10z"/>',
    fyv: '<path d="M12 7.5c-2.2-2-7-1.4-7 4.3S9 21 12 20c3 1 7-3.5 7-8.2s-4.8-6.3-7-4.3z"/><path d="M12 7.5c0-2 1-3.5 3-4.3"/>',
    leg: '<path d="M8.5 5c3-1.2 6.5.6 6.5 3.8 0 1.8-1.2 2.7-.3 4.6.9 1.9.9 4.8-2.2 6.1S5.5 18.6 5.5 15c0-2.6 2.3-3.4 1.3-5.6C5.9 7.4 6.4 5.8 8.5 5z"/>'
  };
  const ni = k => `<svg class="ns-ni" viewBox="0 0 24 24" aria-hidden="true">${NI[k]}</svg>`;

  /* factores del laboratorio (diapositiva 2): s = signo, w = peso en el ejemplo */
  const F = [
    { k: "fibra", n: "Fibra", t: "Fibra", s: 1, w: 1 },
    { k: "prot", n: "Proteína", t: "Proteína", s: 1, w: 1 },
    { k: "fyv", n: "Frutas y verduras", t: "Fruta y verdura", s: 1, w: 1.5 },
    { k: "leg", n: "Legumbres y frutos secos", t: "Legumbres", s: 1, w: 1 },
    { k: "kcal", n: "Calorías", t: "Calorías", s: -1, w: 1 },
    { k: "grasa", n: "Grasas saturadas", t: "Grasas sat.", s: -1, w: 1 },
    { k: "azucar", n: "Azúcares", t: "Azúcares", s: -1, w: 1.5 },
    { k: "sal", n: "Sal", t: "Sal", s: -1, w: 1 }
  ];
  const PRESETS = [["Refresco", ["azucar", "kcal"]], ["Galletas", ["kcal", "azucar", "fibra"]], ["Lentejas", ["fibra", "prot", "leg"]]];

  /* ---------- ilustraciones ---------- */
  const shadow = (rx = 20) => `<ellipse cx="32" cy="58.5" rx="${rx}" ry="3" fill="#000" opacity=".13"/>`;
  const ART = {
    galletas: `${shadow(23)}<rect x="6" y="18" width="52" height="36" rx="6" fill="#2F6FD1"/><path d="M8.5 21v30M55.5 21v30" stroke="#1D4F9E" stroke-width="5" stroke-dasharray="2.2 2"/><rect x="11" y="18" width="42" height="7" rx="3.5" fill="#fff" opacity=".18"/><rect x="15" y="26" width="34" height="22" rx="11" fill="#E9F1FC"/><circle cx="26" cy="37" r="7.5" fill="#D9A25B"/><circle cx="38" cy="37" r="7.5" fill="#C78C43"/><circle cx="23.5" cy="35" r="1.4" fill="#5A3322"/><circle cx="28" cy="39.5" r="1.4" fill="#5A3322"/><circle cx="27" cy="33.5" r="1.1" fill="#5A3322"/><circle cx="36" cy="34.5" r="1.4" fill="#4A2A1C"/><circle cx="40.5" cy="39" r="1.4" fill="#4A2A1C"/><circle cx="39.5" cy="33.5" r="1.1" fill="#4A2A1C"/>`,
    refresco: `${shadow(14)}<path d="M20 12h24l2.5 4.5v35L44 56H20l-2.5-4.5v-35z" fill="#D7372B"/><path d="M20 12h24l2.5 4.5h-29z" fill="#CDD2D8"/><path d="M17.5 51.5h29L44 56H20z" fill="#B9BFC6"/><rect x="21" y="16.5" width="4" height="35" fill="#fff" opacity=".25"/><rect x="39" y="16.5" width="6" height="35" fill="#000" opacity=".12"/><path d="M17.5 31c9.5-6.5 19.5 6.5 29 0v8.5c-9.5 6.5-19.5-6.5-29 0z" fill="#fff"/><path d="M29 9.5h6" stroke="#9AA1A8" stroke-width="2.6" stroke-linecap="round"/>`,
    yogur: `${shadow(16)}<path d="M14.5 21h35l-4.2 32.5a3.2 3.2 0 0 1-3.2 2.8H21.9a3.2 3.2 0 0 1-3.2-2.8z" fill="#fff" stroke="#DDE3EA" stroke-width="1.5"/><path d="M15.9 31.5h32.2l-1.4 11H17.3z" fill="#3B82D6"/><circle cx="32" cy="37" r="3.6" fill="#fff"/><ellipse cx="32" cy="21" rx="18.5" ry="4.6" fill="#D6E2EF"/><ellipse cx="32" cy="20.2" rx="15" ry="2.6" fill="#E9F0F7"/><path d="M48.5 18.5c4-2.2 7.2-.2 6 3" stroke="#D6E2EF" stroke-width="3.2" fill="none" stroke-linecap="round"/><rect x="40" y="24" width="4" height="28" fill="#000" opacity=".04"/>`,
    pizza: `${shadow(23)}<rect x="7" y="14" width="50" height="40" rx="5" fill="#1F3A5F"/><rect x="7" y="14" width="50" height="7" rx="3.5" fill="#fff" opacity=".14"/><circle cx="32" cy="36" r="14.5" fill="#E6B14A"/><circle cx="32" cy="36" r="11.5" fill="#D9472F"/><circle cx="27" cy="32" r="2.8" fill="#9E2A1B"/><circle cx="37" cy="34" r="2.8" fill="#9E2A1B"/><circle cx="30" cy="41" r="2.8" fill="#9E2A1B"/><circle cx="33" cy="30" r="1.6" fill="#F6D77A"/><circle cx="36.5" cy="40" r="1.8" fill="#F6D77A"/><circle cx="25.5" cy="37.5" r="1.5" fill="#F6D77A"/><path d="M50 18.5v6M47 21.5h6M48 19.5l4 4M52 19.5l-4 4" stroke="#A8DBFF" stroke-width="1.4" stroke-linecap="round"/>`,
    manzana: `${shadow(17)}<path d="M32 22.5c-5-4-19-4-19 12 0 12 8 21.5 14 21.5 3 0 3.5-1.5 5-1.5s2 1.5 5 1.5c6 0 14-9.5 14-21.5 0-16-14-16-19-12z" fill="#D9342B"/><path d="M45 27c3 4 4 10 2 16" stroke="#000" stroke-opacity=".13" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M21.5 29c-2.6 3-3.4 7.5-2.6 11" stroke="#fff" stroke-opacity=".5" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M32 22.5c0-5 1.5-9 5-12" stroke="#6B3F22" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M35.5 15.5c3-6 10-7 13-5-1 6-8 9-13 5z" fill="#4CA34A"/>`,
    zanahoria: `${shadow(16)}<path d="M47 17.5c5 5 2 11-1 14L20 55.5c-3 3-7 0-5-3l12-26c3-6 12-15 20-9z" fill="#F28C28"/><path d="M27.5 32.5l5 2M23.5 41.5l5 2M33.5 24.5l4 2M19.5 49.5l4 1.5" stroke="#C96A12" stroke-width="2.2" stroke-linecap="round"/><path d="M30 28.5c4-6 9-10 15-11" stroke="#fff" stroke-opacity=".38" stroke-width="2.6" fill="none" stroke-linecap="round"/><path d="M46 18.5c-2-6 0-10 3-12 2 4 1 9-3 12z" fill="#3E9A48"/><path d="M47 19.5c4-4 9-4 12-2-3 4-8 5-12 2z" fill="#4CB257"/><path d="M45 17.5c-4-3-5-8-4-11 4 1 6 6 4 11z" fill="#2F7F3A"/>`,
    brocoli: `${shadow(16)}<path d="M28 38h8l2.2 16a2 2 0 0 1-2 2.3h-8.4a2 2 0 0 1-2-2.3z" fill="#9BCB6C"/><path d="M32 41l-6-4.5M32 43l6-5" stroke="#9BCB6C" stroke-width="4" stroke-linecap="round"/><circle cx="19.5" cy="30" r="9" fill="#2E8B3E"/><circle cx="44.5" cy="30" r="9" fill="#2E8B3E"/><circle cx="25.5" cy="21" r="9.5" fill="#3FA14D"/><circle cx="38.5" cy="21" r="9.5" fill="#3FA14D"/><circle cx="32" cy="30" r="10.5" fill="#47AE56"/><circle cx="23" cy="18" r="2.6" fill="#fff" opacity=".25"/><circle cx="36" cy="17.5" r="2.3" fill="#fff" opacity=".25"/><circle cx="29" cy="27" r="2.3" fill="#fff" opacity=".2"/>`,
    platano: `${shadow(19)}<path d="M12 22c2 18 16 30 36 26 4-1 6-3 5-5-14 3-28-5-33-21-1-3-8-4-8 0z" fill="#F7D23E"/><path d="M16.5 25c4 12 14 20 28 21" stroke="#E0B21E" stroke-width="2.6" fill="none" stroke-linecap="round"/><path d="M14 23c1.5 6 4 11 8 15" stroke="#fff" stroke-opacity=".5" stroke-width="2.4" fill="none" stroke-linecap="round"/><path d="M12 22.5c-1.2-3 .6-6.2 4-6.5l2.2 4.3z" fill="#6B4A1E"/><path d="M51.5 43.5l3-1.2 1 2-3 1.2z" fill="#4A3418"/>`
  };
  ART.filete = `${shadow(22)}<path d="M13.5 27c4-10.5 20.5-14.5 32.5-9.3 9.2 4 12.3 14.3 7.2 22.6-5.2 9.2-18.5 13.4-29.6 10.2C12.8 47.4 9.6 36 13.5 27z" fill="#C8434B"/><path d="M13.5 27c4-10.5 20.5-14.5 32.5-9.3 9.2 4 12.3 14.3 7.2 22.6" stroke="#F4DCCD" stroke-width="4.2" fill="none" stroke-linecap="round"/><path d="M21 31c5 2.2 9-1 13.5 1M25 40c4 1.2 7.5-2 11.5 0M38.5 27.5c3 0 5.2 2 8.4 1M30 46c3 .5 6-1 8-.2" stroke="#EFB0AA" stroke-width="1.9" fill="none" stroke-linecap="round"/><path d="M42 39c3-2 5.5-5 6-8.5" stroke="#000" stroke-opacity=".14" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M19 36c.8-4.2 3.6-7.4 7.8-8.6" stroke="#fff" stroke-opacity=".32" stroke-width="2.6" fill="none" stroke-linecap="round"/>`;
  ART.lentejas = `${shadow(22)}<path d="M13.5 30.5c2.5-8 10.5-12.5 18.5-12.5s16 4.5 18.5 12.5z" fill="#B8682C"/>${[[20, 27], [26, 23], [32, 21.5], [38, 23], [44, 27], [23, 29.5], [29, 26.5], [35, 26.5], [41, 29.5], [32, 29.8], [17, 30], [47, 30]].map(([x, y], i) => `<ellipse cx="${x}" cy="${y}" rx="2.6" ry="1.7" fill="${i % 3 ? "#D08236" : "#9A5220"}"/>`).join("")}<path d="M9 31h46c0 12.5-10.3 22.5-23 22.5S9 43.5 9 31z" fill="#F4EEE2" stroke="#DDD0B9" stroke-width="1.5"/><path d="M13 39.5h38" stroke="#2E8B3E" stroke-width="2.2" stroke-linecap="round" opacity=".55"/><path d="M14 33.5c1 5 3.5 9 7.5 11.5" stroke="#fff" stroke-width="2.4" fill="none" stroke-linecap="round" opacity=".8"/>`;
  ART.soja = ART.yogur.replace('fill="#3B82D6"', 'fill="#3FA14D"').replace('fill="#D6E2EF"', 'fill="#D8EBD5"').replace('stroke="#D6E2EF"', 'stroke="#D8EBD5"').replace('fill="#E9F0F7"', 'fill="#EBF5E9"')
    .replace('<circle cx="32" cy="37" r="3.6" fill="#fff"/>', '<path d="M24.5 38.5c2.5-4.5 12.5-4.5 15 0-2.5 3-12.5 3-15 0z" fill="#fff"/><circle cx="28.5" cy="37.2" r="1.6" fill="#3FA14D"/><circle cx="32" cy="37" r="1.6" fill="#3FA14D"/><circle cx="35.5" cy="37.2" r="1.6" fill="#3FA14D"/>');
  /* resumen de la diapositiva 7: las dos parejas de la diapositiva 6 */
  const CRIT = [[["yogur", "Yogur entero"], ["soja", "Yogur de soja"]], [["filete", "Carne roja"], ["lentejas", "Lentejas"]]];
  const chk = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 12.5l4 4L18 8"/></svg>`;
  /* diapositiva final: dos parejas sin Nutri-Score; best = la opción más saludable */
  const DUELS = [
    { best: 1, opts: [["yogur", "Yogur natural entero"], ["soja", "Yogur de soja natural"]],
      why: "Mejor el de soja: aporta proteína vegetal y menos grasas saturadas. Elígelo natural, sin azúcar añadido y enriquecido en calcio." },
    { best: 0, opts: [["lentejas", "Lentejas"], ["filete", "Filete de ternera"]],
      why: "Mejor las lentejas: proteína vegetal con fibra y casi sin grasas saturadas. La carne roja conviene limitarla." }
  ];
  const art = k => `<svg viewBox="0 0 64 64" aria-hidden="true">${ART[k]}</svg>`;
  /* estantería de la diapositiva 4: [ilustración, nombre, nota (solo envasados)] */
  const SHELF = [["galletas", "Galletas", 3], ["manzana", "Manzana"], ["refresco", "Refresco", 4], ["filete", "Filete de ternera"],
    ["yogur", "Yogur natural", 0], ["brocoli", "Brócoli"], ["pizza", "Pizza congelada", 2], ["platano", "Plátano"]];

  /* iconos de las tres enfermedades (diapositiva 1) */
  const DIS = [
    ["Obesidad", "#EE8100", `<rect x="7" y="9" width="34" height="32" rx="9" fill="#fff"/><rect x="14" y="14" width="20" height="11" rx="3.5" fill="#FFE9D2"/><path d="M18 23a6 6 0 0 1 12 0" stroke="#EE8100" stroke-width="2.2" fill="none" stroke-linecap="round"/><path class="ns-dial" d="M24 23l2.8-3.8" stroke="#B95800" stroke-width="2.2" stroke-linecap="round"/><circle cx="17" cy="35" r="2.2" fill="#F4CFA8"/><circle cx="31" cy="35" r="2.2" fill="#F4CFA8"/>`],
    ["Diabetes", "#2F7FD8", `<path class="ns-drip" d="M24 6S11 21 11 30.5a13 13 0 0 0 26 0C37 21 24 6 24 6z" fill="#fff"/><path d="M17.5 31a6.6 6.6 0 0 0 5.6 6.4" stroke="#2F7FD8" stroke-width="2.6" fill="none" stroke-linecap="round" opacity=".55"/>`],
    ["Enfermedades cardiovasculares", "#E63E11", `<path d="M24 41C8.5 29.5 5.5 19.5 11 12.5a9.6 9.6 0 0 1 13 2 9.6 9.6 0 0 1 13-2c5.5 7 2.5 17-13 28.5z" fill="#fff"/><path class="ns-ecg" pathLength="1" d="M10 25h7.5l3-6 4.5 12 3-6h10" stroke="#E63E11" stroke-width="2.6" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`]
  ];

  /* la caja de cereales con su Nutri-Score difuminado (se aclara al responder); la lupa lleva una copia ampliada */
  const boxPic = main => `<img src="${IMG}chocapic.png" ${main ? 'alt="Caja de cereales Chocapic; su Nutri-Score está difuminado hasta que respondas"' : 'alt=""'} width="447" height="447" draggable="false">
    <i class="ns-fog" aria-hidden="true"><i class="ns-fog-in" style="background-image:url('${IMG}chocapic.png')"></i><b>?</b></i>`;

  function html(slides) {
    const s = Object.fromEntries(slides.map(x => [x.id, x]));
    const n = id => slides.findIndex(x => x.id === id) + 1;
    const S = (id, inner, cls = "") => `<div class="lbl-slide ns-slide ns-slide-${id} ${cls}" data-slide="${id}" role="group" aria-roledescription="diapositiva" aria-label="${n(id)} de ${slides.length}"${window.academiaLabel.fmt(s[id])}>${inner}</div>`;
    const eyebrow = id => `<p class="ns-eyebrow"><span>${String(n(id)).padStart(2, "0")}</span>${esc(String(s[id].name || "").split(" · ").pop())}</p>`;
    const copy = (id, extra = "") => `<div class="lbl-copy">${eyebrow(id)}<h2 class="lbl-h">${R(s[id].title)}</h2>${para(s[id].text)}${extra}</div>`;
    const chip = f => `<button type="button" class="ns-fchip ns-fchip-${f.s > 0 ? "pos" : "neg"}" data-ns-f="${f.k}" aria-pressed="false">${ni(f.k)}<span>${esc(f.n)}</span><b class="ns-sign" aria-hidden="true">${f.s > 0 ? "+" : "−"}</b></button>`;
    const pan = (kind, label) => `<div class="ns-pan ns-pan-${kind}" data-pan="${kind}"><svg class="ns-strings" viewBox="0 0 100 60" preserveAspectRatio="none"><path d="M50 0L5 60M50 0l45 60" vector-effect="non-scaling-stroke"/></svg><div class="ns-pan-in" data-pan-in="${kind}"></div><div class="ns-bowl"><span>${label}</span></div></div>`;

    return `<section class="lbl ns" aria-roledescription="presentación" aria-label="Nutri-Score: ¿debería fijarme en él?" tabindex="-1">
      <div class="lbl-stage">
        ${S("objetivo", `${copy("objetivo")}
          <figure class="lbl-fig"><div class="ns-panel ns-hero" style="--tint:${COL[0]}">
            <button type="button" class="ns-hero-logo" data-ns-replay aria-label="Repetir la animación">${logo(0, "nsl-xl")}</button>
            <p class="ns-born"><span class="ns-flag" aria-hidden="true"><i></i><i></i><i></i></span>Francia<b>2017</b></p>
            <svg class="ns-links" viewBox="0 0 300 60" preserveAspectRatio="none" aria-hidden="true">${[50, 150, 250].map((x, i) => `<path data-link="${i}" pathLength="1" d="M150 0C150 34 ${x} 26 ${x} 60" vector-effect="non-scaling-stroke"/>`).join("")}</svg>
            <ul class="ns-targets">${DIS.map(([name, c, svg], i) => `<li><button type="button" class="ns-target" data-ns-target="${i}" style="--c:${c}" aria-pressed="false"><span class="ns-tile"><svg viewBox="0 0 48 48" aria-hidden="true">${svg}</svg></span><span class="ns-tname">${name}</span></button></li>`).join("")}</ul>
          </div></figure>`)}
        ${S("como", `${copy("como", `<div class="ns-out">${logo(2, "nsl-lg")}<p class="ns-result" role="status" aria-live="polite">Nota del ejemplo: <b data-ns-note>C</b></p></div>
            <p class="ns-fine">Ejemplo simplificado: el cálculo real compara las cantidades por 100 g de producto.</p>`)}
          <figure class="lbl-fig"><div class="ns-panel ns-lab" data-ns-lab style="--tint:${COL[1]}">
            <p class="ns-cap">Pulsa los nutrientes o prueba con un ejemplo</p><div class="ns-presets" style="margin-top:-6px">${PRESETS.map(([name], i) => `<button type="button" class="ns-pill" data-ns-preset="${i}">${name}</button>`).join("")}<button type="button" class="ns-pill ns-pill-ghost" data-ns-preset="clear">Vaciar</button></div>
            <div class="ns-balance" aria-hidden="true"><i class="ns-post"></i><i class="ns-beam"></i><i class="ns-pivot"></i>${pan("pos", "Suman")}${pan("neg", "Restan")}</div>
            <div class="ns-factors">
              <div class="ns-fgroup" role="group" aria-label="Suman puntos">${F.filter(f => f.s > 0).map(chip).join("")}</div>
              <div class="ns-fgroup" role="group" aria-label="Restan puntos">${F.filter(f => f.s < 0).map(chip).join("")}</div>
            </div>
          </div></figure>`)}
        ${S("procesados", `${copy("procesados")}
          <figure class="lbl-fig"><div class="ns-panel ns-store" data-ns-store style="--tint:${COL[2]}">
            <div class="ns-store-top"><p class="ns-cap">Toca cada producto para escanearlo</p><span class="ns-count" aria-live="polite"><b data-ns-count>0</b>/${SHELF.length}</span></div>
            <div class="ns-shelf">${SHELF.map(([k, name, g]) => `<button type="button" class="ns-prod" data-ns-prod data-name="${name}" ${g === undefined ? 'data-fresh=""' : `data-grade="${g}"`} aria-label="Escanear: ${name}">
                <span class="ns-slot">${g === undefined ? `<span class="ns-none">Sin Nutri-Score</span>` : logo(g, "nsl-xs")}</span>
                <span class="ns-art">${art(k)}<i class="ns-laser"></i></span><span class="ns-name">${name}</span></button>`).join("")}</div>
            <div class="ns-store-foot"><button type="button" class="ns-pill ns-pill-ghost" data-ns-scanall>Escanear todo</button><p class="ns-done" data-ns-done hidden>Solo los envasados llevan la etiqueta.</p><button type="button" class="ns-pill ns-pill-ghost" data-ns-rescan hidden>Volver a escanear</button></div>
            <p class="ns-fine">Notas de los envasados a modo de ejemplo.</p>
          </div></figure>`)}
        ${S("chocapic", `${copy("chocapic", `<div class="ns-quiz" data-ns-quiz>
              <p class="ns-q">¿Qué nota crees que tiene esta caja?</p>
              <div class="ns-guess" role="group" aria-label="Elige una nota">${LET.map((l, i) => `<button type="button" class="ns-g" data-ns-guess="${i}" style="--c:${COL[i]}" aria-label="Nota ${l}">${l}</button>`).join("")}</div>
              <div class="ns-verdict" data-ns-verdict hidden>${logo(1, "nsl-md")}<p role="status" data-ns-vtext></p><button type="button" class="ns-pill ns-pill-ghost" data-ns-retry>Volver a probar</button></div>
            </div>`)}
          <figure class="lbl-fig"><div class="ns-box" data-ns-box>
            ${boxPic(true)}
            <i class="ns-mark" aria-hidden="true"></i><div class="ns-loupe" aria-hidden="true" hidden><div class="ns-lens"><div class="ns-loupe-in">${boxPic(false)}</div></div></div>
            <span class="ns-hint" aria-hidden="true"><svg viewBox="0 0 24 24"><circle cx="10.5" cy="10.5" r="6"/><path d="M15 15l5 5"/></svg>Pasa por encima para mirar de cerca</span>
          </div></figure>`)}
        ${S("utiles", `${copy("utiles")}
          <figure class="lbl-fig"><div class="ns-panel ns-use" data-ns-use style="--tint:${COL[0]}">
            <div class="ns-seg" role="group" aria-label="Cómo usar el Nutri-Score"><i class="ns-seg-ind" aria-hidden="true"></i>
              <button type="button" data-ns-mode="atajo" aria-pressed="true">Como atajo visual</button><button type="button" data-ns-mode="unico" aria-pressed="false">Como único criterio</button></div>
            <div class="ns-mode ns-mode-atajo" data-mode="atajo">
              <div class="ns-radar"><i class="ns-ping"></i><i class="ns-ping"></i>${logo(0, "nsl-md")}</div>
              <ul class="ns-watch">${[["sal", "Sal"], ["grasa", "Grasas saturadas"], ["kcal", "Kcal"], ["azucar", "Azúcar"]].map(([k, t]) => `<li>${ni(k)}${t}</li>`).join("")}</ul>
              <p class="ns-mode-cap ok">Una alternativa visual para mantenernos atentos</p>
            </div>
            <div class="ns-mode ns-mode-unico" data-mode="unico" hidden>
              <ol class="ns-chain"><li><span>1</span>Pensar poco</li><li><span>2</span>Simplificar mucho</li><li class="bad"><span>3</span>Equivocarnos más</li></ol>
              <p class="ns-mode-cap bad">Si es nuestro único criterio, probablemente estemos fallando</p>
            </div>
            <div class="ns-ask">${window.academiaLabel ? window.academiaLabel.guy : ""}<p class="ns-ask-q">${R(s.utiles.question)}</p></div>
          </div></figure>`)}
        ${s.decide ? S("decide", `${copy("decide")}
          <figure class="lbl-fig"><div class="ns-panel ns-duels" data-ns-duels style="--tint:${COL[0]}">
            <div class="ns-store-top"><p class="ns-cap">Toca el que elegirías en cada pareja</p><span class="ns-count" aria-live="polite"><b data-ns-score>0</b>/${DUELS.length}</span></div>
            ${DUELS.map((d, i) => `<div class="ns-duel" data-duel="${i}">
              <div class="ns-duel-row">${d.opts.map(([k, name], j) => `<button type="button" class="ns-opt" data-ns-pick="${i}:${j}" aria-pressed="false"><span class="ns-badge" aria-hidden="true">Mejor elección</span><span class="ns-art">${art(k)}</span><span class="ns-name">${name}</span><span class="ns-none">Sin Nutri-Score</span></button>`).join('<span class="ns-vs" aria-hidden="true">VS</span>')}</div>
              <p class="ns-why" data-why role="status" hidden></p></div>`).join("")}
            <div class="ns-duel-foot"><button type="button" class="ns-pill ns-pill-ghost" data-ns-duel-reset hidden>Volver a empezar</button></div>
          </div></figure>`) : ""}
        ${s.criterio ? S("criterio", `${copy("criterio")}
          <figure class="lbl-fig"><div class="ns-panel ns-crit" data-ns-crit style="--tint:${COL[0]}">
            <p class="ns-cap">Las dos parejas de antes</p>
            ${CRIT.map(([a, b], i) => `<div class="ns-crit-row" style="--i:${i}">
              <div class="ns-crit-item">${art(a[0])}<span>${a[1]}</span></div><span class="ns-vs" aria-hidden="true">VS</span><div class="ns-crit-item ns-crit-best">${art(b[0])}<span>${b[1]}</span><i class="ns-crit-check" role="img" aria-label="Mejor elección">${chk}</i></div></div>`).join("")}
            <div class="ns-look">
              <p class="ns-cap">En qué fijarte</p>
              <ul>${[["fibra", "Más fibra", 1], ["prot", "Proteína vegetal", 1], ["grasa", "Menos grasas saturadas", 0], ["azucar", "Menos azúcar añadido", 0]].map(([k, t, up], i) => `<li class="${up ? "up" : "down"}" style="--i:${i}"><span class="ns-medal">${ni(k)}<b aria-hidden="true">${up ? "↑" : "↓"}</b></span>${t}</li>`).join("")}</ul>
            </div>
            <div class="ns-crit-bar"><span class="ns-crit-ico" aria-hidden="true"><svg viewBox="0 0 24 24"><circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5L21 21"/><path d="M7.8 10.8l1.9 1.9 3.6-3.8"/></svg></span>Criterio propio para elegir mejor</div>
          </div></figure>`) : ""}
      </div>
      <div class="lbl-bar">
        <button type="button" class="lbl-btn ghost" data-lbl="prev">Anterior</button>
        <div class="lbl-dots">${slides.map((x, i) => `<button type="button" class="lbl-dot" data-lbl-go="${i}" aria-label="Ir a la diapositiva ${i + 1}"></button>`).join("")}</div>
        <button type="button" class="lbl-btn solid" data-lbl="next">Siguiente</button>
      </div>
    </section>`;
  }

  function mount(root) {
    const base = window.academiaLabel.mount(root);
    const $ = s => root.querySelector(s), $$ = s => [...root.querySelectorAll(s)];
    const G = window.gsap, calm = () => !G || matchMedia("(prefers-reduced-motion: reduce)").matches;
    /* curvas comunes (movimiento.js): «settle» asienta con un rebote mínimo, sin muelles exagerados */
    const MO = window.academiaMotion, EZ = MO ? MO.ease : { out: "power3.out", inOut: "power3.inOut", settle: "back.out(1.3)" };
    const timers = new Set();
    const later = (fn, ms) => { const t = setTimeout(() => { timers.delete(t); fn(); }, ms); timers.add(t); return t; };
    const clearTimers = () => { timers.forEach(clearTimeout); timers.clear(); };

    /* ---------- 1 · objetivo: la nota recorre la escala de la E a la A y se iluminan las tres metas ---------- */
    const hero = $(".ns-hero"), heroLogo = $(".ns-hero .nsl");
    function enterGoal() {
      if (calm()) { setLogo(heroLogo, 0); hero.classList.add("lit"); return; }
      hero.classList.remove("lit");
      G.from($$(".ns-hero .nsl-l"), { y: -12, autoAlpha: 0, duration: .5, stagger: .06, ease: EZ.settle, delay: .15, clearProps: "all" });
      [4, 3, 2, 1, 0].forEach((i, k) => later(() => setLogo(heroLogo, i), 450 + k * 260));
      later(() => hero.classList.add("lit"), 1650);
      G.from($$(".ns-target"), { y: 14, autoAlpha: 0, scale: .96, duration: .55, stagger: .1, ease: EZ.out, delay: 1.5, clearProps: "transform,opacity,visibility" });
    }
    function target(i) {
      $$(".ns-target").forEach((b, k) => b.setAttribute("aria-pressed", k === i && b.getAttribute("aria-pressed") !== "true"));
      $$(".ns-links path").forEach((p, k) => p.classList.toggle("hot", $$(".ns-target")[k].getAttribute("aria-pressed") === "true"));
      const t = $$(".ns-target")[i];
      if (!calm()) G.fromTo(t.querySelector(".ns-tile"), { scale: .9 }, { scale: 1, duration: .4, ease: EZ.out, clearProps: "transform" });
    }

    /* ---------- 2 · laboratorio: la balanza se inclina y la nota se mueve ---------- */
    const lab = $("[data-ns-lab]"), beam = $(".ns-beam"), labLogo = $(".ns-out .nsl");
    const on = k => $(`[data-ns-f="${k}"]`).getAttribute("aria-pressed") === "true";
    function weigh() {
      const P = F.filter(f => f.s > 0 && on(f.k)).reduce((a, f) => a + f.w, 0), N = F.filter(f => f.s < 0 && on(f.k)).reduce((a, f) => a + f.w, 0);
      const L = Math.round(Math.max(0, Math.min(4, 2 + (N - P) * .75)));
      const deg = Math.max(-14, Math.min(14, (N - P) * 4.5)), half = beam.offsetWidth / 2, dy = Math.sin(deg * Math.PI / 180) * half;
      lab.style.setProperty("--tilt", deg + "deg");
      lab.style.setProperty("--dy-pos", (-dy).toFixed(1) + "px");
      lab.style.setProperty("--dy-neg", dy.toFixed(1) + "px");
      setLogo(labLogo, L);
      $("[data-ns-note]").textContent = LET[L];
    }
    function toggleF(k, want) {
      const b = $(`[data-ns-f="${k}"]`), cur = b.getAttribute("aria-pressed") === "true";
      if (want === undefined) want = !cur;
      if (want === cur) return;
      b.setAttribute("aria-pressed", want);
      const f = F.find(x => x.k === k), box = $(`[data-pan-in="${f.s > 0 ? "pos" : "neg"}"]`);
      if (want) {
        const tok = document.createElement("span");
        tok.className = "ns-tok ns-tok-" + (f.s > 0 ? "pos" : "neg"); tok.dataset.tok = k; tok.innerHTML = ni(k) + esc(f.t);
        box.appendChild(tok);
        if (!calm()) {
          const a = b.getBoundingClientRect(), z = tok.getBoundingClientRect();
          G.from(tok, { x: a.left + a.width / 2 - (z.left + z.width / 2), y: a.top + a.height / 2 - (z.top + z.height / 2), scale: .7, duration: .6, ease: EZ.inOut, clearProps: "transform" });
        }
      } else {
        const tok = box.querySelector(`[data-tok="${k}"]`);
        if (tok) { if (calm()) tok.remove(); else G.to(tok, { scale: .6, autoAlpha: 0, duration: .2, ease: EZ.out, onComplete: () => tok.remove() }); }
      }
      later(weigh, calm() ? 0 : 280);
    }
    function preset(i) {
      $$("[data-ns-preset]").forEach(b => b.classList.toggle("on", b.dataset.nsPreset === String(i)));
      const want = i === "clear" ? [] : PRESETS[+i][1];
      const ops = F.map(f => [f.k, want.includes(f.k)]).filter(([k, w]) => on(k) !== w);
      ops.forEach(([k, w], j) => later(() => toggleF(k, w), calm() ? 0 : j * 120));
    }

    /* ---------- 3 · lupa sobre la caja y la adivinanza ---------- */
    const box = $("[data-ns-box]"), img = box.querySelector("img"), loupe = $(".ns-loupe"), lin = $(".ns-loupe-in"), Z = 2.4;
    const LABEL = { x: .343, y: .872 }; /* centro del Nutri-Score impreso en la caja (en % de la imagen) */
    const lp = { x: .5, y: .5 };
    function placeLoupe() {
      const w = img.clientWidth, h = img.clientHeight, S = loupe.offsetWidth || 132, C = loupe.clientWidth || 124, x = lp.x * w, y = lp.y * h;
      loupe.style.transform = `translate(${x - S / 2}px, ${y - S / 2}px)`;
      lin.style.width = w + "px"; lin.style.height = h + "px";
      lin.style.transform = `translate(${C / 2 - x * Z}px, ${C / 2 - y * Z}px) scale(${Z})`;
    }
    let locked = false;
    const onMove = e => {
      if (locked) return;
      const r = img.getBoundingClientRect();
      lp.x = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)); lp.y = Math.max(0, Math.min(1, (e.clientY - r.top) / r.height));
      loupe.hidden = false; box.classList.add("looking"); placeLoupe();
    };
    const onLeave = () => { if (!locked) { loupe.hidden = true; box.classList.remove("looking"); } };
    function guess(i) {
      locked = true;
      $$("[data-ns-guess]").forEach(b => { b.disabled = true; b.classList.toggle("picked", +b.dataset.nsGuess === i); b.classList.toggle("right", +b.dataset.nsGuess === 1); });
      loupe.hidden = false; box.classList.add("looking", "found");
      const v = $("[data-ns-verdict]"), vl = v.querySelector(".nsl");
      $("[data-ns-vtext]").textContent = i === 1 ? "¡Has acertado! Tiene una B: muy buena nota para unos cereales de chocolate."
        : `Has dicho ${LET[i]}, pero tiene una B: muy buena nota para unos cereales de chocolate.`;
      const show = () => { v.hidden = false; setLogo(vl, i); later(() => setLogo(vl, 1), calm() ? 0 : 450); };
      if (calm()) { Object.assign(lp, LABEL); placeLoupe(); show(); return; }
      G.to(lp, { x: LABEL.x, y: LABEL.y, duration: .9, ease: EZ.inOut, onUpdate: placeLoupe, onComplete: () => { show(); G.from(v, { y: 10, autoAlpha: 0, duration: .45, ease: EZ.out, clearProps: "all" }); } });
    }
    function retry() {
      locked = false; loupe.hidden = true; box.classList.remove("looking", "found");
      $$("[data-ns-guess]").forEach(b => { b.disabled = false; b.classList.remove("picked", "right"); });
      $("[data-ns-verdict]").hidden = true;
    }

    /* ---------- 4 · escáner ---------- */
    const prods = $$("[data-ns-prod]");
    function scan(p) {
      if (p.classList.contains("scanned") || p.classList.contains("scanning")) return;
      const done = () => {
        p.classList.remove("scanning"); p.classList.add("scanned");
        p.setAttribute("aria-label", p.dataset.name + (p.hasAttribute("data-fresh") ? ": sin Nutri-Score" : ": Nutri-Score " + LET[+p.dataset.grade]));
        const n = prods.filter(x => x.classList.contains("scanned")).length;
        $("[data-ns-count]").textContent = n;
        if (n === prods.length) { $("[data-ns-done]").hidden = false; $("[data-ns-rescan]").hidden = false; $("[data-ns-scanall]").hidden = true; }
        /* ojo: solo se limpian transform y opacidad; el logotipo guarda su nota en variables del atributo style */
        if (!calm()) G.fromTo(p.querySelector(".ns-slot > *"), { scale: .7, autoAlpha: 0, y: 8 }, { scale: 1, autoAlpha: 1, y: 0, duration: .45, ease: EZ.settle, clearProps: "transform,opacity,visibility" });
      };
      if (calm()) return done();
      p.classList.add("scanning"); later(done, 620);
    }
    /* la estantería empieza siempre sin escanear: al entrar en la diapositiva o con «Volver a escanear» */
    function resetStore() {
      prods.forEach(p => { p.classList.remove("scanned", "scanning"); p.setAttribute("aria-label", "Escanear: " + p.dataset.name); });
      $("[data-ns-count]").textContent = 0;
      $("[data-ns-done]").hidden = true; $("[data-ns-rescan]").hidden = true; $("[data-ns-scanall]").hidden = false;
    }
    function enterStore() {
      resetStore();
      if (calm()) return;
      G.from(prods, { y: -14, autoAlpha: 0, duration: .5, stagger: .05, ease: EZ.out, delay: .2, clearProps: "transform,opacity,visibility" });
    }

    /* ---------- 5 · atajo frente a criterio único ---------- */
    function mode(m) {
      $$("[data-ns-mode]").forEach(b => b.setAttribute("aria-pressed", b.dataset.nsMode === m));
      $("[data-ns-use]").dataset.on = m;
      $$(".ns-mode").forEach(x => x.hidden = x.dataset.mode !== m);
      if (calm()) return;
      if (m === "atajo") G.from($$(".ns-watch li"), { scale: .85, autoAlpha: 0, duration: .4, stagger: .08, ease: EZ.out, clearProps: "all" });
      else G.from($$(".ns-chain li"), { x: -16, autoAlpha: 0, duration: .45, stagger: .22, ease: EZ.out, clearProps: "all" });
      G.from($$(`.ns-mode-${m} .ns-mode-cap`), { autoAlpha: 0, duration: .4, delay: m === "atajo" ? .4 : .8, clearProps: "all" });
    }

    /* ---------- 6 · tú decides ---------- */
    function pick(i, j) {
      const duel = $(`[data-duel="${i}"]`); if (!duel || duel.classList.contains("done")) return;
      const d = DUELS[i], ok = j === d.best, opts = [...duel.querySelectorAll(".ns-opt")];
      duel.classList.add("done", ok ? "right" : "wrong");
      opts.forEach((b, k) => { b.setAttribute("aria-pressed", k === j); b.classList.toggle("best", k === d.best); b.classList.toggle("dim", k !== d.best); });
      const why = duel.querySelector("[data-why]");
      why.textContent = (ok ? "¡Bien elegido! " : "Esta vez no. ") + d.why; why.hidden = false;
      $("[data-ns-score]").textContent = $$(".ns-duel.right").length;
      if ($$(".ns-duel.done").length === DUELS.length) $("[data-ns-duel-reset]").hidden = false;
      if (calm()) return;
      G.from(why, { y: 8, autoAlpha: 0, duration: .45, ease: EZ.out, clearProps: "transform,opacity,visibility" });
      G.fromTo(opts[d.best].querySelector(".ns-badge"), { scale: .75, autoAlpha: 0 }, { scale: 1, autoAlpha: 1, duration: .45, ease: EZ.settle, clearProps: "transform,opacity,visibility" });
      /* respuesta equivocada: un «no» breve con la cabeza (vaivén amortiguado, sin muelle elástico) */
      if (!ok) G.to(opts[j], { keyframes: { x: [0, -6, 5, -3, 1.5, 0], easeEach: "sine.inOut" }, duration: .42, ease: "none", clearProps: "transform" });
    }
    function resetDuels() {
      $$(".ns-duel").forEach(d => { d.classList.remove("done", "right", "wrong"); d.querySelector("[data-why]").hidden = true; });
      $$(".ns-opt").forEach(b => { b.setAttribute("aria-pressed", "false"); b.classList.remove("best", "dim"); });
      $("[data-ns-score]").textContent = 0; $("[data-ns-duel-reset]").hidden = true;
    }

    /* ---------- eventos ---------- */
    const enters = { objetivo: enterGoal, procesados: enterStore, utiles: () => mode($("[data-ns-use]").dataset.on || "atajo") };
    const mo = new MutationObserver(ms => ms.forEach(m => { if (m.oldValue !== null && !m.target.hidden) { clearTimers(); (enters[m.target.dataset.slide] || (() => {}))(); if (m.target.dataset.slide === "como") weigh(); } }));
    $$(".lbl-slide").forEach(sl => mo.observe(sl, { attributes: true, attributeFilter: ["hidden"], attributeOldValue: true }));
    const ro = window.ResizeObserver ? new ResizeObserver(() => { weigh(); if (!loupe.hidden) placeLoupe(); }) : null;
    if (ro) ro.observe(root);

    const onClick = e => {
      const t = e.target.closest("button"); if (!t || !root.contains(t)) return;
      const d = t.dataset;
      if (d.nsF) { $$("[data-ns-preset]").forEach(b => b.classList.remove("on")); toggleF(d.nsF); }
      else if (d.nsPreset) preset(d.nsPreset);
      else if (d.nsTarget) target(+d.nsTarget);
      else if ("nsReplay" in d) { clearTimers(); enterGoal(); }
      else if (d.nsGuess) guess(+d.nsGuess);
      else if ("nsRetry" in d) retry();
      else if ("nsProd" in d) scan(t);
      else if ("nsRescan" in d) { clearTimers(); enterStore(); }
      else if ("nsScanall" in d) prods.filter(p => !p.classList.contains("scanned")).forEach((p, i) => later(() => scan(p), calm() ? 0 : i * 140));
      else if (d.nsMode) mode(d.nsMode);
      else if (d.nsPick) { const [i, j] = d.nsPick.split(":").map(Number); pick(i, j); }
      else if ("nsDuelReset" in d) resetDuels();
    };
    root.addEventListener("click", onClick);
    box.addEventListener("pointermove", onMove);
    box.addEventListener("pointerleave", onLeave);

    weigh();
    /* la primera visualización se anima cuando la presentación aparece en pantalla */
    (base.whenSeen || (f => f()))(() => { const first = $$(".lbl-slide").find(x => !x.hidden); if (first && enters[first.dataset.slide]) enters[first.dataset.slide](); });

    return {
      go: base.go,
      dispose() {
        clearTimers(); mo.disconnect(); if (ro) ro.disconnect();
        root.removeEventListener("click", onClick); box.removeEventListener("pointermove", onMove); box.removeEventListener("pointerleave", onLeave);
        if (G) G.killTweensOf(lp);
        base.dispose();
      }
    };
  }

  window.academiaNutri = { html, mount };
})();
