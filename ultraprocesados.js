/* Recurso «Ultraprocesados» (bloque «ultra»): diapositivas interactivas.
   Se usa dentro de la Academia (textos editables) y en ultraprocesados.html (textos por defecto).
   Reutiliza la navegación de etiquetado.js (window.academiaLabel) y las clases de etiquetado.css y nutriscore.css
   (lbl-h, lbl-text, lbl-copy, ns-eyebrow, ns-cap, ns-fine, ns-panel, ns-seg): la misma escala de letra que el resto de recursos.
   window.academiaUltra.html(slides) devuelve el marcado; mount(root) le da vida y devuelve { go, dispose }.
   Los textos (título, texto y nota de cada diapositiva) vienen de data.js (ultraSlides). Aquí están, en un solo sitio,
   los ejemplos, las etiquetas de ejemplo, las cifras con su fuente (CIFRAS) y la familia de ilustraciones «Despensa».
   Cada diapositiva reparte su peso: RENDER[id] devuelve { aside } (va en la columna del texto) y { fig } (la otra columna).
   Para añadir una diapositiva: créala en ultraSlides (data.js) con un id nuevo; sin RENDER propio se muestra con su título, texto y nota. */
(() => {
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const R = t => window.academiaRich ? window.academiaRich.html(t) : esc(t);
  const para = t => window.academiaRich ? window.academiaRich.paras(t, "lbl-text") : esc(t).split(/\n+/).filter(Boolean).map(x => `<p class="lbl-text">${x}</p>`).join("");

  /* ================= familia de ilustraciones «Despensa» =================
     Todas en una caja de 48 × 48, luz desde arriba a la izquierda: un brillo blanco a la izquierda, una sombra suave
     a la derecha y una sombra de apoyo en el suelo. Colores de alimento reales (iguales en claro y oscuro). */
  const HL = 'stroke="#fff" stroke-opacity=".5" stroke-width="2.2" stroke-linecap="round" fill="none"';
  const SD = 'fill="#000" fill-opacity=".13"';
  const floor = (rx = 14) => `<ellipse cx="24" cy="44.8" rx="${rx}" ry="1.9" fill="#000" fill-opacity=".16"/>`;
  const pea = (x, y, r = 3.3, c = "#E2B067") => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/><path d="M${x - r * .5} ${y - r * .45}a${r * .7} ${r * .7} 0 0 1 ${r * .6}-${r * .35}" stroke="#fff" stroke-opacity=".55" stroke-width="1.1" stroke-linecap="round" fill="none"/>`;
  const tub = (body, lid, lidTop, swirl) => `${floor(14)}<path d="M9 21h30l-3 19.4a3 3 0 0 1-3 2.6H15a3 3 0 0 1-3-2.6z" fill="${body}"/><path d="M33.5 21H39l-3 19.4a3 3 0 0 1-3 2.6h-1.5z" ${SD}/>
    <path d="M10.6 28h26.8l-.8 5.6H11.4z" fill="#fff" fill-opacity=".9"/><path d="M17 30.8c2-1.6 4-1.6 6 0s4 1.6 6 0 3-1.2 4-.6" stroke="${swirl}" stroke-width="1.8" stroke-linecap="round" fill="none"/>
    <ellipse cx="24" cy="21" rx="16" ry="4.6" fill="${lid}"/><ellipse cx="24" cy="20" rx="14.6" ry="3.5" fill="${lidTop}"/><path d="M14.5 24.5l2 13.5" ${HL}/>`;
  const ART = {
    manzana: `${floor(12)}<path d="M24 15c-3-2.6-9-3.2-12.6.9-4 4.6-3.4 13.2.6 19.1 2.5 3.8 5.5 6 8.5 5 1.5-.5 2.5-.5 3.5 0 3 1 6-1.2 8.5-5 4-5.9 4.6-14.5.6-19.1C33 11.8 27 12.4 24 15z" fill="#D2453B"/><path d="M34.6 18.4c2.4 4.6 1.8 11-1.2 15.6-1.6 2.4-3.4 4-5.2 4.4" stroke="#000" stroke-opacity=".13" stroke-width="3.4" stroke-linecap="round" fill="none"/><path d="M24 15c0-3 1-5.6 3-7.2" stroke="#6B4226" stroke-width="2" stroke-linecap="round" fill="none"/><path d="M26.4 10.6c3-3 7-3.2 9-1.2-2.5 2.6-6 3.1-9 1.2z" fill="#5E9C3A"/><path d="M15.2 20.5c-1.5 2.6-1.8 6-1 9" ${HL}/>`,
    zanahoria: `${floor(13)}<path d="M11.6 38.6c-1.6-1.6-1.1-3.6 1-5.6L30 16c2.6-2.6 6.1-2.1 7.6 0s2 5.1-.5 7.6L18.9 38.9c-2.2 2-5.1 1.6-7.3-.3z" fill="#EE8A2C"/><path d="M37.6 16c1.5 2.1 2 5.1-.5 7.6L18.9 38.9c-1.2 1.1-2.6 1.5-4 1.2l21.5-24.6c.5.1.9.3 1.2.5z" ${SD}/><path d="M18 30l3 3M23 25l3 3M28.2 20.2l2.5 2.5" stroke="#C4621A" stroke-width="1.6" stroke-linecap="round"/><path d="M35 17c1-4 3-7.2 6-8.2M36.2 18.2c3-2 6.2-2.6 8.6-1.6M34.6 16.6c0-3.6-1-6.6-3-8.6" stroke="#4F8F35" stroke-width="2.4" stroke-linecap="round" fill="none"/><path d="M15.2 33.2l12-12" ${HL}/>`,
    brocoli: `${floor(11)}<path d="M20.5 29h7l2 12.6h-11z" fill="#9CC765"/><path d="M26 29h1.5l2 12.6h-2.4z" ${SD}/><circle cx="15.5" cy="24.5" r="7" fill="#3C873C"/><circle cx="32.5" cy="24.5" r="7" fill="#3C873C"/><circle cx="24" cy="17.5" r="9.6" fill="#4E9E45"/><circle cx="24" cy="27" r="6.4" fill="#459440"/>${[[20, 15], [27, 13], [29.5, 20], [18, 22], [34, 26], [13.5, 26.5], [25, 25.5], [22, 30]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.2" fill="#2E6A30"/>`).join("")}<path d="M39.5 25.5a7 7 0 0 1-9 5.6c3-1 5.4-4.6 5-9 2 .5 3.5 1.9 4 3.4z" ${SD}/><path d="M17.2 14a9.6 9.6 0 0 1 6-5" ${HL}/>`,
    tomate: `${floor(14)}<ellipse cx="24" cy="28.5" rx="15.5" ry="13.2" fill="#E04A39"/><path d="M33 18.4c4 2.5 6.5 6 6.5 10.1 0 7.3-6.9 13.2-15.5 13.2 7.5-3.2 11.4-10.2 9-23.3z" ${SD}/><path d="M24 16.2l2.6 3.4 4.1-.9-2.5 3.4 4 2-4.5.4L24 22l-3.7 2.5-4.5-.4 4-2-2.5-3.4 4.1.9z" fill="#4F8F35"/><path d="M24 16.5c0-2 .5-3.5 1.6-4.6" stroke="#4F8F35" stroke-width="2" stroke-linecap="round"/><path d="M13.2 26c.6-3 2.1-5.1 4.1-6.6" ${HL}/>`,
    aguacate: `${floor(13)}<path d="M24 5c-6 0-8.6 7-10.6 13C11 25 9 29 9 33c0 6.6 6.6 11 15 11s15-4.4 15-11c0-4-2-8-4.4-15C32.6 12 30 5 24 5z" fill="#3C6A2A"/><path d="M24 8.6c-4.3 0-6.3 5.5-8 11-2 6-4 9.5-4 13 0 5 5 8.5 12 8.5s12-3.5 12-8.5c0-3.5-2-7-4-13-1.7-5.5-3.7-11-8-11z" fill="#C9DC82"/><path d="M24 12.6c-3 0-4.6 4.6-6 9-1.5 4.6-3 7.6-3 10.6 0 3.8 4 6.6 9 6.6s9-2.8 9-6.6c0-3-1.5-6-3-10.6-1.4-4.4-3-9-6-9z" fill="#EDECAE"/><circle cx="24" cy="30" r="6.2" fill="#8A5530"/><path d="M28.6 26a6.2 6.2 0 0 1-6.8 10" ${SD}/><path d="M20.8 28.4a3.6 3.6 0 0 1 2.6-2.6" ${HL}/>`,
    garbanzos: `${floor(15)}${[[11.5, 26.5], [17, 23.6], [23, 22.4], [29, 22.8], [34.8, 24.6], [14.2, 21], [20.2, 18.8], [26.2, 18.4], [32, 20], [23.2, 14.6], [29, 15.4], [17.6, 15.6]].map(([x, y]) => pea(x, y)).join("")}<path d="M6.6 26.5h34.8c0 9.2-7.8 15.5-17.4 15.5S6.6 35.7 6.6 26.5z" fill="#F3ECDF"/><path d="M41.4 26.5c0 9.2-7.8 15.5-17.4 15.5 8.2-2 13.3-8.2 13.3-15.5z" ${SD}/><path d="M9.2 32.4h29.6" stroke="#2F8F5B" stroke-opacity=".5" stroke-width="2" stroke-linecap="round"/><path d="M11.6 29.6c1 4 3.6 7 7 8.5" ${HL}/>`,
    tofu: `${floor(14)}<path d="M8 20h28v20H8z" fill="#F6EEDB"/><path d="M8 20l8-6h28l-8 6z" fill="#FFFDF5"/><path d="M36 20l8-6v20l-8 6z" ${SD}/><path d="M8 20h28v20H8z" fill="none" stroke="#D9CBA8" stroke-width="1"/><path d="M16 26v8M24 26v8M30 20v20" stroke="#D9CBA8" stroke-width="1"/><path d="M12 24.5c3-2 6-2 9 0" ${HL}/>`,
    tvp: `${floor(14)}${[[9, 18, 14, 10, -12, "#C69A5E"], [25, 13, 13, 11, 10, "#B5834A"], [16, 28, 15, 10, -6, "#D4AA70"], [30, 26, 12, 11, 18, "#A8763F"], [11, 35, 12, 9, 8, "#B5834A"], [27, 37, 13, 8, -10, "#C69A5E"]].map(([x, y, w, h, r, c]) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${h / 2}" fill="${c}" transform="rotate(${r} ${x + w / 2} ${y + h / 2})"/>`).join("")}<path d="M12 22c2-2 4-2 6 0" ${HL}/>`,
    soja: `${floor(15)}<path d="M8.4 32c2-9 10-17 20-20 5-1.5 10-1 12 1.5 2 2.5 0 6-4 8.5C27.4 27 18.4 34 12.4 37c-3 1.5-4.8-1-4-5z" fill="#86AD45"/><path d="M40.4 13.5c2 2.5 0 6-4 8.5C27.4 27 18.4 34 12.4 37c-1.4.7-2.5.6-3.2-.1 7.6-4.6 20-13.8 31.2-23.4z" ${SD}/>${[[16.6, 29.4], [23.8, 23.6], [31, 18.2]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="4.1" fill="#B2CD6A"/>`).join("")}<path d="M12 31c3-6 10-12.6 17.6-16.4" ${HL}/><ellipse cx="34.5" cy="36.6" rx="4.4" ry="3.6" fill="#E8D594"/><ellipse cx="41" cy="33.4" rx="3.6" ry="3" fill="#DCC67E"/>`,
    maiz: `${floor(10)}<path d="M24 5.6c5 0 8 8 8 18.2s-3 17.2-8 17.2-8-7-8-17.2 3-18.2 8-18.2z" fill="#F2C230"/><path d="M17 13.6h14M16.2 18.6h15.6M16 23.6h16M16.2 28.6h15.6M17 33.6h14M20.5 7.6v32M24 5.8v35M27.5 7.6v32" stroke="#D69E12" stroke-width="1"/><path d="M28.8 8.4c2 3 3.2 8.6 3.2 15.4 0 7-1.4 12.6-3.8 15.4 1-4 1.5-9 1.5-15.2 0-6.4-.3-11.6-.9-15.6z" ${SD}/><path d="M24 41c-6-2-11.2-9-11.2-19.2 3 6.2 6.2 9.2 11.2 10.2z" fill="#7DAA45"/><path d="M24 41c6-2 11.2-9 11.2-19.2-3 6.2-6.2 9.2-11.2 10.2z" fill="#5C8E37"/><path d="M24 5.8c0-2 1-3.4 3-4M22.6 6c-.6-1.8-1.8-3-3.4-3.6" stroke="#B5762A" stroke-width="1.3" stroke-linecap="round" fill="none"/><path d="M19.4 12.6c-.8 3-1.1 6-1.1 9" ${HL}/>`,
    aceite: `${floor(11)}<path d="M19 15h10v3.2c4 2 6 5 6 9V39a4 4 0 0 1-4 4H17a4 4 0 0 1-4-4V27.2c0-4 2-7 6-9z" fill="#E4B53A"/><path d="M29 18.2c4 2 6 5 6 9V39a4 4 0 0 1-4 4h-2.4c2-.4 3-2.4 3-4.6V27.4c0-3.6-1-6.6-2.6-8.6z" ${SD}/><rect x="20.2" y="9.4" width="7.6" height="6.6" rx="1.4" fill="#F0D27A"/><rect x="19.4" y="5" width="9.2" height="5.4" rx="1.6" fill="#2F6B4F"/><rect x="15.4" y="27" width="17.2" height="10.4" rx="2" fill="#FFF8E6"/>${[[20, 32.2], [24, 32.2], [28, 32.2], [22, 29.6], [26, 29.6], [22, 34.8], [26, 34.8]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.3" fill="#E9B520"/>`).join("")}<path d="M16.4 23.4c-.8 1.4-1 3-1 4.4" ${HL}/>`,
    conserva: `${floor(13)}<rect x="11.6" y="12" width="24.8" height="30.6" rx="3" fill="#C3C8CE"/><rect x="11.6" y="16.4" width="24.8" height="22" fill="#2F7A45"/><path d="M31.6 12h1.8a3 3 0 0 1 3 3v24.6a3 3 0 0 1-3 3h-1.8z" ${SD}/>${[[19, 24], [22.4, 22.6], [25.8, 24], [20.6, 27.4], [24, 27.4], [27.4, 27.4], [22.4, 30.6], [25.8, 30.6], [29, 24.4]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="1.6" ry="1.4" fill="#F2C230"/>`).join("")}<path d="M15 20h18" stroke="#fff" stroke-opacity=".75" stroke-width="1.6" stroke-linecap="round"/><path d="M17 35h14" stroke="#fff" stroke-opacity=".45" stroke-width="1.6" stroke-linecap="round"/><ellipse cx="24" cy="12.4" rx="12.4" ry="2.3" fill="#DCE0E4"/><path d="M14.4 16v22" ${HL}/>`,
    snack: `${floor(13)}<path d="M12 11.6c4-1.4 20-1.4 24 0 1.5 8 1.5 21.6 0 29.6-4 1.4-20 1.4-24 0-1.5-8-1.5-21.6 0-29.6z" fill="#F2B632"/><path d="M33 11c1.1.1 2.2.3 3 .6 1.5 8 1.5 21.6 0 29.6-.8.3-1.9.5-3 .6 1.2-9.2 1.2-21.6 0-30.8z" ${SD}/><path d="M11.4 8.6h25.2v3.6H11.4zM11.4 40.4h25.2V44H11.4z" fill="#D9961A"/><path d="M14 8.6v3.6M17 8.6v3.6M20 8.6v3.6M23 8.6v3.6M26 8.6v3.6M29 8.6v3.6M32 8.6v3.6M35 8.6v3.6M14 40.4V44M17 40.4V44M20 40.4V44M23 40.4V44M26 40.4V44M29 40.4V44M32 40.4V44M35 40.4V44" stroke="#B57A0C" stroke-width=".9"/><path d="M16.6 16.6h14.8" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/><path d="M19.4 20.4h9.2" stroke="#fff" stroke-opacity=".7" stroke-width="1.8" stroke-linecap="round"/><ellipse cx="24" cy="30" rx="8.4" ry="6.6" fill="#FCE9B8"/><path d="M17.6 30.2c0-2 2.6-2.6 4-1.6s3 .2 4-.5 3.1.5 2.6 2.5-3 2-4.6 1.5-2.8.6-4 .5-2-.4-2-2.4z" fill="#EE8424"/><path d="M21 26.6c1.2-1.4 3.4-1.4 4.6-.6s2.6.8 2.2 2" stroke="#EE8424" stroke-width="2.2" stroke-linecap="round" fill="none"/><path d="M15 15.6c-.7 7-.7 17 0 23" ${HL}/>`,
    lata: `${floor(10)}<rect x="14" y="8.6" width="20" height="33.6" rx="4" fill="#E8742C"/><path d="M29 8.6h1a4 4 0 0 1 4 4v25.6a4 4 0 0 1-4 4h-1z" ${SD}/><path d="M14 22c4-3 9 3 13 0s5-2 7-1v8c-2-1-3-1-7 1s-9-3-13 0z" fill="#fff" fill-opacity=".92"/>${[[19, 24.6, 1.3], [23, 26.4, 1], [27.4, 24.2, 1.2], [30.6, 25.8, .9]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="#E8742C" stroke-width=".9"/>`).join("")}<rect x="15" y="6" width="18" height="4.6" rx="2" fill="#C9CDD2"/><path d="M21 7.6h6" stroke="#8D949C" stroke-width="1.6" stroke-linecap="round"/><rect x="15" y="40" width="18" height="3.4" rx="1.6" fill="#C9CDD2"/><path d="M18 13v24" ${HL}/>`,
    donut: `${floor(15)}<ellipse cx="24" cy="29" rx="16" ry="11" fill="#D6A055"/><path d="M8.6 30.4c1 5.5 7.4 9.6 15.4 9.6s14.4-4.1 15.4-9.6c-2.4 4-8 6.6-15.4 6.6S11 34.4 8.6 30.4z" ${SD}/><path d="M9.6 27c0-6 6.4-10 14.4-10s14.4 4 14.4 10c0 2-1.4 3-3 2.5-1.5-.5-2 2-4 2s-2-2-4-1.5-3 2.5-5 2-2-2-4-2.5-3 1.5-5 1-1.4-2-2.4-2.5-1.4 1-1.4-1z" fill="#E66C8E"/><ellipse cx="24" cy="26" rx="4.6" ry="2.6" fill="#9E6A30"/>${[[15, 23, 20, "#fff"], [19.6, 20.4, -30, "#F2C94C"], [29.6, 20.6, 40, "#5BB4E5"], [32.6, 25, -15, "#fff"], [17.4, 27.6, 50, "#7BC47F"], [27, 29.2, 0, "#F2C94C"], [34, 22, 70, "#7BC47F"]].map(([x, y, r, c]) => `<rect x="${x - 1.6}" y="${y - .55}" width="3.2" height="1.1" rx=".55" fill="${c}" transform="rotate(${r} ${x} ${y})"/>`).join("")}<path d="M12.6 23.6a12 8 0 0 1 6-4.6" ${HL}/>`,
    galletas: `${floor(17)}<rect x="7" y="15" width="34" height="20.4" rx="4.6" fill="#5A3322"/><rect x="2.6" y="16" width="6.6" height="18.4" rx="1.6" fill="#47281A"/><rect x="38.8" y="16" width="6.6" height="18.4" rx="1.6" fill="#47281A"/><path d="M4.4 17v16.4M6.4 17v16.4M7.8 17v16.4M40.2 17v16.4M42 17v16.4M43.8 17v16.4" stroke="#fff" stroke-opacity=".16" stroke-width=".8"/><rect x="12.6" y="18.4" width="22.8" height="13.6" rx="6.8" fill="#F4E6CC"/>${[[18.4, 25.2], [24, 25.2], [29.6, 25.2]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="4.6" fill="#3A2016"/><circle cx="${x}" cy="${y}" r="3.3" fill="none" stroke="#5C3826" stroke-width=".9" stroke-dasharray="1 1.1"/><circle cx="${x - 1}" cy="${y - 1.2}" r="1" fill="#6E4630"/>`).join("")}<path d="M14.6 22.4a6 6 0 0 1 3-3" stroke="#fff" stroke-opacity=".7" stroke-width="1.2" stroke-linecap="round" fill="none"/><path d="M9 33.4h30" stroke="#E8B04A" stroke-width="1.8"/><path d="M36 15h.4a4.6 4.6 0 0 1 4.6 4.6v11.2a4.6 4.6 0 0 1-4.6 4.6H36z" ${SD}/><path d="M10.6 17.6h25" ${HL}/>`,
    pizza: `${floor(17)}<rect x="6" y="14.6" width="36" height="25.4" rx="3" fill="#ECE5D6"/><rect x="6" y="34.6" width="36" height="5.4" rx="2" fill="#D3C9B3"/><path d="M6 17.4h36" stroke="#C8434B" stroke-width="3"/><circle cx="24" cy="25.6" r="7.6" fill="#E3A04A"/><circle cx="24" cy="25.6" r="6" fill="#D8503A"/>${[[21.4, 23.6], [26.4, 24.2], [23.6, 28.4], [27, 28.2]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.3" fill="#8E2A24"/>`).join("")}<path d="M20 26.6c1.4-.6 2.6.4 4 0M24.6 22.2c1-.6 2 .2 3 0" stroke="#F7E7B0" stroke-width="1.2" stroke-linecap="round" fill="none"/><path d="M37 14.6h2a3 3 0 0 1 3 3v19.4a3 3 0 0 1-3 3h-2z" ${SD}/>`,
    salchichas: `${floor(17)}<path d="M5 30.6h38l-3.4 9.4H8.4z" fill="#E4EDF1"/>${[[11, 18.4], [11, 23.2], [11, 28]].map(([x, y]) => `<rect x="${x}" y="${y}" width="26" height="6.4" rx="3.2" fill="#E2908B"/><path d="M${x + 3} ${y + 1.8}h19" stroke="#fff" stroke-opacity=".45" stroke-width="1.2" stroke-linecap="round"/>`).join("")}<path d="M5 30.6h38l-.8 2.2H5.8z" fill="#fff" fill-opacity=".7"/><path d="M38 30.6h5l-3.4 9.4h-4.4z" ${SD}/>`,
    pan: `${floor(13)}<path d="M10 22.6c-4-1-5-7-1-10 3-2.6 7-3 10-2 3-2 7-2 10 0 3-1 7-.6 10 2 4 3 3 9-1 10V40a3 3 0 0 1-3 3H13a3 3 0 0 1-3-3z" fill="#94592C"/><path d="M12.6 21.2c-3-.8-3.4-5.2-.6-7.2 2.4-1.8 5.4-2 7.8-1.2 2.6-1.6 5.8-1.6 8.4 0 2.4-.8 5.4-.6 7.8 1.2 2.8 2 2.4 6.4-.6 7.2V39a1.6 1.6 0 0 1-1.6 1.6H14.2a1.6 1.6 0 0 1-1.6-1.6z" fill="#D7AE76"/>${[[17, 18], [22.6, 16], [29, 18.6], [19.4, 25.6], [26.6, 23.4], [31, 28.4], [16.6, 32], [23.4, 30.6], [28.4, 35.4], [19.6, 37.4]].map(([x, y], i) => `<ellipse cx="${x}" cy="${y}" rx="${i % 2 ? 1.1 : 1.5}" ry=".8" fill="${i % 3 ? "#8A5A2B" : "#E9D6A8"}" transform="rotate(${(i * 47) % 90 - 40} ${x} ${y})"/>`).join("")}<path d="M35.4 21.2c3-.8 3.4-5.2.6-7.2l2.6.6c3 3 2.6 7.6-1.6 8.6V40a3 3 0 0 1-3 3h-.6c1.4-.4 2-1.6 2-3z" ${SD}/><path d="M11.4 14.2c1.6-1.6 3.8-2.2 6-2" ${HL}/>`,
    brik: `${floor(13)}<path d="M12 16h17v27H12z" fill="#EFE8D3"/><path d="M29 16l7-3v27l-7 3z" fill="#D2C7AA"/><path d="M12 16l3.4-7h17.2L29 16z" fill="#F8F3E5"/><path d="M29 16l3.6-7 3.4 4z" fill="#C7BB9C"/><rect x="15.4" y="6.6" width="17.2" height="2.6" rx="1" fill="#E3DABF"/><path d="M12 26.6h17V36H12z" fill="#7EA44E"/><path d="M29 26.6l7-3V33l-7 3z" fill="#6A8E3E"/><ellipse cx="17.6" cy="31.4" rx="2.4" ry="2" fill="#E8D594"/><ellipse cx="22.4" cy="30.4" rx="2.2" ry="1.8" fill="#E8D594"/><path d="M14.6 21h11" stroke="#2F6B4F" stroke-width="1.8" stroke-linecap="round"/><path d="M14.6 39.4h8" stroke="#2F6B4F" stroke-opacity=".5" stroke-width="1.4" stroke-linecap="round"/><path d="M14.4 18.6v6" ${HL}/>`,
    congelado: `${floor(14)}<path d="M11 9.6c4.4-1.2 21.6-1.2 26 0 1.6 8.4 1.6 23 0 31.4-4.4 1.2-21.6 1.2-26 0-1.6-8.4-1.6-23 0-31.4z" fill="#3E7FC1"/><path d="M33.6 9.1c1.3.1 2.5.3 3.4.5 1.6 8.4 1.6 23 0 31.4-.9.2-2.1.4-3.4.5 1.4-9.6 1.4-22.8 0-32.4z" ${SD}/><path d="M10.6 7.6h26.8v3.4H10.6z" fill="#2E669E"/><ellipse cx="24" cy="28.4" rx="9.4" ry="8.2" fill="#EAF3FA"/>${[[20, 25.6, "#5FA845"], [24.4, 24.4, "#5FA845"], [28, 27.4, "#EE8A2C"], [21.4, 30.6, "#EE8A2C"], [25.6, 31.4, "#5FA845"], [19, 28.6, "#F2C230"], [28.6, 31.6, "#F2C230"], [24, 28.2, "#5FA845"]].map(([x, y, c]) => `<circle cx="${x}" cy="${y}" r="1.9" fill="${c}"/>`).join("")}<path d="M17 15.6h14" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/><path d="M33.4 15.4l1.6 1.6M35 15.4l-1.6 1.6M34.2 14.6v3.2" stroke="#fff" stroke-width="1" stroke-linecap="round"/><path d="M14 14.6c-.7 7.6-.7 17.6 0 24" ${HL}/>`,
    triturado: `${floor(13)}<rect x="11.6" y="12" width="24.8" height="30.6" rx="3" fill="#C3C8CE"/><rect x="11.6" y="16.4" width="24.8" height="22" fill="#C9362B"/><path d="M31.6 12h1.8a3 3 0 0 1 3 3v24.6a3 3 0 0 1-3 3h-1.8z" ${SD}/><circle cx="24" cy="27.6" r="6.4" fill="#E5533F"/><path d="M24 21.6l1.6 2 2.4-.6-1.4 2 2.4 1.2-2.7.2L24 25l-2.3 1.4-2.7-.2 2.4-1.2-1.4-2 2.4.6z" fill="#4F8F35"/><path d="M15 19.6h18" stroke="#fff" stroke-opacity=".75" stroke-width="1.6" stroke-linecap="round"/><path d="M19.4 29a4.6 4.6 0 0 0 2.4 3.2" stroke="#fff" stroke-opacity=".5" stroke-width="1.2" stroke-linecap="round" fill="none"/><ellipse cx="24" cy="12.4" rx="12.4" ry="2.3" fill="#DCE0E4"/><path d="M14.4 16v22" ${HL}/>`,
    pescado: `${floor(17)}<rect x="6" y="20" width="36" height="18" rx="9" fill="#B9C0C7"/><rect x="6" y="18" width="36" height="17" rx="8.5" fill="#D7DCE1"/><rect x="9" y="20.6" width="30" height="11.8" rx="5.9" fill="#2F6E8E"/><path d="M15 26.6c3.2-3.6 8-4.4 12.4-2.4l4.6-2.6-1 4.9 1 4.9-4.6-2.6c-4.4 2-9.2 1.2-12.4-2.2z" fill="#E7EEF2"/><circle cx="18.4" cy="25.8" r=".9" fill="#2A2420"/><path d="M8.6 22.4c4-1.4 10-2 15.4-1.8" stroke="#fff" stroke-opacity=".6" stroke-width="1.4" stroke-linecap="round" fill="none"/><path d="M36 20h1.6a4 4 0 0 1 4 4v6a4 4 0 0 1-4 4H36z" ${SD}/><circle cx="37" cy="26.6" r="2" fill="none" stroke="#9AA2AA" stroke-width="1.2"/>`,
    hummus: tub("#E8D1A2", "#A9783A", "#C29350", "#C9A25E"),
    guacamole: tub("#DCE7C2", "#46742C", "#5E8E3C", "#7FA43E"),
    bote: `${floor(13)}<rect x="11" y="13" width="26" height="29.6" rx="6" fill="#DCEBEA" fill-opacity=".6"/><rect x="12.6" y="17.6" width="22.8" height="23.4" rx="4.6" fill="#EFE1C0"/>${[[16.6, 21.6], [22, 20.6], [27.6, 21.4], [32, 22.6], [18.4, 38], [23.8, 37.6], [29.4, 38], [15.6, 34.4], [32.4, 34.6]].map(([x, y]) => pea(x, y, 2.9)).join("")}<rect x="12.6" y="25" width="22.8" height="8.6" fill="#fff"/><path d="M16 28h10" stroke="#2F8F5B" stroke-width="1.8" stroke-linecap="round"/><path d="M16 31h6.4" stroke="#2F8F5B" stroke-opacity=".5" stroke-width="1.4" stroke-linecap="round"/><rect x="11" y="13" width="26" height="29.6" rx="6" fill="none" stroke="#9FB6B4" stroke-width="1.2"/><rect x="12" y="6.8" width="24" height="7" rx="2" fill="#B3BAC1"/><path d="M15 7.4v5.8M18.6 7.4v5.8M22.2 7.4v5.8M25.8 7.4v5.8M29.4 7.4v5.8M33 7.4v5.8" stroke="#8D959D" stroke-width=".9"/><path d="M33 17.6c1.6.8 2.4 2.2 2.4 4V37" stroke="#000" stroke-opacity=".08" stroke-width="2.4" fill="none"/><path d="M15 17.4v4M15 35v4" ${HL}/>`,
    pollo: `${floor(15)}<path d="M8.6 30.4c0-9.4 8.4-17.6 19.6-18.6 9.2-.8 13.6 4 12.6 10.2-1 7-8 9.2-12.4 13.4-4.2 4.8-8.4 8-13.4 7.2-4.2-.8-6.4-6.4-6.4-12.2z" fill="#EFCFAE"/><path d="M40.8 22c-1 7-8 9.2-12.4 13.4-4.2 4.8-8.4 8-13.4 7.2 6-2.4 10.8-8.6 15.6-12.6 4.6-3.8 8.8-5 10.2-8z" ${SD}/><path d="M15 27l8-8M17 33l11-11M22 37l10-10" stroke="#B9875A" stroke-width="2" stroke-linecap="round"/><path d="M12 27c1-4.6 4.4-8.4 9-10" ${HL}/>`,
    arroz: `${floor(15)}<path d="M8.6 27c1.6-7.4 8-11.4 15.4-11.4S37.8 19.6 39.4 27z" fill="#D8C39A"/>${Array.from({ length: 22 }, (_, i) => { const x = 12 + (i * 7.3) % 25, y = 19 + ((i * 3.7) % 8); return `<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="1.8" ry=".8" fill="${i % 3 ? "#EADBB8" : "#B89B66"}" transform="rotate(${(i * 41) % 180} ${x.toFixed(1)} ${y.toFixed(1)})"/>`; }).join("")}<path d="M6.6 26.5h34.8c0 9.2-7.8 15.5-17.4 15.5S6.6 35.7 6.6 26.5z" fill="#F3ECDF"/><path d="M41.4 26.5c0 9.2-7.8 15.5-17.4 15.5 8.2-2 13.3-8.2 13.3-15.5z" ${SD}/><path d="M9.2 32.4h29.6" stroke="#2F8F5B" stroke-opacity=".5" stroke-width="2" stroke-linecap="round"/><path d="M11.6 29.6c1 4 3.6 7 7 8.5" ${HL}/>`,
    patata: `${floor(15)}<path d="M8 30c-1-6 4-11 10-11 5 0 9 3 9 8s-3 10-9 10c-5 0-9-2-10-7z" fill="#E2BC6A"/><path d="M22 24c1-5 6-8 11-7 6 1 9 6 8 12-1 5-5 9-11 8-6 0-9-6-8-13z" fill="#EBC877"/><path d="M41 29c-1 5-5 9-11 8 4-2 7-6 7-11 0-3-1-6-3-8 4 1 7 6 7 11z" ${SD}/>${[[13, 27], [18, 32], [29, 24], [35, 31], [27, 31]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r=".9" fill="#A27A35"/>`).join("")}<path d="M25 22c1.6-2 4-3 6.4-2.6" ${HL}/>`,
    lechuga: `${floor(13)}<path d="M11 9.6c4.4-1.2 21.6-1.2 26 0 1.6 8.4 1.6 23 0 31.4-4.4 1.2-21.6 1.2-26 0-1.6-8.4-1.6-23 0-31.4z" fill="#E7F2DF" fill-opacity=".95"/>${[[18, 22, -30, "#5FA845"], [27, 20, 25, "#7CBF4E"], [22, 29, 10, "#4E9A3E"], [30, 30, -20, "#9E2B3E"], [17, 34, 35, "#7CBF4E"], [26, 36, -10, "#5FA845"]].map(([x, y, r, c]) => `<ellipse cx="${x}" cy="${y}" rx="6" ry="3.6" fill="${c}" transform="rotate(${r} ${x} ${y})"/>`).join("")}<path d="M10.6 7.6h26.8v3.4H10.6z" fill="#3F8A3A"/><path d="M33.6 9.1c1.3.1 2.5.3 3.4.5 1.6 8.4 1.6 23 0 31.4-.9.2-2.1.4-3.4.5 1.4-9.6 1.4-22.8 0-32.4z" ${SD}/><path d="M14 14.6c-.7 7.6-.7 17.6 0 24" ${HL}/>`,
    agua: `${floor(11)}<path d="M14 8h20l-2.6 33a3 3 0 0 1-3 2.8h-8.8a3 3 0 0 1-3-2.8z" fill="#DCEEF7" fill-opacity=".7"/><path d="M15.4 20h17.2l-1.6 21a3 3 0 0 1-3 2.8h-8a3 3 0 0 1-3-2.8z" fill="#7FC1E3"/><path d="M15.4 20c3 1.4 6 1.4 8.6 0s5.6-1.4 8.6 0" stroke="#fff" stroke-opacity=".7" stroke-width="1.2" fill="none"/><path d="M14 8h20l-2.6 33a3 3 0 0 1-3 2.8h-8.8a3 3 0 0 1-3-2.8z" fill="none" stroke="#9BB7C6" stroke-width="1.2"/><path d="M17.4 12l1.6 26" ${HL}/>`
  };
  const art = (k, cls = "") => `<svg class="up-art ${cls}" viewBox="0 0 48 48" aria-hidden="true" focusable="false">${ART[k] || ""}</svg>`;

  /* iconos de trazo (misma lógica que el resto de la plataforma) */
  const ICO = {
    factory: '<path d="M3.5 20V11l5 3v-3l5 3V5h4v15z"/><path d="M2.5 20h19"/>',
    spark: '<path d="M11 3.5l1.7 4.8 4.8 1.7-4.8 1.7L11 16.5l-1.7-4.8L4.5 10l4.8-1.7z"/><path d="M18 15l.7 1.8 1.8.7-1.8.7-.7 1.8-.7-1.8-1.8-.7 1.8-.7z"/>',
    shield: '<path d="M12 3.5l7 2.8v5c0 4.3-2.9 7.6-7 9.2-4.1-1.6-7-4.9-7-9.2v-5z"/><path d="M9 12l2 2 4-4"/>',
    check: '<path d="M6 12.5l4 4L18 8"/>',
    info: '<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5M12 8h.01"/>',
    arrow: '<path d="M4 12h15M13 6l6 6-6 6"/>'
  };
  const ico = (k, c = "") => `<svg class="up-ico ${c}" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${ICO[k]}</svg>`;

  /* grado de transformación en lenguaje llano (escala NOVA, sin números). El color sube de claro a oscuro con la transformación. */
  const LEVEL = { sp: ["Sin procesar", 1], mp: ["Mínimamente procesado", 1], 1: ["Sin procesar o mínimamente procesado", 1], 2: ["Ingrediente de cocina", 2], 3: ["Procesado", 3], 4: ["Ultraprocesado", 4], x: ["Revisa la etiqueta", "x"] };
  const badge = (g, txt) => { const [t, c] = LEVEL[g]; return `<span class="up-badge ns-fine up-g${c}">${esc(txt || t)}</span>`; };
  const ex = '<span class="up-ex ns-fine">Ejemplo ilustrativo</span>';
  /* fuente oficial del plato (sitio web, no es un artículo científico) */
  const REF = {
    harvard: `Harvard T.H. Chan School of Public Health. <a href="https://nutritionsource.hsph.harvard.edu/healthy-eating-plate/" target="_blank" rel="noopener">The Nutrition Source</a>.`
  };

  /* ================= datos (un solo sitio) ================= */
  /* 1 · ejemplos de ultraprocesados */
  const UPF = [["lata", "Refrescos"], ["galletas", "Galletas"], ["donut", "Bollería"], ["snack", "Snacks"], ["salchichas", "Salchichas"], ["pizza", "Pizza congelada"]];
  /* 2 · NOVA en lenguaje llano, de menos a más transformado */
  const STEPS = [
    { g: 1, art: "congelado", d: "Tal cual o casi: lavado, cortado o congelado, como la verdura de bolsa." },
    { g: 2, art: "aceite", d: "Se saca de un alimento para cocinar: aceite, sal, azúcar." },
    { g: 3, art: "pan", d: "Un alimento sencillo con sal, aceite, azúcar o algún conservante: pan, queso, conservas." },
    { g: 4, art: "galletas", d: "Una fórmula industrial con aditivos: galletas, refrescos, snacks." }
  ];
  /* 3 · cifras con su fuente */
  const CIFRAS = {
    plates: [
      { p: 24, n: "24 %", w: "España", d: "Adultos, 2008-2010", say: "Una de cada cuatro calorías" },
      { p: 53, n: "53 %", w: "EE. UU.", d: "Adultos, 2021-2023", say: "Más de la mitad" }
    ],
    /* Lane 2024: consumo alto frente a bajo. v = aumento del riesgo en %; ev = clase de evidencia */
    risks: [
      { n: "Obesidad", v: 55, ev: "muy sugestiva" },
      { n: "Muerte por enfermedad cardiovascular", v: 50, ev: "convincente" },
      { n: "Diabetes tipo 2", v: 40, ev: "muy sugestiva" },
      { n: "Muerte por cualquier causa", v: 21, ev: "muy sugestiva" }
    ]
  };
  /* 4 · dos grupos enfrentados: ultraprocesados de forma general frente a algunos que sí pueden ser de consumo habitual */
  const GROUPS = {
    upf: { t: "Elige ultraprocesados de forma general", gen: ["lata", "donut", "snack", "pizza"], genV: "Más refrescos, bollería y platos listos" }
  };
  const NAMES = { lata: "refresco", donut: "bollería", snack: "snack", pizza: "pizza congelada", pan: "pan integral", brik: "bebida de soja", hummus: "hummus", guacamole: "guacamole", manzana: "manzana", brocoli: "brócoli", garbanzos: "legumbres", tomate: "tomate" };
  /* 5 · ejemplos ilustrados, sin etiquetas */
  const DAILY = [["brik", "Bebida de soja"], ["bote", "Legumbre en bote"], ["hummus", "Hummus"]];
  const RARE = [["lata", "Refrescos"], ["donut", "Bollería"], ["salchichas", "Embutidos reconstituidos"]];
  /* 6 · plato de Harvard (Healthy Eating Plate): ½ verduras y frutas, ¼ cereales integrales, ¼ proteína saludable; aceite y agua aparte.
     z = zona del plato; fill = cómo se dibuja al elegirlo; g = grado de transformación (lenguaje llano); tip = aclaración */
  const PLATE = [
    { z: "veg", t: "Verduras y frutas", share: "La mitad", multi: true, items: [
      { k: "congelado", n: "Verdura congelada", g: "mp", fill: "vegmix", tip: "Congelar es un procesado mínimo." },
      { k: "triturado", n: "Tomate triturado sencillo", g: 3, fill: "tomato", tip: "Si solo lleva tomate y sal, es un procesado." },
      { k: "lechuga", n: "Ensalada de bolsa", g: "mp", fill: "salad", tip: "Lavada y cortada: mínimamente procesada." },
      { k: "brocoli", n: "Verdura fresca", g: "sp", fill: "fresh", tip: "Tal cual." }] },
    { z: "cer", t: "Cereales integrales", share: "Un cuarto", items: [
      { k: "pan", n: "Pan integral envasado", g: "x", gl: "Puede ser ultraprocesado", fill: "bread", tip: "Con harina, agua, sal y levadura es un procesado; con emulgentes o aromas, un ultraprocesado. Revisa la etiqueta." },
      { k: "arroz", n: "Arroz o pasta integral", g: "mp", fill: "rice", tip: "Mínimamente procesado." },
      { k: "patata", n: "Patata cocida", g: "mp", fill: "potato", tip: "En el plato de Harvard la patata no cuenta como verdura: mejor elegir cereales integrales casi siempre." }] },
    { z: "pro", t: "Proteína saludable", share: "Un cuarto", items: [
      { k: "garbanzos", n: "Legumbres cocidas en casa", g: "mp", fill: "leg", tip: "Mínimamente procesadas: cocidas en casa, solo necesitan agua y sal." },
      { k: "tvp", n: "Soja texturizada", g: 3, fill: "tvp", tip: "La extrusión la transforma. Sin aditivos es un procesado; con aditivos, un ultraprocesado. Revisa la etiqueta." },
      { k: "tofu", n: "Tofu", g: 3, fill: "tofu", tip: "Se cuaja con sales. Es un procesado que cabe en un plato equilibrado." }] }
  ];

  /* ================= ilustraciones compuestas ================= */
  const plateSvg = p => `<svg class="up-plate" viewBox="0 0 120 124" aria-hidden="true" focusable="false">
    <ellipse cx="60" cy="117" rx="42" ry="4.2" fill="#000" fill-opacity=".14"/>
    <circle cx="60" cy="58" r="55" fill="#FCFBF8"/><circle cx="60" cy="58" r="55" fill="none" stroke="#000" stroke-opacity=".09"/>
    <circle cx="60" cy="58" r="42.5" fill="#EFEAE1"/>
    <circle class="up-pie" cx="60" cy="58" r="20.5" fill="none" stroke-width="41" pathLength="100" style="--p:${p}" transform="rotate(-90 60 58)"/>
    <path d="M17 38a46 46 0 0 1 22-23" stroke="#fff" stroke-opacity=".9" stroke-width="3.4" stroke-linecap="round" fill="none"/>
  </svg>`;
  const scaleSvg = () => `<svg class="up-scale" viewBox="0 0 96 84" aria-hidden="true" focusable="false">
    <ellipse cx="48" cy="80" rx="34" ry="3" fill="#000" fill-opacity=".14"/>
    <rect x="6" y="8" width="84" height="70" rx="16" fill="#E9E4DA"/><rect x="6" y="8" width="84" height="70" rx="16" fill="none" stroke="#000" stroke-opacity=".08"/>
    <path d="M22 44a26 26 0 0 1 52 0z" fill="#FFFDF8"/><path d="M22 44a26 26 0 0 1 52 0" fill="none" stroke="#000" stroke-opacity=".1"/>
    ${[-60, -40, -20, 0, 20, 40, 60].map(a => `<path d="M48 22v${a === 0 ? 6 : 4}" stroke="#2A2420" stroke-opacity="${a === 0 ? .7 : .35}" stroke-width="1.6" stroke-linecap="round" transform="rotate(${a} 48 44)"/>`).join("")}
    <path d="M28 36h6M64 36h6M67 33v6" stroke="#2A2420" stroke-opacity=".55" stroke-width="1.6" stroke-linecap="round"/>
    <g class="up-needle"><path d="M48 44V24" stroke="#B5294E" stroke-width="2.6" stroke-linecap="round"/></g><circle cx="48" cy="44" r="3.4" fill="#2A2420"/>
    <rect x="30" y="56" width="36" height="12" rx="4" fill="#2A2420" fill-opacity=".08"/>
  </svg>`;

  /* plato de Harvard visto desde arriba: tres zonas; cada opción elegida rellena la suya */
  let seq = 0;
  function rnd(seed) { let s = seed; return () => (s = (s * 9301 + 49297) % 233280) / 233280; }
  const inZone = (z, x, y) => { const dx = x - 110, dy = y - 110, r = Math.hypot(dx, dy); if (r > 80) return false; return z === "veg" ? dx < -4 : z === "cer" ? dx > 4 && dy < -4 : dx > 4 && dy > 4; };
  const BOX = { veg: [26, 26, 106, 194], cer: [114, 26, 194, 106], pro: [114, 114, 194, 194] };
  function pts(z, n, seed, pad = 0) {
    const r = rnd(seed), [x0, y0, x1, y1] = BOX[z], out = []; let guard = 0;
    while (out.length < n && guard++ < 4000) { const x = x0 + r() * (x1 - x0), y = y0 + r() * (y1 - y0); if (inZone(z, x, y) && (!pad || out.every(([a, b]) => Math.hypot(a - x, b - y) > pad))) out.push([x, y, r()]); }
    return out;
  }
  const f1 = v => v.toFixed(1);
  const FILL = {
    vegmix: () => pts("veg", 46, 7).map(([x, y, q], i) => i % 4 === 0 ? `<rect x="${f1(x - 7)}" y="${f1(y - 2.2)}" width="14" height="4.4" rx="2.2" fill="#4E9A3E" transform="rotate(${Math.round(q * 180)} ${f1(x)} ${f1(y)})"/>` : i % 4 === 1 ? `<circle cx="${f1(x)}" cy="${f1(y)}" r="4.4" fill="#EE8A2C"/><circle cx="${f1(x)}" cy="${f1(y)}" r="1.8" fill="#F6B064"/>` : i % 4 === 2 ? `<circle cx="${f1(x)}" cy="${f1(y)}" r="2.8" fill="#7CBF4E"/>` : `<rect x="${f1(x - 2.2)}" y="${f1(y - 2.2)}" width="4.4" height="4.4" rx="1" fill="#F2C230"/>`).join(""),
    tomato: () => `<rect x="20" y="20" width="92" height="180" fill="#C9362B"/>${pts("veg", 10, 3).map(([x, y, q]) => `<path d="M${f1(x - 6)} ${f1(y)}c3-3 9-3 12 0" stroke="#E5533F" stroke-width="2.2" stroke-linecap="round" fill="none" transform="rotate(${Math.round(q * 90)} ${f1(x)} ${f1(y)})"/>`).join("")}${pts("veg", 4, 11, 30).map(([x, y, q]) => `<ellipse cx="${f1(x)}" cy="${f1(y)}" rx="6" ry="3.2" fill="#4F8F35" transform="rotate(${Math.round(q * 180)} ${f1(x)} ${f1(y)})"/>`).join("")}`,
    salad: () => pts("veg", 34, 5).map(([x, y, q], i) => `<ellipse cx="${f1(x)}" cy="${f1(y)}" rx="10" ry="5.6" fill="${["#6DB04A", "#4E9A3E", "#A8D06A", "#9E2B3E"][i % 4]}" transform="rotate(${Math.round(q * 180)} ${f1(x)} ${f1(y)})"/>`).join(""),
    fresh: () => `${pts("veg", 5, 21, 26).map(([x, y]) => `<g transform="translate(${f1(x - 15)} ${f1(y - 15)}) scale(.62)">${ART.brocoli}</g>`).join("")}${pts("veg", 6, 31, 14).map(([x, y]) => `<circle cx="${f1(x)}" cy="${f1(y)}" r="8" fill="#E04A39"/><circle cx="${f1(x)}" cy="${f1(y)}" r="5.4" fill="#F07A64"/><circle cx="${f1(x - 1.6)}" cy="${f1(y)}" r="1" fill="#F7D36A"/><circle cx="${f1(x + 1.8)}" cy="${f1(y + 1)}" r="1" fill="#F7D36A"/>`).join("")}`,
    bread: () => `<svg x="114" y="36" width="44" height="44" viewBox="0 0 48 48">${ART.pan}</svg><svg x="146" y="52" width="44" height="44" viewBox="0 0 48 48">${ART.pan}</svg>`,
    rice: () => `<rect x="110" y="20" width="90" height="92" fill="#D8C49C"/>${pts("cer", 170, 9).map(([x, y, q], i) => `<ellipse cx="${f1(x)}" cy="${f1(y)}" rx="2.4" ry="1.1" fill="${i % 4 ? "#EADBB8" : "#B89B66"}" transform="rotate(${Math.round(q * 180)} ${f1(x)} ${f1(y)})"/>`).join("")}`,
    potato: () => pts("cer", 7, 13, 18).map(([x, y, q]) => `<path d="M${f1(x - 9)} ${f1(y)}c0-6 5-9 10-8 6 1 9 5 8 10-1 5-6 7-10 6-5 0-8-3-8-8z" fill="${q > .5 ? "#EBC877" : "#E2BC6A"}"/><path d="M${f1(x - 4)} ${f1(y - 5)}a6 6 0 0 1 5-2" stroke="#fff" stroke-opacity=".55" stroke-width="1.6" stroke-linecap="round" fill="none"/>`).join(""),
    fish: () => [[122, 122, 20], [150, 140, -15], [124, 160, 10], [160, 116, 35]].map(([x, y, r]) => `<g transform="rotate(${r} ${x + 16} ${y + 7})"><rect x="${x}" y="${y}" width="32" height="14" rx="7" fill="#7E97A6"/><rect x="${x}" y="${y + 7}" width="32" height="7" rx="3.5" fill="#C9D3DA"/><path d="M${x + 8} ${y + 2}v10M${x + 16} ${y + 2}v10M${x + 24} ${y + 2}v10" stroke="#5E7684" stroke-opacity=".5" stroke-width="1.2"/></g>`).join(""),
    chicken: () => `<svg x="116" y="116" width="54" height="54" viewBox="0 0 48 48">${ART.pollo}</svg><svg x="140" y="140" width="50" height="50" viewBox="0 0 48 48">${ART.pollo}</svg>`,
    tofu: () => pts("pro", 9, 41, 22).map(([x, y, q]) => `<rect x="${f1(x - 9)}" y="${f1(y - 7)}" width="18" height="14" rx="2" fill="${q > .5 ? "#F6EEDB" : "#EFE5CC"}" stroke="#D9CBA8" stroke-width="1"/>`).join(""),
    tvp: () => pts("pro", 20, 43, 9).map(([x, y, q], i) => `<rect x="${f1(x - 5)}" y="${f1(y - 3)}" width="10" height="6" rx="3" fill="${i % 2 ? "#C69A5E" : "#A8763F"}" transform="rotate(${Math.round(q * 180)} ${f1(x)} ${f1(y)})"/>`).join(""),
    leg: () => pts("pro", 46, 17, 7.6).map(([x, y]) => pea(f1(x), f1(y), 4)).join("")
  };
  const ZONE = { veg: "M110 24A86 86 0 0 0 110 196Z", cer: "M110 110V24A86 86 0 0 1 196 110Z", pro: "M110 110H196A86 86 0 0 1 110 196Z" };
  const PLUS = { veg: [64, 110], cer: [148, 68], pro: [148, 152] };
  function harvardSvg() {
    const u = "upz" + (++seq) + Math.random().toString(36).slice(2, 6);
    return `<svg class="up-hplate" viewBox="0 0 220 226" aria-hidden="true" focusable="false">
      <defs>${Object.entries(ZONE).map(([z, d]) => `<clipPath id="${u}-${z}"><path d="${d}"/></clipPath>`).join("")}</defs>
      <ellipse cx="112" cy="218" rx="84" ry="6" fill="#000" fill-opacity=".14"/>
      <circle cx="110" cy="110" r="104" fill="#FCFBF8"/><circle cx="110" cy="110" r="104" fill="none" stroke="#000" stroke-opacity=".09"/>
      ${PLATE.map(c => `<g class="up-zone up-zone-${c.z}" data-zone="${c.z}"><path d="${ZONE[c.z]}" class="up-zone-bg"/>
        ${c.items.map(it => `<g class="up-fill" data-fill="${it.fill}" clip-path="url(#${u}-${c.z})">${FILL[it.fill]()}</g>`).join("")}
        <path d="M${PLUS[c.z][0] - 7} ${PLUS[c.z][1]}h14M${PLUS[c.z][0]} ${PLUS[c.z][1] - 7}v14" class="up-zone-plus"/></g>`).join("")}
      <circle cx="110" cy="110" r="86" fill="none" stroke="#000" stroke-opacity=".06" stroke-width="2"/>
      <path d="M110 24V196M110 110H196" stroke="#FCFBF8" stroke-width="3.4"/>
      <path d="M30 72a88 88 0 0 1 44-46" stroke="#fff" stroke-width="5" stroke-linecap="round" fill="none"/>
    </svg>`;
  }

  /* ================= diapositivas ================= */
  const items = (keys, cls = "") => keys.map(k => `<li class="${cls}">${art(k)}<span class="ns-fine">${esc(NAMES[k] ? NAMES[k].charAt(0).toUpperCase() + NAMES[k].slice(1) : k)}</span></li>`).join("");

  const RENDER = {
    /* 1 · qué es: solo ejemplos ilustrados */
    que: s => ({ cls: "up-stack", fig: `<div class="ns-panel up-panel up-que" style="--tint:#8E1B4C">
        <p class="ns-cap up-cap">Algunos ultraprocesados ${ex}</p>
        <ul class="up-shelf">${UPF.map(([k, n], i) => `<li style="--i:${i}">${art(k)}<span class="ns-fine">${esc(n)}</span></li>`).join("")}</ul>
      </div>` }),

    /* 2 · NOVA en lenguaje llano */
    nova: s => ({ cls: "up-stack", fig: `<div class="ns-panel up-panel up-nova" style="--tint:#C4507F">
        <p class="ns-fine up-scale-l"><span>Menos transformado</span>${ico("arrow")}<span>Más transformado</span></p>
        <ol class="up-steps">${STEPS.map((st, i) => `<li class="up-step" style="--i:${i}">${art(st.art)}${badge(st.g)}<span class="ns-fine">${esc(st.d)}</span></li>`).join("")}</ol>
        <p class="up-key ns-cap">${ico("info")}<span>${s.note ? R(s.note) : "NOVA mira cuánto se ha transformado el alimento, no sus nutrientes."}</span></p>
      </div>` }),

    /* 3 · por qué tanto bombo: cuánto comemos, con qué se relaciona y qué pasó en un ensayo */
    bombo: s => ({
      aside: s.note ? `<p class="up-honest ns-fine">${ico("info")}<span>${R(s.note)}</span></p>` : "",
      fig: `<div class="ns-panel up-panel up-bombo" style="--tint:#B5294E" data-up-bombo data-on="0">
        <div class="ns-seg up-seg up-seg2" role="group" aria-label="Qué mirar"><i class="ns-seg-ind" aria-hidden="true"></i>
          <button type="button" data-up-tab="0" aria-pressed="true">Cuánto comemos</button><button type="button" data-up-tab="1" aria-pressed="false">Con qué se relaciona</button></div>
        <div class="up-pane" data-up-pane="0">
          <p class="ns-cap">Parte de las calorías que vienen de ultraprocesados</p>
          <div class="up-plates">${CIFRAS.plates.map(p => `<figure class="up-pl" role="img" aria-label="${esc(p.w)}: ${esc(p.n)} de las calorías">${plateSvg(p.p)}<figcaption><b class="up-num">${esc(p.n)}</b><span class="ns-cap">${esc(p.w)}</span><span class="ns-fine">${esc(p.say)} · ${esc(p.d)}</span></figcaption></figure>`).join("")}</div>        </div>
        <div class="up-pane" data-up-pane="1" hidden>
          <p class="ns-cap">Quienes comen más ultraprocesados, frente a quienes comen menos</p>
          <ul class="up-risks">${CIFRAS.risks.map((r, i) => `<li style="--v:${r.v / 60};--i:${i}"><span class="ns-cap up-r-n">${esc(r.n)}</span><span class="up-r-bar"><i></i></span><b class="up-num">+${r.v} %</b><span class="ns-fine">Evidencia ${esc(r.ev)}</span></li>`).join("")}</ul>
          <p class="ns-fine">+50 % quiere decir 1,5 veces más riesgo, no que la mitad enferme. También se relacionan con algunos cánceres.</p>        </div>
      </div>` }),

    /* 4 · dos grupos enfrentados */
    elige: s => ({
      aside: s.note ? `<p class="ns-fine">${R(s.note)}</p>` : "",
      fig: `<div class="ns-panel up-panel up-elige" style="--tint:#8E1B4C">
        <div class="up-grp up-grp-upf up-solo"><p class="ns-cap">${esc(GROUPS.upf.t)}</p><ul class="up-grp-items">${items(GROUPS.upf.gen)}</ul><p class="ns-fine up-grp-v">${esc(GROUPS.upf.genV)}</p></div>
        <p class="ns-fine">${ex}</p>
      </div>` }),

    /* 5 · etiquetas que comparar */
    cabida: s => ({
      fig: `<div class="ns-panel up-panel up-cabida" style="--tint:#2F8F5B">
        <div class="up-spec up-spec-ok"><div class="up-spec-row"><span class="ns-fine up-spec-l">${ico("check")}Pueden tener cabida a diario</span><ul>${DAILY.map(([k, n]) => `<li>${art(k)}<span class="ns-fine">${esc(n)}</span></li>`).join("")}</ul></div></div>
        <div class="up-spec up-spec-rare"><div class="up-spec-row"><span class="ns-fine up-spec-l">Mejor de forma ocasional</span><ul>${RARE.map(([k, n]) => `<li>${art(k)}<span class="ns-fine">${esc(n)}</span></li>`).join("")}</ul></div></div>
        <p class="ns-fine">${ex}</p>
      </div>` }),

    /* 6 · el plato de Harvard: el plato va con el texto; las opciones, al lado */
    aliado: s => ({
      aside: `<div class="up-hwrap">
          <div class="up-hp" role="img" aria-label="Plato vacío" data-up-plate>${harvardSvg()}</div>
          <ul class="up-side"><li>${art("aceite")}<span class="ns-fine">Aceite de oliva</span></li><li>${art("agua")}<span class="ns-fine">Agua</span></li></ul>
        </div>
        <ul class="up-legend">${PLATE.map(c => `<li class="up-leg-${c.z}"><i aria-hidden="true"></i><span class="ns-fine"><b>${esc(c.t)}</b> · ${esc(c.share)}</span><span class="ns-fine up-leg-pick" data-up-pick="${c.z}">Sin elegir</span></li>`).join("")}</ul>
        <p class="ns-fine up-ref">${ex} Proporciones: ${REF.harvard}</p>`,
      fig: `<div class="ns-panel up-panel up-aliado" style="--tint:#2F8F5B" data-up-aliado>
        ${PLATE.map(c => `<div class="up-opt" role="group" aria-label="${esc(c.t)}"><p class="ns-cap"><i class="up-dot up-leg-${c.z}" aria-hidden="true"></i>${esc(c.t)}</p>
          <div class="up-opt-row">${c.items.map((it, j) => `<button type="button" class="up-pan" data-up-z="${c.z}" data-up-j="${j}" aria-pressed="false">${art(it.k)}<span class="up-pan-t"><span class="ns-cap">${esc(it.n)}</span>${badge(it.g, it.gl)}</span></button>`).join("")}</div></div>`).join("")}
        <p class="up-tip ns-cap" role="status" aria-live="polite" data-up-atip>Elige una opción de cada grupo y mira cómo se llena el plato.</p>
        ${s.note ? `<p class="up-week ns-cap">${ico("check")}<span><b>Esta semana</b>${R(s.note)}</span></p>` : ""}
      </div>` })
  };

  function html(slides) {
    const s = Object.fromEntries(slides.map(x => [x.id, x]));
    const n = id => slides.findIndex(x => x.id === id) + 1;
    const fmt = x => (window.academiaLabel ? window.academiaLabel.fmt(x) : "");
    const eyebrow = id => `<p class="ns-eyebrow"><span>${String(n(id)).padStart(2, "0")}</span>${esc(String(s[id].name || "").split(" · ").pop())}</p>`;
    return `<section class="lbl ns up" aria-roledescription="presentación" aria-label="Ultraprocesados" tabindex="-1">
      <div class="lbl-stage">
        ${slides.map(x => {
          const r = RENDER[x.id] ? RENDER[x.id](x) : { aside: x.note ? `<p class="ns-fine up-honest">${R(x.note)}</p>` : "" };
          return `<div class="lbl-slide ns-slide up-slide up-slide-${x.id}${r.cls ? " " + r.cls : ""}${r.fig ? "" : " up-solo"}" data-slide="${x.id}" role="group" aria-roledescription="diapositiva" aria-label="${n(x.id)} de ${slides.length}"${fmt(x)}>
            <div class="lbl-copy">${eyebrow(x.id)}<h2 class="lbl-h">${R(x.title)}</h2>${para(x.text)}${r.aside || ""}</div>
            ${r.fig ? `<figure class="lbl-fig">${r.fig}</figure>` : ""}</div>`;
        }).join("")}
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
    const $ = q => root.querySelector(q), $$ = q => [...root.querySelectorAll(q)];
    const G = window.gsap, calm = () => !G || matchMedia("(prefers-reduced-motion: reduce)").matches;
    /* curvas comunes (movimiento.js): «settle» asienta con un rebote mínimo, sin muelles exagerados */
    const MO = window.academiaMotion, EZ = MO ? MO.ease : { out: "power3.out", settle: "back.out(1.3)" };
    const timers = new Set();
    const later = (fn, ms) => { const t = setTimeout(() => { timers.delete(t); fn(); }, ms); timers.add(t); };
    const clearTimers = () => { timers.forEach(clearTimeout); timers.clear(); };
    const pop = (el, from = { y: 8, autoAlpha: 0 }, o = {}) => { if (el && !calm()) G.fromTo(el, from, { y: 0, x: 0, scale: 1, autoAlpha: 1, duration: .4, ease: EZ.out, clearProps: "transform,opacity,visibility", ...o }); };
    const stagger = (els, o = {}) => { if (!calm() && els.length) G.from(els, { y: 12, autoAlpha: 0, duration: .5, stagger: .06, delay: .2, ease: EZ.out, clearProps: "transform,opacity,visibility", ...o }); };

    /* 1 y 2 · entradas */
    const enterQue = () => stagger($$(".up-shelf li"), { y: -12 });
    const enterNova = () => stagger($$(".up-step"));

    /* 3 · pestañas */
    const bombo = $("[data-up-bombo]");
    function tab(t) {
      if (!bombo) return;
      bombo.dataset.on = t;
      $$("[data-up-tab]").forEach(b => b.setAttribute("aria-pressed", b.dataset.upTab === String(t)));
      $$("[data-up-pane]").forEach(p => { p.hidden = p.dataset.upPane !== String(t); p.classList.remove("drawn"); });
      const pane = $(`[data-up-pane="${t}"]`);
      pop(pane, { y: 8, autoAlpha: 0 }, { duration: .35 });
      if (calm()) pane.classList.add("drawn"); else later(() => pane.classList.add("drawn"), 90);
    }

    /* 4 · dos grupos: las tarjetas entran en cascada */
    const enterElige = () => stagger($$(".up-grp-items li"), { stagger: .05 });

    /* 6 · el plato de Harvard */
    const ali = $("[data-up-aliado]"), pick = {};
    /* pick[z] = índices elegidos en esa zona: varios en verduras (multi), uno en el resto */
    function paintPlate(z) {
      const plate = $("[data-up-plate]"); if (!plate) return;
      PLATE.forEach(c => {
        const sel = pick[c.z] || [], its = sel.map(j => c.items[j]), zone = plate.querySelector(`[data-zone="${c.z}"]`);
        zone.classList.toggle("on", its.length > 0);
        zone.querySelectorAll(".up-fill").forEach(f => f.classList.toggle("on", its.some(it => it.fill === f.dataset.fill)));
        $(`[data-up-pick="${c.z}"]`).textContent = its.length ? its.map(i => i.n).join(", ") : "Sin elegir";
        $$(`[data-up-z="${c.z}"]`).forEach(b => b.setAttribute("aria-pressed", sel.includes(+b.dataset.upJ)));
      });
      const chosen = PLATE.flatMap(c => (pick[c.z] || []).map(j => c.items[j]));
      plate.setAttribute("aria-label", chosen.length ? "Plato con " + chosen.map(i => i.n.toLowerCase()).join(", ") : "Plato vacío");
      const tip = $("[data-up-atip]");
      if (z === undefined) { tip.textContent = "Elige una opción de cada grupo. En verduras puedes combinar varias."; return; }
      const its = (pick[z] || []).map(j => PLATE.find(c => c.z === z).items[j]);
      const full = PLATE.every(c => (pick[c.z] || []).length > 0);
      tip.innerHTML = its.map(it => `<b>${esc(it.n)}:</b> ${esc(it.tip)}`).join(" ") + (its.length ? " " : "") + (full ? "<b>Plato completo.</b> Fíjate en cuántas piezas no son ultraprocesadas." : "");
      pop(tip, { y: 4, autoAlpha: 0 });
    }
    function choose(z, j) {
      const c = PLATE.find(x => x.z === z), cur = pick[z] || [];
      let next;
      if (cur.includes(j)) next = cur.filter(x => x !== j);
      else next = c.multi ? [...cur, j] : [j];
      if (next.length) pick[z] = next; else delete pick[z];
      paintPlate(z);
    }
    function enterAli() { if (!ali) return; Object.keys(pick).forEach(k => delete pick[k]); paintPlate(); stagger($$(".up-pan"), { stagger: .04 }); }

    /* ---------- eventos ---------- */
    const ENTER = { que: enterQue, nova: enterNova, bombo: () => tab(0), elige: enterElige, aliado: enterAli };
    const mo = new MutationObserver(ms => ms.forEach(m => { if (m.oldValue !== null && !m.target.hidden) { clearTimers(); (ENTER[m.target.dataset.slide] || (() => {}))(); } }));
    $$(".lbl-slide").forEach(sl => mo.observe(sl, { attributes: true, attributeFilter: ["hidden"], attributeOldValue: true }));
    const onClick = e => {
      const t = e.target.closest("button"); if (!t || !root.contains(t)) return;
      const d = t.dataset;
      if (d.upTab !== undefined) { if (bombo.dataset.on !== d.upTab) { clearTimers(); tab(+d.upTab); } }
      else if (d.upZ) choose(d.upZ, +d.upJ);
    };
    root.addEventListener("click", onClick);
    /* la primera visualización se anima cuando la presentación aparece en pantalla */
    (base.whenSeen || (f => f()))(() => { const first = $$(".lbl-slide").find(x => !x.hidden); if (first && ENTER[first.dataset.slide]) ENTER[first.dataset.slide](); });

    return { go: base.go, dispose() { clearTimers(); mo.disconnect(); root.removeEventListener("click", onClick); base.dispose(); } };
  }

  window.academiaUltra = { html, mount, art };
})();
