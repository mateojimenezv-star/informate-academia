const cfg = window.APP_CONFIG;
const sb = window.supabase.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_ANON_KEY);
const app = document.getElementById("app");
const OFFLINE_CACHE = "offline-docs";
const DOC_FIELDS = "id,title,kind,position,storage_path,url,folders(id,name,position)";
const KIND_LABEL = { pdf: "PDF", image: "Imagen", video: "Vídeo", link: "Enlace" };
const ADMIN_TABS = [
  ["documentos", "Documentos"],
  ["pacientes", "Pacientes"],
  ["grupos", "Grupos"],
  ["codigos", "Códigos"],
  ["avisos", "Avisos"],
];

let recoveryMode = location.hash.includes("type=recovery");
let blobUrl = null;

/* ---------- utilidades ---------- */

const $ = (s, root = document) => root.querySelector(s);
const $$ = (s, root = document) => [...root.querySelectorAll(s)];
const esc = (s) =>
  String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

const store = {
  get(k, fallback) {
    try { return JSON.parse(localStorage.getItem(k)) ?? fallback; } catch { return fallback; }
  },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} },
  remove(k) { try { localStorage.removeItem(k); } catch {} },
};

function toast(msg) {
  const t = document.createElement("div");
  t.className = "toast";
  t.textContent = msg;
  document.body.appendChild(t);
  setTimeout(() => t.remove(), 3500);
}

function go(hash) {
  if (location.hash === hash) route();
  else location.hash = hash;
}

function applyTheme() {
  const saved = store.get("tema", null);
  if (saved) document.documentElement.dataset.theme = saved;
}

function toggleTheme() {
  const current = document.documentElement.dataset.theme
    || (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
  const next = current === "dark" ? "light" : "dark";
  document.documentElement.dataset.theme = next;
  store.set("tema", next);
}

function bindCommon() {
  const t = $("#theme");
  if (t) t.onclick = toggleTheme;
}

function setView(html) {
  app.innerHTML = html;
}

async function moveItem(table, items, id, dir) {
  const i = items.findIndex((x) => x.id === id);
  const j = i + dir;
  if (i < 0 || j < 0 || j >= items.length) return;
  const ordered = [...items];
  [ordered[i], ordered[j]] = [ordered[j], ordered[i]];
  await Promise.all(ordered.map((x, k) => sb.from(table).update({ position: k }).eq("id", x.id)));
  route();
}

/* ---------- sesión y perfil ---------- */

async function getProfile() {
  if (!navigator.onLine) return store.get("perfil", null);
  const { data: { user } } = await sb.auth.getUser();
  if (!user) return null;
  const { data } = await sb.from("profiles").select("*").eq("id", user.id).maybeSingle();
  if (data) store.set("perfil", data);
  return data;
}

async function logout(deleted = false) {
  await sb.auth.signOut();
  await caches.delete(OFFLINE_CACHE).catch(() => {});
  store.remove("listado");
  store.remove("perfil");
  if (blobUrl) { URL.revokeObjectURL(blobUrl); blobUrl = null; }
  toast(deleted ? "Tu cuenta se ha eliminado" : "Sesión cerrada");
  go("#/login");
}

/* ---------- pantallas de acceso ---------- */

const ICONS = {
  plan: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  receta: '<path d="M4 11h16v3a6 6 0 0 1-6 6h-4a6 6 0 0 1-6-6z"/><path d="M2 11h20M9 7c0-1.5 1-2 1-3.5M14 7c0-1.5 1-2 1-3.5"/>',
  guia: '<path d="M4 4.5A2.5 2.5 0 0 1 6.5 2H20v17H6.5A2.5 2.5 0 0 0 4 21.5z"/><path d="M4 21.5V4.5M9 7h7"/>',
  compra: '<path d="M4 9h16l-1.5 10a2 2 0 0 1-2 1.7h-9a2 2 0 0 1-2-1.7z"/><path d="M8 9l3-6M16 9l-3-6"/>',
  otro: '<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
  inicio: '<path d="M4 11l8-7 8 7v9a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z"/>',
  perfil: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.5-6 8-6s8 2 8 6"/>',
  panel: '<rect x="3" y="3" width="7" height="9" rx="1"/><rect x="14" y="3" width="7" height="5" rx="1"/><rect x="14" y="12" width="7" height="9" rx="1"/><rect x="3" y="16" width="7" height="5" rx="1"/>',
};
const TICK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12l5 5 9-10"/></svg>';
const MOON = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg>';

function folderIcon(name) {
  const n = String(name || "").toLowerCase();
  const key = /plan|semana|men[uú]/.test(n) ? "plan"
    : /receta|cocin/.test(n) ? "receta"
    : /gu[ií]a|manual|lectura/.test(n) ? "guia"
    : /compra|lista|super/.test(n) ? "compra"
    : "otro";
  return `<svg viewBox="0 0 24 24" aria-hidden="true">${ICONS[key]}</svg>`;
}

const firstName = (p) => (p.full_name || "").trim().split(/\s+/)[0] || "";

function authLayout(title, body) {
  return `
    <section class="auth-simple">
      <div class="card">
        <img class="mini-avatar" src="assets/avatar.png" alt="">
        <h1>${esc(title)}</h1>
        ${body}
      </div>
    </section>`;
}

function renderLogin(msg = "") {
  setView(`
    <section class="login">
      <figure class="login-photo"><img src="assets/avatar.png" alt="${esc(cfg.NUTRI_NAME)}"></figure>
      <div class="login-intro">
        <p class="brand">${esc(cfg.APP_NAME)}</p>
        <h1 class="welcome">${esc(cfg.WELCOME)}</h1>
        <p class="muted">${esc(cfg.LEDE)}</p>
      </div>
      <form id="f-login" class="login-sheet">
        ${msg ? `<p class="alert">${esc(msg)}</p>` : ""}
        <label>Correo <input type="email" name="email" required autocomplete="email"></label>
        <label>Contraseña <input type="password" name="password" required autocomplete="current-password"></label>
        <button class="btn primary">Entrar</button>
        <div class="sheet-links">
          <a href="#/recuperar">He olvidado la contraseña</a>
          <a href="#/registro">Tengo un código de invitación</a>
        </div>
      </form>
    </section>`);

  $("#f-login").onsubmit = async (e) => {
    e.preventDefault();
    const f = new FormData(e.target);
    const { error } = await sb.auth.signInWithPassword({
      email: f.get("email").trim(),
      password: f.get("password"),
    });
    if (error) return toast("No hemos podido entrar. Revisa el correo y la contraseña.");
    go("#/");
  };
}

function renderRegister() {
  setView(authLayout("Crea tu cuenta", `
    <p class="muted">Necesitas el código de invitación que te ha dado tu nutricionista.</p>
    <form id="f-reg" class="stack">
      <label>Nombre <input name="name" required autocomplete="name"></label>
      <label>Correo <input type="email" name="email" required autocomplete="email"></label>
      <label>Contraseña (mínimo 8 caracteres)
        <input type="password" name="password" minlength="8" required autocomplete="new-password"></label>
      <label>Código de invitación <input name="code" required autocapitalize="characters" autocomplete="off"></label>
      <label class="check-label">
        <input type="checkbox" name="consent" required>
        <span>He leído y acepto la <a href="legal.html#privacidad" target="_blank">política de privacidad</a>
        y el <a href="legal.html#aviso" target="_blank">aviso legal</a>, y doy mi consentimiento para tratar mis datos de salud
        con la finalidad de prestarme el servicio de nutrición.</span>
      </label>
      <button class="btn primary">Crear cuenta</button>
    </form>
    <p class="links"><a href="#/login">Ya tengo cuenta</a></p>`));

  $("#f-reg").onsubmit = async (e) => {
    e.preventDefault();
    const f = new FormData(e.target);
    const btn = e.target.querySelector("button");
    btn.disabled = true;
    const { error } = await sb.auth.signUp({
      email: f.get("email").trim(),
      password: f.get("password"),
      options: {
        data: {
          full_name: f.get("name").trim(),
          invite_code: f.get("code").trim().toUpperCase(),
          consent: f.get("consent") ? "true" : "false",
        },
        emailRedirectTo: location.origin + location.pathname,
      },
    });
    btn.disabled = false;
    if (error) {
      return toast("No hemos podido crear tu cuenta. Revisa el código y que el correo no esté ya registrado.");
    }
    renderLogin("Te hemos enviado un correo para confirmar tu cuenta. Confírmalo y vuelve a entrar.");
  };
}

function renderRecover() {
  setView(authLayout("Recupera tu contraseña", `
    <p class="muted">Escribe tu correo y te enviaremos un enlace para elegir una contraseña nueva.</p>
    <form id="f-rec" class="stack">
      <label>Correo <input type="email" name="email" required autocomplete="email"></label>
      <button class="btn primary">Enviarme el enlace</button>
    </form>
    <p class="links"><a href="#/login">Volver</a></p>`));

  $("#f-rec").onsubmit = async (e) => {
    e.preventDefault();
    const email = new FormData(e.target).get("email").trim();
    await sb.auth.resetPasswordForEmail(email, { redirectTo: location.origin + location.pathname });
    renderLogin("Si ese correo está registrado, te llegará un enlace en unos minutos. Mira también el spam.");
  };
}

function renderReset() {
  setView(authLayout("Elige una contraseña nueva", `
    <form id="f-res" class="stack">
      <label>Contraseña nueva (mínimo 8 caracteres)
        <input type="password" name="password" minlength="8" required autocomplete="new-password"></label>
      <button class="btn primary">Guardar contraseña</button>
    </form>`));

  $("#f-res").onsubmit = async (e) => {
    e.preventDefault();
    const { error } = await sb.auth.updateUser({ password: new FormData(e.target).get("password") });
    if (error) return toast("No hemos podido cambiar la contraseña. Inténtalo de nuevo.");
    recoveryMode = false;
    toast("Contraseña cambiada");
    go("#/");
  };
}

/* ---------- shell (estructura de navegación) ---------- */

function shell({ profile, active, title, body, side = "" }) {
  const links = [
    ["#/", "Inicio", "inicio", "inicio"],
    [`#/plan/${store.get("semana", 1)}`, "Plan", "plan", "plan"],
    ["#/recetas", "Recetas", "recetas", "receta"],
    ["#/recursos", "Guías", "recursos", "guia"],
    ["#/perfil", "Perfil", "perfil", "perfil"],
    ...(profile.role === "admin" ? [["#/admin/documentos", "Panel", "admin", "panel"]] : []),
  ];
  const nav = links
    .map(([href, label, key, icon]) =>
      `<a href="${href}" class="${active === key ? "on" : ""}"${active === key ? ' aria-current="page"' : ""}>` +
      `<svg viewBox="0 0 24 24" aria-hidden="true">${ICONS[icon]}</svg><span>${label}</span></a>`)
    .join("");

  return `
    <div class="layout">
      <aside class="sidebar">
        <span class="brand">${esc(cfg.APP_NAME)}</span>
        <nav>${nav}</nav>
      </aside>
      <div class="main">
        <header class="topbar">
          ${title ? `<h1 class="page-title">${esc(title)}</h1>` : `<span class="brand">${esc(cfg.APP_NAME)}</span>`}
          <button class="icon-btn" id="theme" aria-label="Cambiar entre modo claro y oscuro">${MOON}</button>
        </header>
        <div class="content ${side ? "" : "single"}">
          <div class="col">${body}</div>
          ${side ? `<aside class="side">${side}</aside>` : ""}
        </div>
      </div>
      <nav class="bottom-nav" aria-label="Principal">${nav}</nav>
    </div>`;
}

/* ---------- paciente: inicio ---------- */

async function renderHome(profile) {
  const [dRes, vRes, nRes] = await Promise.all([
    sb.from("documents").select(DOC_FIELDS).order("position"),
    sb.from("document_views").select("document_id").eq("user_id", profile.id),
    sb.from("announcements").select("*").order("created_at", { ascending: false }).limit(5),
  ]);

  let docs;
  if (dRes.error) docs = store.get("listado", []);
  else { docs = dRes.data || []; store.set("listado", docs); }

  const viewed = new Set((vRes.data || []).map((v) => v.document_id));
  const news = nRes.data || [];
  const total = docs.length;
  const done = docs.filter((d) => viewed.has(d.id)).length;
  const pct = total ? Math.round((done * 100) / total) : 0;
  const next = docs.find((d) => !viewed.has(d.id)) || docs[0];
  const recent = store.get("recien", null);
  store.remove("recien");

  const folders = new Map();
  const sorted = [...docs].sort(
    (a, b) => (a.folders?.position ?? 0) - (b.folders?.position ?? 0) || a.position - b.position
  );
  for (const d of sorted) {
    const key = d.folders?.id || "sin-carpeta";
    if (!folders.has(key)) folders.set(key, { name: d.folders?.name || "Documentos", docs: [] });
    folders.get(key).docs.push(d);
  }

  const name = firstName(profile);
  let msg;
  if (!total) msg = "Tu nutricionista aún no te ha asignado documentos. Cuando lo haga, aparecerán aquí.";
  else if (done === 0) msg = "Aún no has abierto ningún documento. Empieza por el primero.";
  else if (done < total) msg = `Ya llevas ${done} de ${total}. Lo siguiente es «${next.title}».`;
  else msg = "Lo has visto todo. Puedes volver a cualquier documento cuando quieras repasar.";

  const modules = [...folders.values()]
    .map((f) => `
      <details class="module" open>
        <summary>
          ${folderIcon(f.name)}
          <h2>${esc(f.name)}</h2>
          <span class="count">${f.docs.filter((d) => viewed.has(d.id)).length} de ${f.docs.length}</span>
        </summary>
        <ul class="docs">
          ${f.docs.map((d) => `
            <li class="${viewed.has(d.id) ? "seen" : ""} ${d.id === recent ? "just-seen" : ""}">
              <a href="#/doc/${d.id}">
                <span class="tick">${viewed.has(d.id) ? TICK : ""}</span>
                <span class="doc-title">${esc(d.title)}</span>
                <span class="kind">${KIND_LABEL[d.kind] || ""}</span>
              </a>
            </li>`).join("")}
        </ul>
      </details>`)
    .join("");

  const body = `
    ${dRes.error ? '<p class="notice">Sin conexión: te enseño lo último que guardamos en este dispositivo.</p>' : ""}
    <section class="hello">
      <h1>${name ? `Hola, ${esc(name)}` : "Hola"}</h1>
      <p class="msg">${esc(msg)}</p>
      ${total ? `
        <div class="progress" role="progressbar" aria-valuenow="${done}" aria-valuemin="0" aria-valuemax="${total}"
             aria-label="Documentos vistos"><span style="--p:${pct}%"></span></div>
        <p class="progress-label">${done} de ${total} documentos vistos</p>` : ""}
      ${next ? `<a class="btn primary" href="#/doc/${next.id}">${done < total ? "Seguir con" : "Repasar"} «${esc(next.title)}»</a>` : ""}
    </section>

    ${homeTiles()}

    <section class="nutri">
      <img src="assets/avatar.png" alt="">
      <div><h2>${esc(cfg.NUTRI_NAME)}</h2><p>${esc(cfg.NUTRI_BIO)}</p></div>
    </section>

    ${modules || `
      <section class="card empty">
        <h2>Todavía no tienes documentos</h2>
        <p class="muted">Cuando tu nutricionista te asigne tu plan, lo verás aquí. Si crees que ya debería estar, escríbele.</p>
      </section>`}`;

  const side = `
    <section class="card">
      <h2>Avisos</h2>
      ${news.map((n) => `
        <article class="item" style="display:grid;gap:4px;justify-content:stretch">
          <h3 style="margin:0">${esc(n.title)}</h3>
          <p>${esc(n.body)}</p>
          <small class="muted">${new Date(n.created_at).toLocaleDateString("es-ES")}</small>
        </article>`).join("") || '<p class="muted">No hay avisos por ahora.</p>'}
    </section>`;

  setView(shell({ profile, active: "inicio", title: "", body, side }));
  bindCommon();
}

/* ---------- paciente: visor de documento ---------- */

async function loadFile(meta) {
  const cache = await caches.open(OFFLINE_CACHE);
  const key = `/offline/${meta.id}`;
  if (navigator.onLine && meta.storage_path) {
    try {
      const { data, error } = await sb.storage.from("documents").createSignedUrl(meta.storage_path, 600);
      if (error) throw error;
      const res = await fetch(data.signedUrl);
      if (!res.ok) throw new Error("HTTP " + res.status);
      await cache.put(key, res.clone());
      return { url: URL.createObjectURL(await res.blob()), source: "red" };
    } catch (err) {
      console.warn("No se pudo descargar el fichero:", err);
    }
  }
  const cached = await cache.match(key);
  if (cached) return { url: URL.createObjectURL(await cached.blob()), source: "offline" };
  return null;
}

async function markViewed(docId, profile) {
  await sb.from("document_views").upsert({
    user_id: profile.id,
    document_id: docId,
    viewed_at: new Date().toISOString(),
  });
}

async function renderDoc(id, profile) {
  if (blobUrl) { URL.revokeObjectURL(blobUrl); blobUrl = null; }

  const { data: remote } = await sb.from("documents").select(DOC_FIELDS).eq("id", id).maybeSingle();
  const meta = remote || store.get("listado", []).find((d) => d.id === id);

  if (!meta) {
    setView(shell({
      profile, active: "inicio", title: "Documento",
      body: '<section class="card"><p>No tienes acceso a este documento o ya no existe.</p><a class="btn" href="#/">Volver</a></section>',
    }));
    bindCommon();
    return;
  }

  let body;
  if (meta.kind === "link") {
    const safe = /^https:\/\//.test(meta.url || "");
    body = safe
      ? `<section class="card"><p>Enlace externo</p>
           <a class="btn primary" href="${esc(meta.url)}" target="_blank" rel="noopener noreferrer">Abrir enlace</a></section>`
      : '<section class="card"><p>Este enlace no es válido.</p></section>';
    if (remote) { markViewed(id, profile); store.set("recien", id); }
  } else {
    const file = await loadFile(meta);
    if (!file) {
      body = '<section class="card"><p>Sin conexión. Ábrelo una vez con internet para poder verlo después aquí.</p></section>';
    } else {
      blobUrl = file.url;
      const viewer =
        meta.kind === "image" ? `<img class="viewer-img" src="${file.url}" alt="${esc(meta.title)}">`
        : meta.kind === "video" ? `<video class="viewer-video" controls playsinline src="${file.url}"></video>`
        : `<iframe class="viewer" src="${file.url}" title="${esc(meta.title)}"></iframe>`;
      body = `
        <section class="card stack">
          ${file.source === "offline" ? '<p class="notice">Sin conexión: copia guardada en este dispositivo.</p>' : ""}
          ${viewer}
          <a class="btn" href="${file.url}" download="${esc(meta.title)}" target="_blank">Abrir o descargar</a>
        </section>`;
      if (remote) { markViewed(id, profile); store.set("recien", id); }
    }
  }

  setView(shell({
    profile, active: "inicio", title: meta.title,
    body: `<a class="back" href="#/">← Volver a ${esc(meta.folders?.name || "inicio")}</a>${body}`,
  }));
  bindCommon();
}

/* ---------- paciente: perfil ---------- */

function renderProfile(profile) {
  setView(shell({
    profile, active: "perfil", title: "Mi perfil",
    body: `
      <section class="card">
        <h2>Datos</h2>
        <p class="muted">${esc(profile.email)}</p>
        <form id="f-name" class="stack">
          <label>Nombre <input name="name" value="${esc(profile.full_name || "")}"></label>
          <button class="btn">Guardar nombre</button>
        </form>
      </section>
      <section class="card">
        <h2>Cambiar contraseña</h2>
        <form id="f-pass" class="stack">
          <label>Contraseña nueva (mínimo 8 caracteres)
            <input type="password" name="password" minlength="8" required autocomplete="new-password"></label>
          <button class="btn">Cambiar contraseña</button>
        </form>
      </section>
      <section class="card">
        <h2>Sesión</h2>
        <button class="btn" id="logout">Cerrar sesión</button>
      </section>
      <section class="card danger">
        <h2>Eliminar mi cuenta</h2>
        <p class="muted">Se borrarán tu cuenta y tu progreso. No se puede deshacer.</p>
        <form id="f-del" class="stack">
          <label>Escribe ELIMINAR para confirmar <input name="confirm" required autocomplete="off"></label>
          <button class="btn danger">Eliminar cuenta</button>
        </form>
      </section>`,
  }));
  bindCommon();

  $("#f-name").onsubmit = async (e) => {
    e.preventDefault();
    const name = new FormData(e.target).get("name").trim();
    const { error } = await sb.from("profiles").update({ full_name: name }).eq("id", profile.id);
    toast(error ? "No se pudo guardar" : "Nombre guardado");
  };

  $("#f-pass").onsubmit = async (e) => {
    e.preventDefault();
    const { error } = await sb.auth.updateUser({ password: new FormData(e.target).get("password") });
    if (error) return toast("No se pudo cambiar la contraseña");
    e.target.reset();
    toast("Contraseña cambiada");
  };

  $("#logout").onclick = () => logout();

  $("#f-del").onsubmit = async (e) => {
    e.preventDefault();
    if (new FormData(e.target).get("confirm") !== "ELIMINAR") return toast("Escribe ELIMINAR para confirmar");
    if (!confirm("¿Seguro? Se borrarán tu cuenta y tus datos. No se puede deshacer.")) return;
    const { error } = await sb.rpc("delete_my_account");
    if (error) return toast("No se pudo eliminar la cuenta");
    await logout(true);
  };
}

/* ---------- administración ---------- */

function adminTabs(active) {
  return `<nav class="tabs">${ADMIN_TABS
    .map(([k, l]) => `<a href="#/admin/${k}" class="${k === active ? "on" : ""}">${l}</a>`)
    .join("")}</nav>`;
}

async function openAccess(title, docIds) {
  const [gRes, pRes, aRes] = await Promise.all([
    sb.from("groups").select("id,name").order("name"),
    sb.from("profiles").select("id,full_name,email").eq("role", "patient").order("full_name"),
    sb.from("document_access").select("*").in("document_id", docIds),
  ]);
  const groups = gRes.data || [];
  const patients = pRes.data || [];
  const acc = aRes.data || [];
  const groupSet = new Set(acc.filter((a) => a.group_id).map((a) => a.group_id));
  const userSet = new Set(acc.filter((a) => a.user_id).map((a) => a.user_id));

  const modal = document.createElement("div");
  modal.className = "modal";
  modal.innerHTML = `
    <div class="sheet">
      <h2>Acceso: ${esc(title)}</h2>
      <p class="muted">Marca los grupos y pacientes que pueden ver este contenido. Si es una carpeta, se aplica a todos sus documentos.</p>
      <h3>Grupos</h3>
      ${groups.map((g) => `<label class="check-label"><input type="checkbox" name="g" value="${g.id}" ${groupSet.has(g.id) ? "checked" : ""}> <span>${esc(g.name)}</span></label>`).join("") || '<p class="muted">No hay grupos.</p>'}
      <h3>Pacientes</h3>
      ${patients.map((p) => `<label class="check-label"><input type="checkbox" name="u" value="${p.id}" ${userSet.has(p.id) ? "checked" : ""}> <span>${esc(p.full_name || p.email)}</span></label>`).join("") || '<p class="muted">No hay pacientes.</p>'}
      <div class="row between" style="margin-top:12px">
        <button class="btn" data-cancel>Cancelar</button>
        <button class="btn primary" data-save>Guardar</button>
      </div>
    </div>`;
  document.body.appendChild(modal);

  modal.querySelector("[data-cancel]").onclick = () => modal.remove();
  modal.querySelector("[data-save]").onclick = async () => {
    const gs = $$("input[name=g]:checked", modal).map((i) => i.value);
    const us = $$("input[name=u]:checked", modal).map((i) => i.value);
    const { error: delErr } = await sb.from("document_access").delete().in("document_id", docIds);
    if (delErr) return toast("Error al guardar");
    const rows = docIds.flatMap((id) => [
      ...gs.map((g) => ({ document_id: id, group_id: g })),
      ...us.map((u) => ({ document_id: id, user_id: u })),
    ]);
    if (rows.length) {
      const { error } = await sb.from("document_access").insert(rows);
      if (error) return toast("Error al guardar");
    }
    modal.remove();
    toast("Acceso guardado");
  };
}

async function sectionDocs() {
  const [fRes, dRes] = await Promise.all([
    sb.from("folders").select("*").order("position"),
    sb.from("documents").select("*").order("position"),
  ]);
  const folders = fRes.data || [];
  const docs = dRes.data || [];

  const body = `
    <section class="card">
      <h2>Nueva carpeta</h2>
      <form id="f-folder" class="row">
        <input name="name" placeholder="Ej.: Recetas" required style="flex:1">
        <button class="btn primary">Crear</button>
      </form>
    </section>
    ${folders.map((f, i) => {
      const fd = docs.filter((d) => d.folder_id === f.id);
      return `
      <section class="card">
        <div class="row between">
          <h2>${esc(f.name)}</h2>
          <div class="row">
            <button class="btn small" data-folder-up="${f.id}" ${i === 0 ? "disabled" : ""}>↑</button>
            <button class="btn small" data-folder-down="${f.id}" ${i === folders.length - 1 ? "disabled" : ""}>↓</button>
            <button class="btn small" data-folder-rename="${f.id}">Renombrar</button>
            <button class="btn small" data-folder-access="${f.id}">Acceso</button>
            <button class="btn small danger" data-folder-del="${f.id}">Borrar</button>
          </div>
        </div>
        ${fd.map((d, j) => `
          <div class="item wrap">
            <div><strong>${esc(d.title)}</strong><br><small class="muted">${KIND_LABEL[d.kind]}</small></div>
            <div class="row">
              <button class="btn small" data-doc-up="${d.id}" ${j === 0 ? "disabled" : ""}>↑</button>
              <button class="btn small" data-doc-down="${d.id}" ${j === fd.length - 1 ? "disabled" : ""}>↓</button>
              <button class="btn small" data-doc-rename="${d.id}">Renombrar</button>
              <button class="btn small" data-doc-access="${d.id}">Acceso</button>
              <button class="btn small danger" data-doc-del="${d.id}">Borrar</button>
            </div>
          </div>`).join("") || '<p class="muted">Carpeta vacía.</p>'}
        <details class="add">
          <summary>+ Añadir documento</summary>
          <form class="stack" data-add-doc="${f.id}">
            <input name="title" placeholder="Título" required>
            <select name="kind">
              <option value="pdf">PDF</option>
              <option value="image">Imagen</option>
              <option value="video">Vídeo (fichero)</option>
              <option value="link">Enlace externo</option>
            </select>
            <input name="file" type="file" accept="application/pdf,image/*,video/*">
            <input name="url" type="url" placeholder="https://… (solo para enlaces)">
            <p class="muted small">Máximo 50 MB por fichero. Comprime los PDF antes de subirlos.</p>
            <button class="btn primary">Subir</button>
          </form>
        </details>
      </section>`;
    }).join("")}`;

  return {
    title: "Documentos",
    body,
    bind() {
      $("#f-folder").onsubmit = async (e) => {
        e.preventDefault();
        const name = new FormData(e.target).get("name").trim();
        const { error } = await sb.from("folders").insert({ name, position: folders.length });
        if (error) return toast("Error al crear la carpeta");
        route();
      };

      $$("[data-folder-up],[data-folder-down]").forEach((b) => {
        b.onclick = () => {
          const id = b.dataset.folderUp || b.dataset.folderDown;
          moveItem("folders", folders, id, b.dataset.folderUp ? -1 : 1);
        };
      });

      $$("[data-folder-rename]").forEach((b) => {
        b.onclick = async () => {
          const f = folders.find((x) => x.id === b.dataset.folderRename);
          const name = prompt("Nuevo nombre", f.name);
          if (!name) return;
          await sb.from("folders").update({ name: name.trim() }).eq("id", f.id);
          route();
        };
      });

      $$("[data-folder-access]").forEach((b) => {
        b.onclick = () => {
          const ids = docs.filter((d) => d.folder_id === b.dataset.folderAccess).map((d) => d.id);
          const f = folders.find((x) => x.id === b.dataset.folderAccess);
          if (!ids.length) return toast("La carpeta no tiene documentos");
          openAccess(f.name, ids);
        };
      });

      $$("[data-folder-del]").forEach((b) => {
        b.onclick = async () => {
          if (!confirm("¿Borrar la carpeta y todos sus documentos y ficheros?")) return;
          const files = docs
            .filter((d) => d.folder_id === b.dataset.folderDel && d.storage_path)
            .map((d) => d.storage_path);
          if (files.length) await sb.storage.from("documents").remove(files);
          await sb.from("folders").delete().eq("id", b.dataset.folderDel);
          route();
        };
      });

      $$("[data-doc-up],[data-doc-down]").forEach((b) => {
        b.onclick = () => {
          const id = b.dataset.docUp || b.dataset.docDown;
          const d = docs.find((x) => x.id === id);
          const siblings = docs
            .filter((x) => x.folder_id === d.folder_id)
            .sort((x, y) => x.position - y.position);
          moveItem("documents", siblings, id, b.dataset.docUp ? -1 : 1);
        };
      });

      $$("[data-doc-rename]").forEach((b) => {
        b.onclick = async () => {
          const d = docs.find((x) => x.id === b.dataset.docRename);
          const title = prompt("Nuevo título", d.title);
          if (!title) return;
          await sb.from("documents").update({ title: title.trim() }).eq("id", d.id);
          route();
        };
      });

      $$("[data-doc-access]").forEach((b) => {
        b.onclick = () => {
          const d = docs.find((x) => x.id === b.dataset.docAccess);
          openAccess(d.title, [d.id]);
        };
      });

      $$("[data-doc-del]").forEach((b) => {
        b.onclick = async () => {
          const d = docs.find((x) => x.id === b.dataset.docDel);
          if (!confirm(`¿Borrar "${d.title}"?`)) return;
          if (d.storage_path) await sb.storage.from("documents").remove([d.storage_path]);
          await sb.from("documents").delete().eq("id", d.id);
          route();
        };
      });

      $$("[data-add-doc]").forEach((form) => {
        form.onsubmit = async (e) => {
          e.preventDefault();
          const fd = new FormData(form);
          const kind = fd.get("kind");
          const title = fd.get("title").trim();
          const folderId = form.dataset.addDoc;
          const position = docs.filter((d) => d.folder_id === folderId).length;
          const row = { folder_id: folderId, title, kind, position };
          const btn = form.querySelector("button");

          if (kind === "link") {
            const url = (fd.get("url") || "").trim();
            if (!/^https:\/\//.test(url)) return toast("El enlace debe empezar por https://");
            row.url = url;
          } else {
            const file = fd.get("file");
            if (!file || !file.size) return toast("Selecciona un fichero");
            if (file.size > 50 * 1024 * 1024) return toast("Fichero demasiado grande (máx. 50 MB)");
            const path = `${crypto.randomUUID()}/${file.name.replace(/[^\w.\-]+/g, "_")}`;
            btn.disabled = true;
            btn.textContent = "Subiendo…";
            const { error: upErr } = await sb.storage.from("documents")
              .upload(path, file, { contentType: file.type || undefined });
            if (upErr) { btn.disabled = false; btn.textContent = "Subir"; return toast("Error al subir: " + upErr.message); }
            row.storage_path = path;
          }

          const { error } = await sb.from("documents").insert(row);
          if (error) return toast("Error al guardar el documento");
          route();
        };
      });
    },
  };
}

async function sectionPatients() {
  const [pRes, gRes] = await Promise.all([
    sb.from("profiles").select("id,email,full_name,status,group_id,created_at")
      .eq("role", "patient").order("created_at", { ascending: false }),
    sb.from("groups").select("id,name").order("name"),
  ]);
  const people = pRes.data || [];
  const groups = gRes.data || [];
  const groupOptions = (sel) => `<option value="">Sin grupo</option>` +
    groups.map((g) => `<option value="${g.id}" ${g.id === sel ? "selected" : ""}>${esc(g.name)}</option>`).join("");

  const body = `
    <section class="card">
      <h2>Pacientes (${people.length})</h2>
      ${people.map((p) => `
        <div class="item wrap">
          <div><strong>${esc(p.full_name || "Sin nombre")}</strong><br><small class="muted">${esc(p.email)}</small></div>
          <div class="row">
            <select data-group="${p.id}" aria-label="Grupo">${groupOptions(p.group_id)}</select>
            <button class="btn small ${p.status === "active" ? "danger" : ""}" data-status="${p.id}"
              data-next="${p.status === "active" ? "blocked" : "active"}">
              ${p.status === "active" ? "Bloquear" : "Desbloquear"}</button>
          </div>
        </div>`).join("") || '<p class="muted">Aún no hay pacientes registrados.</p>'}
    </section>`;

  return {
    title: "Pacientes",
    body,
    bind() {
      $$("[data-group]").forEach((s) => {
        s.onchange = async () => {
          const { error } = await sb.from("profiles").update({ group_id: s.value || null }).eq("id", s.dataset.group);
          toast(error ? "Error al cambiar el grupo" : "Grupo actualizado");
        };
      });
      $$("[data-status]").forEach((b) => {
        b.onclick = async () => {
          await sb.from("profiles").update({ status: b.dataset.next }).eq("id", b.dataset.status);
          route();
        };
      });
    },
  };
}

async function sectionGroups() {
  const { data } = await sb.from("groups").select("*").order("name");
  const groups = data || [];
  const body = `
    <section class="card">
      <h2>Crear grupo</h2>
      <form id="f-group" class="row">
        <input name="name" placeholder="Ej.: Plan 8 semanas" required style="flex:1">
        <button class="btn primary">Crear</button>
      </form>
    </section>
    <section class="card">
      <h2>Grupos</h2>
      ${groups.map((g) => `
        <div class="item"><span>${esc(g.name)}</span>
          <button class="btn small danger" data-del-group="${g.id}">Borrar</button></div>`).join("") || '<p class="muted">Sin grupos.</p>'}
    </section>`;

  return {
    title: "Grupos",
    body,
    bind() {
      $("#f-group").onsubmit = async (e) => {
        e.preventDefault();
        const name = new FormData(e.target).get("name").trim();
        const { error } = await sb.from("groups").insert({ name });
        if (error) return toast("Error al crear el grupo");
        route();
      };
      $$("[data-del-group]").forEach((b) => {
        b.onclick = async () => {
          if (!confirm("¿Borrar el grupo? Los pacientes se quedan sin grupo.")) return;
          await sb.from("groups").delete().eq("id", b.dataset.delGroup);
          route();
        };
      });
    },
  };
}

function randomCode(len = 8) {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const a = new Uint32Array(len);
  crypto.getRandomValues(a);
  return [...a].map((n) => chars[n % chars.length]).join("");
}

async function sectionCodes() {
  const [cRes, gRes] = await Promise.all([
    sb.from("invite_codes").select("*").order("created_at", { ascending: false }),
    sb.from("groups").select("id,name").order("name"),
  ]);
  const codes = cRes.data || [];
  const groups = gRes.data || [];

  const body = `
    <section class="card">
      <h2>Crear código</h2>
      <form id="f-code" class="stack">
        <label>Grupo (opcional)
          <select name="group"><option value="">Sin grupo</option>
            ${groups.map((g) => `<option value="${g.id}">${esc(g.name)}</option>`).join("")}
          </select></label>
        <label>Usos permitidos <input name="uses" type="number" min="1" max="50" value="1"></label>
        <button class="btn primary">Generar código</button>
      </form>
    </section>
    <section class="card">
      <h2>Códigos</h2>
      ${codes.map((c) => {
        const g = groups.find((x) => x.id === c.group_id);
        return `
        <div class="item wrap">
          <div><code>${esc(c.code)}</code><br>
            <small class="muted">${g ? esc(g.name) : "Sin grupo"} · usos restantes: ${c.uses_left} · ${c.active ? "activo" : "desactivado"}</small></div>
          <div class="row">
            <button class="btn small" data-toggle-code="${esc(c.code)}" data-next="${c.active ? "false" : "true"}">
              ${c.active ? "Desactivar" : "Activar"}</button>
            <button class="btn small danger" data-del-code="${esc(c.code)}">Borrar</button>
          </div>
        </div>`;
      }).join("") || '<p class="muted">Sin códigos todavía.</p>'}
    </section>`;

  return {
    title: "Códigos",
    body,
    bind() {
      $("#f-code").onsubmit = async (e) => {
        e.preventDefault();
        const f = new FormData(e.target);
        const { error } = await sb.from("invite_codes").insert({
          code: randomCode(),
          group_id: f.get("group") || null,
          uses_left: Number(f.get("uses")) || 1,
        });
        if (error) return toast("Error al crear el código");
        route();
      };
      $$("[data-toggle-code]").forEach((b) => {
        b.onclick = async () => {
          await sb.from("invite_codes").update({ active: b.dataset.next === "true" }).eq("code", b.dataset.toggleCode);
          route();
        };
      });
      $$("[data-del-code]").forEach((b) => {
        b.onclick = async () => {
          if (!confirm("¿Borrar el código?")) return;
          await sb.from("invite_codes").delete().eq("code", b.dataset.delCode);
          route();
        };
      });
    },
  };
}

async function sectionNews() {
  const { data } = await sb.from("announcements").select("*").order("created_at", { ascending: false });
  const news = data || [];
  const body = `
    <section class="card">
      <h2>Publicar aviso</h2>
      <form id="f-news" class="stack">
        <label>Título <input name="title" required></label>
        <label>Texto <textarea name="body" rows="4" required></textarea></label>
        <button class="btn primary">Publicar</button>
      </form>
    </section>
    <section class="card">
      <h2>Avisos publicados</h2>
      ${news.map((n) => `
        <div class="item"><span><strong>${esc(n.title)}</strong></span>
          <button class="btn small danger" data-del-news="${n.id}">Borrar</button></div>`).join("") || '<p class="muted">Ninguno.</p>'}
    </section>`;

  return {
    title: "Avisos",
    body,
    bind() {
      $("#f-news").onsubmit = async (e) => {
        e.preventDefault();
        const f = new FormData(e.target);
        const { error } = await sb.from("announcements").insert({
          title: f.get("title").trim(),
          body: f.get("body").trim(),
        });
        if (error) return toast("Error al publicar");
        route();
      };
      $$("[data-del-news]").forEach((b) => {
        b.onclick = async () => {
          await sb.from("announcements").delete().eq("id", b.dataset.delNews);
          route();
        };
      });
    },
  };
}

const ADMIN_SECTIONS = {
  documentos: sectionDocs,
  pacientes: sectionPatients,
  grupos: sectionGroups,
  codigos: sectionCodes,
  avisos: sectionNews,
};

async function renderAdmin(sub, profile) {
  const key = ADMIN_SECTIONS[sub] ? sub : "documentos";
  const { title, body, bind } = await ADMIN_SECTIONS[key]();
  setView(shell({ profile, active: "admin", title: `Panel · ${title}`, body: adminTabs(key) + body }));
  bindCommon();
  bind();
}

/* ---------- enrutador ---------- */

async function route() {
  const parts = location.hash.replace(/^#\/?/, "").split("/").filter(Boolean);
  const [page = "", sub = ""] = parts;
  const { data: { session } } = await sb.auth.getSession();

  if (recoveryMode && session) return renderReset();
  if (page === "registro") return renderRegister();
  if (page === "recuperar") return renderRecover();
  if (page === "reset") return session ? renderReset() : renderLogin("El enlace ha caducado. Pide uno nuevo.");
  if (page === "login") return renderLogin();
  if (!session) return page === "" ? renderLanding() : renderLogin();

  const profile = await getProfile();
  if (!profile) {
    await sb.auth.signOut();
    return renderLogin("No hay un perfil asociado a esta cuenta. Contacta con tu nutricionista.");
  }
  if (profile.status === "blocked") {
    await sb.auth.signOut();
    return renderLogin("Tu cuenta está bloqueada. Contacta con tu nutricionista.");
  }

  if (page === "admin") {
    if (profile.role !== "admin") return go("#/");
    return renderAdmin(sub, profile);
  }
  if (page === "doc" && sub) return renderDoc(sub, profile);
  if (page === "perfil") return renderProfile(profile);
  if (page === "plan") return renderPlan(profile, sub);
  if (page === "recetas") return renderRecipes(profile);
  if (page === "receta" && sub) return renderRecipe(sub, profile);
  if (page === "recursos") return renderResources(profile);
  if (page === "recurso" && sub) return renderGuide(sub, profile);
  return renderHome(profile);
}

/* ---------- arranque ---------- */

window.addEventListener("hashchange", route);
sb.auth.onAuthStateChange((event) => {
  if (event === "PASSWORD_RECOVERY") {
    recoveryMode = true;
    renderReset();
  }
});

applyTheme();
route();

if ("serviceWorker" in navigator) {
  navigator.serviceWorker.register("sw.js");
}
