/* Dibujos animados del recurso de proteínas (proteina.js). Todo es decorativo (aria-hidden) y no lleva datos.
   El movimiento está en proteina.css: como las diapositivas ocultas usan display:none, cada animación vuelve a empezar al entrar. */
(() => {
  const svg = (cls, box, body) => `<svg class="pr-art ${cls}" viewBox="${box}" aria-hidden="true" focusable="false">${body}</svg>`;

  /* 1 · libreta y lápiz: se apunta lo que entra y lo que sale */
  const WRITE = [
    { y: 62, d: "M54 62q6-9 12 0t12 0 12 0 12 0 12 0 12 0 12 0" },
    { y: 84, d: "M54 84q6-8 12 0t12 0 12 0 12 0 12 0" },
    { y: 118, d: "M54 118q6-9 12 0t12 0 12 0 12 0 12 0 12 0" },
    { y: 140, d: "M54 140q6-8 12 0t12 0 12 0 12 0" }
  ];
  const note = svg("pr-note-art", "0 0 220 170", `
    <rect x="30" y="14" width="150" height="148" rx="10" class="a-shadow"/>
    <rect x="26" y="8" width="150" height="148" rx="10" class="a-paper"/>
    ${[28, 52, 76, 100, 124, 148].map(y => `<path d="M18 ${y}h18" class="a-ring"/>`).join("")}
    <text x="54" y="38" class="a-hand a-in">Entra</text><text x="54" y="100" class="a-hand a-out">Sale</text>
    ${WRITE.map((l, i) => `<path d="M46 ${l.y + 6}h116" class="a-rule"/><path d="${l.d}" class="a-ink" pathLength="1" style="--i:${i}"/>`).join("")}
    <g class="a-pencil"><g transform="rotate(38)">
      <path d="M0 0l-6-13h12z" class="a-wood"/><path d="M0 0l-2.2-4.8h4.4z" class="a-lead"/>
      <rect x="-6" y="-70" width="12" height="57" class="a-pbody"/><rect x="-6" y="-77" width="12" height="7" class="a-metal"/>
      <rect x="-6" y="-86" width="12" height="9" rx="3" class="a-rubber"/></g></g>`);

  /* monigote blanco, como un maniquí (diapositivas 4 y 8) */
  const Q = "M-9-14c0-7 5-11 11-11s11 4 11 10c0 8-10 8-10 16M3 12v.5";
  const qm = (x, y, c, i, r = 0, s = 1) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${s})"><g class="a-qm" style="--i:${i}"><path d="${Q}" class="a-qm-edge"/><path d="${Q}" style="stroke:${c}" class="a-qm-face"/></g></g>`;

  /* 4 · monigote científico pensando: bata, gafas, lupa sobre los puntos y un matraz */
  const think = svg("pr-think-art", "0 0 260 190", `
    <ellipse cx="112" cy="178" rx="96" ry="7" class="a-shadow"/>
    <g class="a-bubble">
      <circle cx="150" cy="58" r="4" class="a-paper"/><circle cx="164" cy="46" r="6" class="a-paper"/>
      <rect x="166" y="4" width="88" height="52" rx="24" class="a-paper"/>
      ${[[184, 34], [196, 22], [204, 38], [215, 28], [222, 18], [234, 36]].map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="3.6" class="a-datum" style="--i:${i};--dx:${(210 - x) * .7}px;--dy:${(30 - y) * .7}px"/>`).join("")}
    </g>
    <path d="M92 172V142h14v30M118 172V142h14v30" class="a-limb"/>
    <path d="M82 146l8-58q22-12 44 0l8 58z" class="a-coat"/>
    <path d="M112 90v55M104 88l8 16 8-16" class="a-seam"/>
    <g class="a-head"><circle cx="112" cy="58" r="27" class="a-man"/>
      <g class="a-specs"><circle cx="103" cy="56" r="7"/><circle cx="123" cy="56" r="7"/><path d="M110 56h6"/></g>
      <path d="M106 72h12" class="a-specs"/></g>
    <path d="M132 100l18 28-28-16 2-24" class="a-limb a-thinkarm"/>
    <path d="M92 100l-22 22-18-8" class="a-limb"/>
    <g class="a-lens"><path d="M44 108l14 14" class="a-handle"/><circle cx="34" cy="98" r="18" class="a-glass"/><path d="M24 92q4-8 13-8" class="a-glint"/></g>
    <g transform="translate(176 112)">
      <path d="M20 0h18M23 0v20L4 60q-3 6 4 6h42q7 0 4-6L35 20V0" class="a-flask"/>
      <path d="M13 42h32l9 19q1 3-3 3H7q-4 0-3-3z" class="a-liquid"/>
      ${[[22, 52, 3], [33, 56, 2.4], [28, 48, 2]].map(([x, y, r], i) => `<circle cx="${x}" cy="${y}" r="${r}" class="a-bub" style="--i:${i}"/>`).join("")}
    </g>`);

  /* 6 · energía: a la izquierda arde combustible; a la derecha se levanta una pared */
  const BRICKS = [[0, 0], [1, 0], [2, 0], [0, 1], [1, 1], [2, 1], [0, 2], [1, 2], [2, 2], [0, 3], [1, 3], [2, 3]];
  const flame = svg("pr-energy-art", "0 0 260 140", `
    <ellipse cx="62" cy="128" rx="48" ry="6" class="a-shadow"/><ellipse cx="190" cy="128" rx="56" ry="6" class="a-shadow"/>
    <path d="M32 124l60-12M32 112l60 12" class="a-log"/>
    <g class="a-fire"><g class="a-flick">
      <path d="M62 28c6 22 32 32 32 58a32 28 0 0 1-64 0c0-15 8-24 15-31 1 10 6 15 11 17-2-18 1-31 6-44z" class="a-flame"/>
      <path d="M62 70c3 10 14 15 14 27a14 14 0 0 1-28 0c0-7 4-12 7-15 1 4 3 6 5 7 0-7 0-12 2-19z" class="a-core"/></g></g>
    ${[[50, 40], [76, 34], [64, 22]].map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="2.4" class="a-spark" style="--i:${i}"/>`).join("")}
    ${BRICKS.map(([c, r], i) => `<rect x="${142 + c * 34 + (r % 2 ? 6 : 0)}" y="${108 - r * 18}" width="31" height="15" rx="3" class="a-brick" style="--i:${i}"/>`).join("")}`);

  /* 7 · carril sobre la línea de los botones: una persona hace pesas y otra cruza corriendo y sale de la diapositiva */
  const lifter = svg("pr-lifter", "0 0 100 110", `
    <ellipse cx="50" cy="104" rx="30" ry="4" class="a-shadow"/>
    <path d="M42 66l-10 18 2 18M58 66l10 18-2 18" class="a-limb"/>
    <path d="M50 40v28" class="a-torso"/>
    <circle cx="50" cy="29" r="10" class="a-man"/>
    <g class="a-press"><path d="M50 44l-18 8 -4-20M50 44l18 8 4-20" class="a-limb a-arms"/>
      <path d="M8 32h84" class="a-barbell"/>
      <rect x="10" y="18" width="7" height="28" rx="2.5" class="a-plate"/><rect x="83" y="18" width="7" height="28" rx="2.5" class="a-plate"/>
      <rect x="3" y="23" width="6" height="18" rx="2" class="a-plate"/><rect x="91" y="23" width="6" height="18" rx="2" class="a-plate"/></g>`);
  const limb = (cls, x, y, a, b) => `<g transform="translate(${x} ${y})"><g class="${cls} a-up"><path d="${a}" class="a-limb"/><g transform="translate(${b.x} ${b.y})"><g class="${cls}-low"><path d="${b.d}" class="a-limb"/></g></g></g></g>`;
  const leg = cls => limb(cls, 40, 62, "M0 0v19", { x: 0, y: 19, d: "M0 0v20h7" });
  const arm = cls => limb(cls, 46, 36, "M0 0v15", { x: 0, y: 15, d: "M0 0l1 14" });
  const runner = svg("pr-runner", "0 0 90 110", `
    <g class="a-bob">${arm("a-arm2")}${leg("a-leg2")}
      <path d="M48 34L40 62" class="a-torso"/><circle cx="53" cy="20" r="10" class="a-man"/>
      <path d="M44 16q9-5 18 0" class="a-band"/>
      ${leg("a-leg1")}${arm("a-arm1")}</g>`);
  const lane = `<div class="pr-lane" aria-hidden="true" hidden>${lifter}<div class="pr-run">${runner}</div></div>`;

  /* 8 · monigote sentado, abrazado a las rodillas, rodeado de interrogaciones de colores (sin violeta) */
  const sit = svg("pr-sit-art", "0 0 260 210", `
    <ellipse cx="130" cy="160" rx="52" ry="8" class="a-shadow"/>
    ${qm(72, 62, "#D9453D", 0, -14)}${qm(196, 58, "#3566C9", 1, 14)}
    <g class="a-sit">
      <path d="M140 88q-6 28-14 54l24 12" class="a-body3"/>
      <path d="M142 150l-32-42-14 46" class="a-leg3"/>
      <path d="M96 154h-14" class="a-leg3"/>
      <g class="a-nod"><circle cx="134" cy="56" r="24" class="a-man3"/></g>
      <path d="M138 94l-18 30-22-4" class="a-arm3"/>
    </g>
    ${qm(36, 116, "#E2A316", 2, -20)}${qm(228, 112, "#E8791F", 3, 20)}
    ${qm(54, 178, "var(--accent)", 4, -8, .9)}${qm(132, 186, "#22A95B", 5, 0, .9)}${qm(208, 176, "#D9453D", 6, 10, .9)}`);

  /* 9 · el hallazgo: 0,8 g por kilo, encendido */
  const found = (value, unit) => `<div class="pr-eureka" aria-hidden="true">
    <span class="pr-halo"></span><span class="pr-rays"></span>
    ${[[14, 22], [84, 16], [8, 70], [90, 66], [30, 8], [70, 88]].map(([x, y], i) => `<i class="pr-star" style="left:${x}%;top:${y}%;--i:${i}"></i>`).join("")}
    <b class="pr-eu-num">${value}</b><span class="pr-eu-unit">${unit}</span></div>`;

  window.academiaProteArte = { note, think, flame, lane, sit, found };
})();
