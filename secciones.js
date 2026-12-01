/* Pantallas de Recursos, Plan y Recetas. Usan shell(), setView() y bindCommon() de app.js.
   Los datos vienen de contenido.js. */

const fmt = (s) => esc(s).replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>");

const HEART = (on) =>
  `<svg viewBox="0 0 24 24" aria-hidden="true" class="heart ${on ? "on" : ""}"><path d="M12 20s-7-4.6-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.4-7 10-7 10z"/></svg>`;

/* ---------- entrada desde el inicio ---------- */

function homeTiles() {
  const sem = store.get("semana", 1);
  return `
    <nav class="tiles" aria-label="Tu espacio">
      <a class="tile t-a" href="#/plan/${sem}">
        <svg viewBox="0 0 24 24" aria-hidden="true">${ICONS.plan}</svg>
        <strong>Tu plan</strong><span>Semana ${sem}</span>
      </a>
      <a class="tile t-b" href="#/recetas">
        <svg viewBox="0 0 24 24" aria-hidden="true">${ICONS.receta}</svg>
        <strong>Recetas</strong><span>${RECETAS.length} para empezar</span>
      </a>
      <a class="tile t-c" href="#/recursos">
        <svg viewBox="0 0 24 24" aria-hidden="true">${ICONS.guia}</svg>
        <strong>Guías</strong><span>${GUIAS.length} para entender el porqué</span>
      </a>
    </nav>`;
}

/* ---------- Recursos ---------- */

function renderResources(profile) {
  const cards = GUIAS.map((g) => `
    <a class="guide-card tone-${g.tono}" href="#/recurso/${g.id}">
      <span class="guide-mark" aria-hidden="true"></span>
      <h2>${esc(g.titulo)}</h2>
      <p>${esc(g.resumen)}</p>
      <span class="meta">${g.minutos} min de lectura</span>
    </a>`).join("");

  setView(shell({
    profile, active: "recursos", title: "Guías",
    body: `
      <section class="intro">
        <h1>Entender para decidir</h1>
        <p class="msg">No te doy normas sin explicarte de dónde salen. Cada guía cuenta qué dice la evidencia y cuáles son sus límites.</p>
      </section>
      <div class="guide-grid">${cards}</div>
      <p class="muted small">Más contenido en Instagram: <strong>${esc(cfg.INSTAGRAM || "informate.nutrición")}</strong></p>`,
  }));
  bindCommon();
}

function blockHtml(b) {
  switch (b.t) {
    case "h": return `<h2 class="g-h">${fmt(b.x)}</h2>`;
    case "p": return `<p>${fmt(b.x)}</p>`;
    case "ul": return `<ul class="g-list">${b.x.map((i) => `<li>${fmt(i)}</li>`).join("")}</ul>`;
    case "tip": return `<aside class="tip"><strong>${esc(b.title)}</strong><p>${fmt(b.x)}</p></aside>`;
    case "table": return `
      <div class="table-wrap"><table>
        <thead><tr>${b.head.map((h) => `<th scope="col">${esc(h)}</th>`).join("")}</tr></thead>
        <tbody>${b.rows.map((r) => `<tr><th scope="row">${fmt(r[0])}</th>${r.slice(1).map((c) => `<td>${fmt(c)}</td>`).join("")}</tr>`).join("")}</tbody>
      </table></div>`;
    case "calc": return `
      <form class="calc" id="calc">
        <h3>Calcula tu orientación</h3>
        <div class="calc-row">
          <label>Tu peso (kg) <input type="number" inputmode="decimal" name="kg" min="30" max="250" placeholder="70"></label>
          <label>Situación
            <select name="perfil">
              <option value="0.8,0.8">Adulto con poca actividad</option>
              <option value="1.0,1.2">Persona mayor</option>
              <option value="1.4,2.0">Entreno fuerza o resistencia</option>
            </select>
          </label>
        </div>
        <p class="calc-out" aria-live="polite">Escribe tu peso para ver el rango.</p>
        <p class="muted small">Es solo orientativo. Tu cifra real la fijamos contigo.</p>
      </form>`;
    default: return "";
  }
}

function renderGuide(id, profile) {
  const i = GUIAS.findIndex((g) => g.id === id);
  const g = GUIAS[i];
  if (!g) { go("#/recursos"); return; }
  const next = GUIAS[(i + 1) % GUIAS.length];

  setView(shell({
    profile, active: "recursos", title: "",
    body: `
      <a class="back" href="#/recursos">← Todas las guías</a>
      <article class="guide tone-${g.tono}">
        <header>
          <span class="meta">${g.minutos} min de lectura</span>
          <h1>${esc(g.titulo)}</h1>
          <p class="lead">${fmt(g.entrada)}</p>
        </header>
        ${g.bloques.map(blockHtml).join("")}
        ${g.fuentes?.length ? `
          <details class="sources"><summary>Fuentes</summary>
            <ul>${g.fuentes.map((f) => `<li>${esc(f)}</li>`).join("")}</ul>
          </details>` : ""}
      </article>
      <a class="btn" href="#/recurso/${next.id}">Siguiente: ${esc(next.titulo)}</a>`,
  }));
  bindCommon();

  const form = $("#calc");
  if (form) {
    const update = () => {
      const kg = parseFloat(form.kg.value);
      const out = $(".calc-out", form);
      if (!kg || kg < 30 || kg > 250) { out.textContent = "Escribe tu peso para ver el rango."; return; }
      const [lo, hi] = form.perfil.value.split(",").map(Number);
      const a = Math.round(kg * lo), b = Math.round(kg * hi);
      out.innerHTML = a === b
        ? `Mínimo orientativo: <strong>${a} g</strong> de proteína al día.`
        : `Rango orientativo: <strong>${a} – ${b} g</strong> de proteína al día.`;
    };
    form.addEventListener("input", update);
    form.addEventListener("submit", (e) => e.preventDefault());
  }
}

/* ---------- Plan ---------- */

function renderPlan(profile, n) {
  const idx = Math.min(Math.max(parseInt(n, 10) || store.get("semana", 1), 1), PLAN.length);
  store.set("semana", idx);
  const w = PLAN[idx - 1];
  const keyC = `compra-${idx}`;
  const keyM = `metas-${idx}`;
  const checkedC = new Set(store.get(keyC, []));
  const checkedM = new Set(store.get(keyM, []));
  const totalC = w.compra.reduce((n2, s) => n2 + s.i.length, 0);

  const tabs = PLAN.map((p) =>
    `<a href="#/plan/${p.n}" class="${p.n === idx ? "on" : ""}"${p.n === idx ? ' aria-current="page"' : ""}>Semana ${p.n}</a>`).join("");

  const menu = w.dias.map(([d, comida, cena]) => `
    <li><h3>${d}</h3>
      <p><span class="slot">Comida</span> ${esc(comida)}</p>
      <p><span class="slot">Cena</span> ${esc(cena)}</p>
    </li>`).join("");

  const compra = w.compra.map((s, si) => `
    <fieldset class="shop-group"><legend>${esc(s.g)}</legend>
      ${s.i.map((it, ii) => {
        const k = `${si}-${ii}`;
        return `<label class="check-item"><input type="checkbox" data-k="${k}" ${checkedC.has(k) ? "checked" : ""}><span>${esc(it)}</span></label>`;
      }).join("")}
    </fieldset>`).join("");

  setView(shell({
    profile, active: "plan", title: "Tu plan",
    body: `
      <nav class="tabs" aria-label="Semanas">${tabs}</nav>
      <section class="intro">
        <h1>Semana ${idx}: ${esc(w.titulo)}</h1>
        <p class="msg">${esc(w.lema)}</p>
      </section>

      <section class="card habit">
        <h2>El hábito de la semana</h2>
        <p class="habit-text"><span>${esc(w.habito)}</span></p>
      </section>

      <section class="card">
        <h2>Tus metas</h2>
        ${w.metas.map((m, i) => `
          <label class="check-item"><input type="checkbox" data-m="${i}" ${checkedM.has(String(i)) ? "checked" : ""}><span>${esc(m)}</span></label>`).join("")}
      </section>

      <section class="card">
        <h2>Desayunos para elegir</h2>
        <ul class="plain">${w.desayunos.map((d) => `<li>${esc(d)}</li>`).join("")}</ul>
      </section>

      <section class="card">
        <h2>Menú de la semana</h2>
        <ol class="menu">${menu}</ol>
      </section>

      <section class="card">
        <div class="row between"><h2>Lista de la compra</h2><span class="count" id="shop-count">${checkedC.size} de ${totalC}</span></div>
        ${compra}
        <button class="btn small" id="shop-reset" type="button">Desmarcar todo</button>
      </section>

      <p class="notice">Este es un plan base para ir cogiendo ritmo. Tu plan individual lo ajustamos juntos según tus objetivos, gustos y horarios.</p>`,
  }));
  bindCommon();

  const count = () => { $("#shop-count").textContent = `${store.get(keyC, []).length} de ${totalC}`; };
  $$("input[data-k]").forEach((cb) => cb.addEventListener("change", () => {
    const s = new Set(store.get(keyC, []));
    cb.checked ? s.add(cb.dataset.k) : s.delete(cb.dataset.k);
    store.set(keyC, [...s]); count();
  }));
  $$("input[data-m]").forEach((cb) => cb.addEventListener("change", () => {
    const s = new Set(store.get(keyM, []));
    cb.checked ? s.add(cb.dataset.m) : s.delete(cb.dataset.m);
    store.set(keyM, [...s]);
  }));
  $("#shop-reset").onclick = () => {
    store.set(keyC, []);
    $$("input[data-k]").forEach((cb) => { cb.checked = false; });
    count();
  };
}

/* ---------- Recetas ---------- */

let recetaFiltro = "Todas";

function renderRecipes(profile) {
  const favs = new Set(store.get("favoritas", []));
  const filtros = ["Todas", "Desayuno", "Comida", "Cena", "Favoritas"];

  const draw = () => {
    const list = RECETAS.filter((r) =>
      recetaFiltro === "Todas" ? true : recetaFiltro === "Favoritas" ? favs.has(r.id) : r.tipo === recetaFiltro);
    $("#recipe-list").innerHTML = list.map((r) => `
      <a class="recipe-card" href="#/receta/${r.id}">
        <span class="tag">${esc(r.tipo)}</span>
        <h2>${esc(r.nombre)}</h2>
        <p class="meta">${r.min} min · ${r.prot} de proteína por ración</p>
        ${favs.has(r.id) ? HEART(true) : ""}
      </a>`).join("") ||
      `<p class="card muted">${recetaFiltro === "Favoritas" ? "Aún no has marcado ninguna. Abre una receta y pulsa el corazón." : "No hay recetas en esta categoría todavía."}</p>`;
    $$("#chips button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.f === recetaFiltro)));
  };

  setView(shell({
    profile, active: "recetas", title: "Recetas",
    body: `
      <section class="intro">
        <h1>Para cocinar sin complicarte</h1>
        <p class="msg">Platos sencillos con ingredientes de cualquier súper. Los gramos de proteína son aproximados.</p>
      </section>
      <div class="chips" id="chips" role="group" aria-label="Filtrar por tipo">
        ${filtros.map((f) => `<button type="button" data-f="${f}">${f === "Favoritas" ? "♥ " : ""}${f}</button>`).join("")}
      </div>
      <div class="recipe-grid" id="recipe-list"></div>`,
  }));
  bindCommon();
  $$("#chips button").forEach((b) => { b.onclick = () => { recetaFiltro = b.dataset.f; draw(); }; });
  draw();
}

function renderRecipe(id, profile) {
  const r = RECETAS.find((x) => x.id === id);
  if (!r) { go("#/recetas"); return; }
  let favs = new Set(store.get("favoritas", []));

  setView(shell({
    profile, active: "recetas", title: "",
    body: `
      <a class="back" href="#/recetas">← Todas las recetas</a>
      <article class="guide recipe">
        <header>
          <span class="tag">${esc(r.tipo)}</span>
          <h1>${esc(r.nombre)}</h1>
          <p class="meta">${r.min} min · ${r.raciones} ${r.raciones === 1 ? "ración" : "raciones"} · ${r.prot} de proteína por ración</p>
          <button class="btn small fav" id="fav" type="button" aria-pressed="${favs.has(r.id)}">
            ${HEART(favs.has(r.id))}<span>${favs.has(r.id) ? "En tus favoritas" : "Guardar en favoritas"}</span>
          </button>
        </header>
        <h2 class="g-h">Ingredientes</h2>
        <ul class="g-list ing">${r.ing.map((i) => `<li>${esc(i)}</li>`).join("")}</ul>
        <h2 class="g-h">Paso a paso</h2>
        <ol class="steps">${r.pasos.map((p) => `<li>${esc(p)}</li>`).join("")}</ol>
        <aside class="tip"><strong>Por qué me gusta</strong><p>${fmt(r.nota)}</p></aside>
      </article>`,
  }));
  bindCommon();

  $("#fav").onclick = () => {
    favs = new Set(store.get("favoritas", []));
    favs.has(r.id) ? favs.delete(r.id) : favs.add(r.id);
    store.set("favoritas", [...favs]);
    const on = favs.has(r.id);
    $("#fav").setAttribute("aria-pressed", String(on));
    $("#fav").innerHTML = `${HEART(on)}<span>${on ? "En tus favoritas" : "Guardar en favoritas"}</span>`;
  };
}
