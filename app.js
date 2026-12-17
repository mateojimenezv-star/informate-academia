/* Infórmate Academia — app estática con cuentas y sincronización (Supabase).
   Sin configuración de Supabase, o con ?demo en la dirección, funciona en modo demostración (datos solo en este navegador). */
(() => {
  "use strict";
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = (s = "") => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const uid = () => window.academiaSeed.uid();
  const hasGsap = typeof window.gsap !== "undefined";
  const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches || !hasGsap;
  if (hasGsap && window.ScrollTrigger) gsap.registerPlugin(ScrollTrigger);
  /* sistema de movimiento común (movimiento.js): mismas curvas en CSS, GSAP y Web Animations */
  const MO = window.academiaMotion || null;
  const EZ = MO ? MO.ease : { out: "power3.out", inOut: "power2.inOut", settle: "back.out(1.3)" };
  const EC = MO ? MO.css : { out: "cubic-bezier(0.23, 1, 0.32, 1)", inOut: "cubic-bezier(0.77, 0, 0.175, 1)" };
  const play = (el, kf, o) => (el && el.animate && !calm() ? el.animate(kf, o) : null);

  const cfg = window.APP_CONFIG || {};
  const cfgOk = !!(cfg.SUPABASE_URL && cfg.SUPABASE_ANON_KEY) && !/TU-PROYECTO|TU_ANON/.test(cfg.SUPABASE_URL + cfg.SUPABASE_ANON_KEY);
  const DEMO = new URLSearchParams(location.search).has("demo") || !cfgOk;
  /* leídos antes de crear el cliente, que limpia la dirección al procesar el enlace del correo */
  const RECOVERY = /[#&?]type=recovery/.test(location.hash + location.search);
  const LINK_ERR = /[#&?]error_code=/.test(location.hash + location.search);
  const sb = !DEMO && window.supabase ? window.supabase.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_ANON_KEY, { auth: { persistSession: true, autoRefreshToken: true } }) : null;
  const DEMO_KEY = "academia-demo-v2";

  /* ---------- estado ---------- */
  const S = { me: null, sections: [], items: [], progress: {}, allProgress: {}, settings: {}, patients: [], viewPatient: null };
  let editing = false;
  let route = { area: "planificacion", itemId: null, patientId: null };
  let mm = null;
  const closed = new Set();
  const isAdmin = () => S.me && S.me.role === "admin";
  const AREAS = {
    planificacion: { title: "Planificación nutricional", tag: "Plan personalizado", intro: "El objetivo es maximizar tu salud. Para que entiendas qué cosas son más saludables en comparación con otras y por qué." },
    recursos: { title: "Recursos", tag: "Biblioteca", intro: "Material de apoyo para entender cómo comer mejor, con evidencia y sin promesas milagro." }
  };
  const TYPES = { plan: "Plan", compra: "Lista de compra", nota: "Documento" };
  const BTYPES = { natural: "Guía de lo natural", influ: "Guía de los influencers", h: "Subtítulo", p: "Párrafo", li: "Viñeta", check: "Casilla", file: "Archivo (PDF o Word)", plate: "Plato de Harvard (3D)", label: "Guía del etiquetado", nutri: "Guía del Nutri-Score", decide: "Guía de decisiones", ultra: "Guía de ultraprocesados", gbd: "Guía de la carga de la dieta", prote: "Guía de la proteína", azucar: "Guía del azúcar", refresco: "Guía del refresco", matriz: "Guía del reduccionismo" };
  /* si la versión (v) de una diapositiva cambia en data.js, se usan los textos nuevos y se descartan los guardados de esa diapositiva */
  const ultraOf = b => window.academiaSeed.ultraSlides().map(d => { const st = (b.slides || []).find(s => s.id === d.id); return { ...d, ...(st && st.v === d.v ? st : {}), name: d.name }; });
  const proteOf = b => window.academiaSeed.proteSlides().map(d => { const st = (b.slides || []).find(s => s.id === d.id); return { ...d, ...(st && st.v === d.v ? st : {}), name: d.name }; });
  const azucarOf = b => window.academiaSeed.azucarSlides().map(d => { const st = (b.slides || []).find(s => s.id === d.id); return { ...d, ...(st && st.v === d.v ? st : {}), name: d.name }; });
  const refrescoOf = b => window.academiaSeed.refrescoSlides().map(d => { const st = (b.slides || []).find(s => s.id === d.id); return { ...d, ...(st && st.v === d.v ? st : {}), name: d.name }; });
  const matrizOf = b => window.academiaSeed.matrizSlides().map(d => { const st = (b.slides || []).find(s => s.id === d.id); return { ...d, ...(st && st.v === d.v ? st : {}), name: d.name }; });
  const naturalOf = b => window.academiaSeed.naturalSlides().map(d => { const st = (b.slides || []).find(s => s.id === d.id); return { ...d, ...(st && st.v === d.v ? st : {}), name: d.name }; });
  const influOf = b => window.academiaSeed.influSlides().map(d => { const st = (b.slides || []).find(s => s.id === d.id); return { ...d, ...(st && st.v === d.v ? st : {}), name: d.name }; });
  const gbdOf = b => window.academiaSeed.gbdSlides().map(d => { const st = (b.slides || []).find(s => s.id === d.id); return { ...d, ...(st && st.v === d.v ? st : {}), name: d.name }; });
  /* decisiones: al cambiar la versión (v) solo se sustituyen los textos que seguían siendo los de ejemplo; lo escrito a mano se conserva */
  const DECIDE_PREV = {"espana":{"text":"Esto es solo un ejemplo de tantos otros. En España se consume, al año, unas doce veces más carne que legumbres: una relación de 12 a 1.\nPequeñas decisiones repetidas cada día, comida tras comida, pesan mucho más de lo que parece.","note":"En los hogares, 2025: 43,11 kg de carne y 3,47 kg de legumbres por persona al año. Fuente: MAPA.","ratio":"12"},"conclusion":{"text":"Todos estos marcadores mejoraron partiendo de una dieta mediterránea tradicional, en la que la proteína animal ronda el 60 % del total y la carne roja y procesada es escasa.\nLas autoridades sanitarias españolas recomiendan consumir de 0 a 3 raciones de carne a la semana, al menos 4 de legumbres y minimizar el consumo de carne.\nLa media española está lejos de eso: en los hogares se consumen unos 43 kg de carne al año por persona, y apenas unos 3,5 kg de legumbres.\nEn definitiva, sí: la decisión que tomas cada día influye en tu salud.","note":"Consumo semanal = kilos al año ÷ 52. Carne: 43,11 kg ÷ 52 ≈ 829 g ≈ 6,6 raciones de 125 g. Legumbres: 3,47 kg ÷ 52 ≈ 67 g ≈ 0,95 raciones de 70 g. Consumo en los hogares, 2025. Fuente: MAPA."}};
  const decideOf = b => window.academiaSeed.decideSlides().map(d => { const st = { ...((b.slides || []).find(s => s.id === d.id) || {}) }; if (st.v !== d.v) { for (const [k, t] of Object.entries(DECIDE_PREV[d.id] || {})) if (st[k] === t) delete st[k]; delete st.v; } return { ...d, ...st, name: d.name }; });
  const nutriOf = b => window.academiaSeed.nutriSlides().map(d => ({ ...d, ...((b.slides || []).find(s => s.id === d.id) || {}), name: d.name }));
  const slidesOf = b => window.academiaSeed.labelSlides().map(d => ({ ...d, ...((b.slides || []).find(s => s.id === d.id) || {}), name: d.name }));
  /* campos editables de cada zona del plato 3D: [clave, etiqueta, ¿texto largo?] */
  const PLATE_FIELDS = [["name", "Nombre corto (botón)"], ["share", "Proporción (ej. ½ del plato)"], ["title", "Título del cuadro"], ["text", "Explicación", 1], ["examples", "Ejemplos de alimentos", 1], ["tip", "Consejo práctico", 1]];
  const zonesOf = b => window.academiaSeed.plateZones().map(d => ({ ...d, ...((b.zones || []).find(z => z.id === d.id) || {}) }));
  const MAX_FILE = 20 * 1024 * 1024;
  const fmtSize = n => (n >= 1048576 ? (n / 1048576).toFixed(1).replace(".", ",") + " MB" : Math.max(1, Math.round(n / 1024)) + " KB");
  const fileKind = (mime, name = "") => /pdf/i.test(mime) || /\.pdf$/i.test(name) ? "PDF" : "Word";
  const FILE_OK = /\.(pdf|docx?)$/i;
  const byPos = (a, b) => a.pos - b.pos;
  const bk = (b, i) => b.id || "i" + i;

  /* ---------- aviso y estado de guardado ---------- */
  let toastT;
  const toast = (msg, ms = 2400) => { const t = $("#toast"); t.textContent = msg; t.classList.add("show"); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove("show"), ms); };
  let stT;
  const setStatus = (txt, err = false) => { const el = $("#save-state"); el.textContent = txt; el.classList.toggle("err", err); clearTimeout(stT); if (txt === "Guardado") stT = setTimeout(() => (el.textContent = ""), 2000); };

  /* ---------- acceso a datos ---------- */
  const demo = {
    load() {
      let d = null; try { d = JSON.parse(localStorage.getItem(DEMO_KEY)); } catch {}
      if (!d || !d.sections) d = window.academiaSeed.demo();
      S.sections = d.sections; S.items = d.items; S.progress = d.progress || {}; S.settings = d.settings || {};
      S.patients = [{ id: "demo-paciente", full_name: "Paciente de ejemplo", email: "paciente@ejemplo.com" }, { id: "demo-paciente-2", full_name: "Segunda paciente", email: "segunda@ejemplo.com" }];
      S.allProgress = {};
    },
    persist() { try { localStorage.setItem(DEMO_KEY, JSON.stringify({ sections: S.sections, items: S.items, progress: S.progress, settings: S.settings })); } catch {} },
    async upsert() { this.persist(); },
    async del() { this.persist(); },
    async progress() { this.persist(); }
  };
  const cloud = {
    async load() {
      const q = await Promise.all([
        sb.from("acad_sections").select("*").order("pos"),
        sb.from("acad_items").select("*").order("pos"),
        sb.from("acad_progress").select("*").eq("user_id", S.me.id),
        sb.from("acad_settings").select("*")
      ]);
      for (const r of q) if (r.error) throw r.error;
      S.sections = q[0].data; S.items = q[1].data;
      S.progress = Object.fromEntries(q[2].data.map(r => [r.item_id, { done: r.done, checks: r.checks || {} }]));
      S.settings = Object.fromEntries(q[3].data.map(r => [r.key, r.value]));
      if (isAdmin()) {
        const p = await sb.from("profiles").select("id,email,full_name,role").eq("role", "patient").order("created_at");
        S.patients = p.data || [];
        /* la nutricionista puede leer el progreso de todos (política "acad ver mi progreso") */
        const all = await sb.from("acad_progress").select("*");
        S.allProgress = {};
        for (const r of all.data || []) (S.allProgress[r.user_id] ||= {})[r.item_id] = { done: r.done, checks: r.checks || {} };
      }
    },
    async upsert(table, rows) { const { error } = await sb.from(table).upsert(rows); if (error) throw error; },
    async del(table, id) {
      const { data, error } = await sb.from(table).delete().eq("id", id).select("id");
      if (error) throw error;
      if (!data || !data.length) throw new Error("La base de datos no ha eliminado nada (permisos)");
    },
    async progress(itemId) {
      const p = S.progress[itemId];
      const { error } = await sb.from("acad_progress").upsert({ user_id: S.me.id, item_id: itemId, done: !!p.done, checks: p.checks || {}, updated_at: new Date().toISOString() }, { onConflict: "user_id,item_id" });
      if (error) throw error;
    }
  };
  const B = DEMO ? demo : cloud;

  /* cola de guardado con espera corta; las operaciones estructurales hacen flush al momento */
  const dirty = new Map();
  let flushT;
  const touch = (table, row) => { dirty.set(table + ":" + (row.id || row.key), { table, row }); setStatus("Guardando…"); clearTimeout(flushT); flushT = setTimeout(flush, 600); };
  async function flush() {
    clearTimeout(flushT);
    if (!dirty.size) return;
    const jobs = [...dirty.values()]; dirty.clear();
    try {
      for (const t of ["acad_sections", "acad_items", "acad_settings"]) {
        const rows = jobs.filter(j => j.table === t).map(j => j.row);
        if (rows.length) await B.upsert(t, rows);
      }
      setStatus("Guardado");
    } catch (e) { console.error(e); setStatus("Error al guardar", true); toast("No se pudo guardar: " + (e.message || e), 5000); }
  }
  async function run(fn) {
    try { await fn(); }
    catch (e) { console.error(e); toast("No se pudo completar: " + (e.message || e), 5000); try { await B.load(); } catch {} render(false); }
  }

  /* ---------- consultas ---------- */
  /* "pacientes" no es un área de datos: es la vista de la nutricionista sobre la planificación de una persona */
  const inPatients = () => route.area === "pacientes";
  const dArea = () => (inPatients() ? "planificacion" : route.area);
  const base = () => (inPatients() && route.patientId ? "#/pacientes/" + route.patientId : "#/" + route.area);
  const patientById = id => S.patients.find(p => p.id === id);
  const patientName = p => (p ? p.full_name || p.email || "Paciente" : "Paciente");
  const secsFor = area => {
    let l = S.sections.filter(s => s.area === area);
    if (area === "planificacion") {
      if (!isAdmin()) l = l.filter(s => s.patient_id === null || s.patient_id === S.me.id);
      else l = inPatients() ? l.filter(s => s.patient_id === S.viewPatient) : l.filter(s => s.patient_id === null);
    }
    return l.sort((a, b) => ((a.patient_id === null ? 0 : 1) - (b.patient_id === null ? 0 : 1)) || byPos(a, b));
  };
  const itemsOf = sid => S.items.filter(i => i.section_id === sid).sort(byPos);
  const areaItems = area => secsFor(area).flatMap(s => itemsOf(s.id));
  const prog = id => S.progress[id] || { done: false, checks: {} };
  /* progreso que se muestra: el propio, o el del paciente cuando la nutricionista mira su ficha (solo lectura) */
  const P = id => (inPatients() ? ((S.allProgress[route.patientId] || {})[id] || { done: false, checks: {} }) : prog(id));
  const ensureProg = id => (S.progress[id] ||= { done: false, checks: {} });
  const findItem = id => { const item = S.items.find(i => i.id === id); if (!item) return null; const sec = S.sections.find(s => s.id === item.section_id); return sec ? { item, sec } : null; };
  const stats = area => {
    let secs = secsFor(area);
    if (inPatients()) secs = secs.filter(s => s.published);   /* lo que el paciente puede ver */
    const it = secs.flatMap(s => itemsOf(s.id)), d = it.filter(i => P(i.id).done).length;
    return { done: d, total: it.length, pct: it.length ? d / it.length : 0 };
  };
  const area = () => (inPatients() ? { title: patientName(patientById(route.patientId)), tag: "Paciente", intro: (patientById(route.patientId) || {}).email || "" } : AREAS[route.area]);
  const intro = a => (S.settings["intro:" + a] ?? AREAS[a].intro);
  /* cada enlace de invitación lleva un código nuevo que sirve para una sola persona */
  const newInviteCode = () => { const A = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789", b = crypto.getRandomValues(new Uint8Array(8)); return Array.from(b, x => A[x % A.length]).join(""); };
  const copyRegLink = async () => {
    const code = newInviteCode(), base = location.origin + location.pathname.replace(/index.html$/, "");
    if (sb) {
      const { error } = await sb.from("invite_codes").insert({ code, uses_left: 1, active: true });
      if (error) { console.error(error); return toast("No se pudo crear la invitación: " + (error.message || "error"), 8000); }
    }
    const link = base + "?registro=" + code;
    let ok = true; try { await navigator.clipboard.writeText(link); } catch { ok = false; }
    toast(ok ? "Enlace de invitación copiado. Sirve para una sola persona." : "Enlace de invitación (una persona): " + link, ok ? 4500 : 14000);
  };

  /* ---------- iconos y piezas ---------- */
  const I = {
    plan: '<rect x="4" y="5" width="16" height="15" rx="2.5"/><path d="M8 3v4M16 3v4M4 10h16"/>',
    compra: '<path d="M3.5 10h17l-1.7 8.4a2 2 0 0 1-2 1.6H7.2a2 2 0 0 1-2-1.6z"/><path d="M8 10l3-6M16 10l-3-6M9.5 13.5v3M14.5 13.5v3"/>',   /* cesta de la compra (antes parecía la papelera de «Eliminar») */
    nota: '<path d="M6 4h9l3 3v13H6z"/><path d="M9 11h6M9 15h6"/>',
    recurso: '<path d="M6 4h9l3 3v13H6z"/><path d="M9 11h6M9 15h6"/>',
    up: '<path d="M6 14l6-6 6 6"/>', down: '<path d="M6 10l6 6 6-6"/>', trash: '<path d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13"/>', plus: '<path d="M12 5v14M5 12h14"/>',
    check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
    plato: '<circle cx="12" cy="12" r="8.5"/><path d="M12 3.5v17M12 12h8.5"/>',
    nutri: '<rect x="3" y="8" width="18" height="8" rx="4"/><path d="M9 8v8M15 8v8"/>',
    decide: '<path d="M12 3v18M5 7h14M7 7l-3 7a3.5 3.5 0 0 0 6 0zM17 7l-3 7a3.5 3.5 0 0 0 6 0z"/>',
    ultra: '<path d="M7.5 3.5h9l1 3.5v12.5a1.5 1.5 0 0 1-1.5 1.5H8a1.5 1.5 0 0 1-1.5-1.5V7z"/><path d="M6.5 7h11M9.5 11h5M9.5 14.5h5M9.5 18h3"/>',
    gbd: '<circle cx="9" cy="8.5" r="3"/><path d="M3.5 19c0-3.3 2.4-5.5 5.5-5.5s5.5 2.2 5.5 5.5"/><circle cx="17" cy="9.5" r="2.4"/><path d="M16 14c2.8 0 4.5 1.9 4.5 4.6"/>',
    prote: '<path d="M12 3.5c3.5 0 6 2.6 6 6.2 0 4.6-3.6 6.1-4.4 10.8h-3.2C9.6 15.8 6 14.3 6 9.7c0-3.6 2.5-6.2 6-6.2z"/><path d="M10 20.5h4"/>',
    azucar: '<path d="M7 9h10l-1 10.5a1.5 1.5 0 0 1-1.5 1.3h-5a1.5 1.5 0 0 1-1.5-1.3z"/><path d="M9 9V6.5a3 3 0 0 1 6 0V9M12 12.5v4"/>',
    refresco: '<path d="M8 4.5h8l1 2.5v12a1.5 1.5 0 0 1-1.5 1.5h-7A1.5 1.5 0 0 1 7 19V7z"/><path d="M7 9h10M7 16h10M10 3h4"/>',
    influ: '<rect x="7" y="2.5" width="10" height="19" rx="2"/><path d="M12 8v4M12 15v.5"/>',
    natural: '<path d="M12 20c-4.5 0-7-3-7-7 0-6 6-8.5 14-9 0 9-2.5 16-7 16zM5 21c2-5 5-8 9-10"/>',
    matriz: '<circle cx="10.5" cy="10.5" r="6"/><path d="M15 15l5 5"/><circle cx="9" cy="9.5" r="1"/><circle cx="12" cy="11.5" r="1"/>',
    etiqueta: '<rect x="5" y="3.5" width="14" height="17" rx="2"/><path d="M8.5 8h7M8.5 11.5h7M8.5 15h4"/>'
  };
  const ico = (n, c = "") => `<svg viewBox="0 0 24 24" class="${c}" aria-hidden="true">${I[n] || I.nota}</svg>`;
  const itemIcon = it => ((it.blocks || []).some(b => b.t === "plate") ? "plato" : (it.blocks || []).some(b => b.t === "label") ? "etiqueta" : (it.blocks || []).some(b => b.t === "nutri") ? "nutri" : (it.blocks || []).some(b => b.t === "decide") ? "decide" : (it.blocks || []).some(b => b.t === "ultra") ? "ultra" : (it.blocks || []).some(b => b.t === "gbd") ? "gbd" : (it.blocks || []).some(b => b.t === "prote") ? "prote" : (it.blocks || []).some(b => b.t === "azucar") ? "azucar" : (it.blocks || []).some(b => b.t === "refresco") ? "refresco" : (it.blocks || []).some(b => b.t === "matriz") ? "matriz" : (it.blocks || []).some(b => b.t === "natural") ? "natural" : (it.blocks || []).some(b => b.t === "influ") ? "influ" : it.type);
  const hasNutri = () => S.items.some(i => (i.blocks || []).some(b => b.t === "nutri"));
  const hasUltra = () => S.items.some(i => (i.blocks || []).some(b => b.t === "ultra"));
  const hasAzucar = () => S.items.some(i => (i.blocks || []).some(b => b.t === "azucar"));
  const hasRefresco = () => S.items.some(i => (i.blocks || []).some(b => b.t === "refresco"));
  const hasMatriz = () => S.items.some(i => (i.blocks || []).some(b => b.t === "matriz"));
  const hasInflu = () => S.items.some(i => (i.blocks || []).some(b => b.t === "influ"));
  const hasNatural = () => S.items.some(i => (i.blocks || []).some(b => b.t === "natural"));
  const hasProte = () => S.items.some(i => (i.blocks || []).some(b => b.t === "prote"));
  const hasGbd = () => S.items.some(i => (i.blocks || []).some(b => b.t === "gbd"));
  const hasDecide = () => S.items.some(i => (i.blocks || []).some(b => b.t === "decide"));
  const hasLabel = () => S.items.some(i => (i.blocks || []).some(b => b.t === "label"));

  /* ---------- tamaño y color de letra (guías, subtítulos, párrafos y viñetas) ---------- */
  const HEX = /^#[0-9a-f]{6}$/i;
  /* un par «tamaño + color»: ks/kc son los campos donde se guardan (tamaño en %, color #rrggbb) */
  const fmtPair = (f, attrs, label, ks, kc, o) => {
    const sz = Math.min(200, Math.max(60, parseFloat(o[ks]) || 100)), col = HEX.test(o[kc] || "") ? o[kc] : "#171717";
    return `<div class="fmt-g"><span class="fmt-l">${label}</span>
      <label class="fmt-f">Tamaño <input type="range" min="60" max="200" step="5" value="${sz}" data-f="${f}" ${attrs} data-k="${ks}" aria-label="Tamaño de letra de ${label.toLowerCase()}"><output>${sz}%</output></label>
      <label class="fmt-f">Color <input type="color" value="${col}" data-f="${f}" ${attrs} data-k="${kc}" aria-label="Color de letra de ${label.toLowerCase()}"></label></div>`;
  };
  const slideFmt = (kind, i, s) => `<div class="fmt">${fmtPair(kind + "-field", `data-bi="${i}" data-sid="${s.id}"`, "Título", "tsize", "tcolor", s)}${fmtPair(kind + "-field", `data-bi="${i}" data-sid="${s.id}"`, "Texto", "size", "color", s)}
    <button class="mini" data-act="fmt-reset" data-kind="${kind}" data-bi="${i}" data-sid="${s.id}">Restablecer letra</button></div><details class="tx-ed" data-tx-ed data-kind="${kind}" data-bi="${i}" data-sid="${s.id}"><summary>Fuentes y otros textos de esta diapositiva</summary><div></div></details>${kind === "gbd" ? "" : `<div class="gb-ed" data-cq-ed data-kind="${kind}" data-bi="${i}" data-sid="${s.id}"></div>`}`;
  const blkFmt = b => { const o = [], k = parseFloat(b.size); if (k >= 50 && k <= 250) o.push(`--k:${k / 100}`); if (HEX.test(b.color || "")) o.push(`color:${b.color}`); return o.length ? ` style="${o.join(";")}"` : ""; };
  const fixOut = el => { if (el.type !== "range") return; const o = el.closest("label") && el.closest("label").querySelector("output"); if (o) o.textContent = el.value + "%"; };
  /* texto con formato parcial (marcas de data.js: academiaRich) y su versión sin marcas para listas, avisos y pestaña */
  const RT = t => window.academiaRich.html(t), PL = t => window.academiaRich.plain(t);
  const blkFmtEd = (b, i) => `<div class="fmt">${fmtPair("blk-fmt", `data-bi="${i}"`, "Letra", "size", "color", b)}<button class="mini" data-act="blk-fmt-reset" data-bi="${i}">Restablecer letra</button></div>`;

  /* ---------- guía del etiquetado (diapositivas) ---------- */
  const labelHtml = (b, i) => `${b.text ? `<p class="blk-p">${RT(b.text)}</p>` : ""}<div class="lbl-host" data-bi="${i}">${window.academiaLabel ? window.academiaLabel.html(slidesOf(b)) : ""}</div>`;
  const labelEditor = (b, i) => `<div class="plate-ed">${slidesOf(b).map(s => `<details class="plate-ed-z"><summary>${esc(s.name)}</summary>
      <label class="pf"><span>${s.id === "pregunta" ? "Pregunta del monigote" : "Título"}</span><input class="ed-input" data-f="label-field" data-bi="${i}" data-sid="${s.id}" data-k="title" value="${esc(s.title || "")}"></label>
      <label class="pf"><span>Texto${s.id === "portada" ? " (opcional)" : ""}</span><textarea class="ed-text" data-f="label-field" data-bi="${i}" data-sid="${s.id}" data-k="text">${esc(s.text || "")}</textarea></label>${slideFmt("label", i, s)}</details>`).join("")}
    <button class="mini danger" data-act="label-reset" data-bi="${i}">Restaurar textos de ejemplo<span class="arm-t"> · ¿Seguro?</span></button></div>`;
  /* ---------- apartado Nutri-Score (diapositivas) ---------- */
  const nutriHtml = (b, i) => `${b.text ? `<p class="blk-p">${RT(b.text)}</p>` : ""}<div class="ns-host" data-bi="${i}">${window.academiaNutri ? window.academiaNutri.html(nutriOf(b)) : ""}</div>`;
  const nutriEditor = (b, i) => `<div class="plate-ed">${nutriOf(b).map(s => `<details class="plate-ed-z"><summary>${esc(s.name)}</summary>
      <label class="pf"><span>Título</span><input class="ed-input" data-f="nutri-field" data-bi="${i}" data-sid="${s.id}" data-k="title" value="${esc(s.title || "")}"></label>
      <label class="pf"><span>Texto</span><textarea class="ed-text" data-f="nutri-field" data-bi="${i}" data-sid="${s.id}" data-k="text">${esc(s.text || "")}</textarea></label>
      ${s.id === "utiles" ? `<label class="pf"><span>Pregunta del monigote</span><input class="ed-input" data-f="nutri-field" data-bi="${i}" data-sid="${s.id}" data-k="question" value="${esc(s.question || "")}"></label>` : ""}${slideFmt("nutri", i, s)}</details>`).join("")}
    <button class="mini danger" data-act="nutri-reset" data-bi="${i}">Restaurar textos de ejemplo<span class="arm-t"> · ¿Seguro?</span></button></div>`;
  const decideHtml = (b, i) => `${b.text ? `<p class="blk-p">${RT(b.text)}</p>` : ""}<div class="dc-host" data-bi="${i}">${window.academiaDecide ? window.academiaDecide.html(decideOf(b)) : ""}</div>`;
  const decideEditor = (b, i) => `<div class="plate-ed">${decideOf(b).map(s => `<details class="plate-ed-z"><summary>${esc(s.name)}</summary>
      <label class="pf"><span>Título</span><input class="ed-input" data-f="decide-field" data-bi="${i}" data-sid="${s.id}" data-k="title" value="${esc(s.title || "")}"></label>
      <label class="pf"><span>Texto</span><textarea class="ed-text" data-f="decide-field" data-bi="${i}" data-sid="${s.id}" data-k="text">${esc(s.text || "")}</textarea></label>
      ${s.note !== undefined ? `<label class="pf"><span>Nota bajo el gráfico</span><input class="ed-input" data-f="decide-field" data-bi="${i}" data-sid="${s.id}" data-k="note" value="${esc(s.note || "")}"></label>` : ""}
      ${s.ratio !== undefined ? `<label class="pf"><span>Relación carne : legumbres (cuántas de carne por cada una de legumbres, de 1 a 40)</span><input class="ed-input" type="number" min="1" max="40" step="1" data-f="decide-field" data-bi="${i}" data-sid="${s.id}" data-k="ratio" value="${esc(s.ratio || "")}"></label>` : ""}${slideFmt("decide", i, s)}</details>`).join("")}
    <button class="mini danger" data-act="decide-reset" data-bi="${i}">Restaurar textos de ejemplo<span class="arm-t"> · ¿Seguro?</span></button></div>`;
  /* ---------- recurso Ultraprocesados (diapositivas) ---------- */
  const ultraHtml = (b, i) => `${b.text ? `<p class="blk-p">${RT(b.text)}</p>` : ""}<div class="up-host" data-bi="${i}">${window.academiaUltra ? window.academiaUltra.html(ultraOf(b)) : ""}</div>`;
  const ultraEditor = (b, i) => `<div class="plate-ed">${ultraOf(b).map(s => `<details class="plate-ed-z"><summary>${esc(s.name)}</summary>
      <label class="pf"><span>Título</span><input class="ed-input" data-f="ultra-field" data-bi="${i}" data-sid="${s.id}" data-k="title" value="${esc(s.title || "")}"></label>
      <label class="pf"><span>Texto</span><textarea class="ed-text" data-f="ultra-field" data-bi="${i}" data-sid="${s.id}" data-k="text">${esc(s.text || "")}</textarea></label>
      ${s.note !== undefined ? `<label class="pf"><span>${s.id === "nova" ? "Frase clave" : s.id === "aliado" ? "Acción para esta semana" : "Nota"}</span><textarea class="ed-text" data-f="ultra-field" data-bi="${i}" data-sid="${s.id}" data-k="note">${esc(s.note || "")}</textarea></label>` : ""}${slideFmt("ultra", i, s)}</details>`).join("")}
    <button class="mini danger" data-act="ultra-reset" data-bi="${i}">Restaurar textos de ejemplo<span class="arm-t"> · ¿Seguro?</span></button></div>`;
  let ultras = [];
  const disposeUltras = () => { ultras.forEach(l => { try { l.dispose(); } catch {} }); ultras = []; };
  const mountUltras = () => { if (window.academiaUltra) $$(".up-host .lbl").forEach(r => ultras.push(window.academiaUltra.mount(r))); };
  /* ---------- recurso «¿Cuánta proteína necesitamos?» (diapositivas) ---------- */
  const proteHtml = (b, i) => `${b.text ? `<p class="blk-p">${RT(b.text)}</p>` : ""}<div class="pr-host" data-bi="${i}">${window.academiaProte ? window.academiaProte.html(proteOf(b)) : ""}</div>`;
  const proteEditor = (b, i) => `<div class="plate-ed">${proteOf(b).map(s => `<details class="plate-ed-z"><summary>${esc(s.name)}</summary>
      <label class="pf"><span>Título</span><input class="ed-input" data-f="prote-field" data-bi="${i}" data-sid="${s.id}" data-k="title" value="${esc(s.title || "")}"></label>
      <label class="pf"><span>Texto</span><textarea class="ed-text" data-f="prote-field" data-bi="${i}" data-sid="${s.id}" data-k="text">${esc(s.text || "")}</textarea></label>
      <label class="pf"><span>Nota (opcional)</span><textarea class="ed-text" data-f="prote-field" data-bi="${i}" data-sid="${s.id}" data-k="note">${esc(s.note || "")}</textarea></label>${slideFmt("prote", i, s)}</details>`).join("")}
    <button class="mini danger" data-act="prote-reset" data-bi="${i}">Restaurar textos de ejemplo<span class="arm-t"> · ¿Seguro?</span></button></div>`;
  let protes = [];
  const disposeProtes = () => { protes.forEach(l => { try { l.dispose(); } catch {} }); protes = []; };
  const mountProtes = () => { if (window.academiaProte) $$(".pr-host .lbl").forEach(r => protes.push(window.academiaProte.mount(r))); };
  /* ---------- recurso «¿Azúcar, edulcorantes o miel?» (diapositivas) ---------- */
  const azucarHtml = (b, i) => `${b.text ? `<p class="blk-p">${RT(b.text)}</p>` : ""}<div class="az-host" data-bi="${i}">${window.academiaAzucar ? window.academiaAzucar.html(azucarOf(b)) : ""}</div>`;
  const azucarEditor = (b, i) => `<div class="plate-ed">${azucarOf(b).map(s => `<details class="plate-ed-z"><summary>${esc(s.name)}</summary>
      <label class="pf"><span>Título</span><input class="ed-input" data-f="azucar-field" data-bi="${i}" data-sid="${s.id}" data-k="title" value="${esc(s.title || "")}"></label>
      <label class="pf"><span>Texto</span><textarea class="ed-text" data-f="azucar-field" data-bi="${i}" data-sid="${s.id}" data-k="text">${esc(s.text || "")}</textarea></label>
      <label class="pf"><span>Nota (opcional)</span><textarea class="ed-text" data-f="azucar-field" data-bi="${i}" data-sid="${s.id}" data-k="note">${esc(s.note || "")}</textarea></label>${slideFmt("azucar", i, s)}</details>`).join("")}
    <button class="mini danger" data-act="azucar-reset" data-bi="${i}">Restaurar textos de ejemplo<span class="arm-t"> · ¿Seguro?</span></button></div>`;
  let azucars = [];
  const disposeAzucars = () => { azucars.forEach(l => { try { l.dispose(); } catch {} }); azucars = []; };
  const mountAzucars = () => { if (window.academiaAzucar) $$(".az-host .lbl").forEach(r => azucars.push(window.academiaAzucar.mount(r))); };
  /* ---------- recurso «¿Refresco cero o azucarado?» (diapositivas) ---------- */
  const refrescoHtml = (b, i) => `${b.text ? `<p class="blk-p">${RT(b.text)}</p>` : ""}<div class="rf-host" data-bi="${i}">${window.academiaRefresco ? window.academiaRefresco.html(refrescoOf(b)) : ""}</div>`;
  const refrescoEditor = (b, i) => `<div class="plate-ed">${refrescoOf(b).map(s => `<details class="plate-ed-z"><summary>${esc(s.name)}</summary>
      <label class="pf"><span>Título</span><input class="ed-input" data-f="refresco-field" data-bi="${i}" data-sid="${s.id}" data-k="title" value="${esc(s.title || "")}"></label>
      <label class="pf"><span>Texto</span><textarea class="ed-text" data-f="refresco-field" data-bi="${i}" data-sid="${s.id}" data-k="text">${esc(s.text || "")}</textarea></label>
      <label class="pf"><span>Nota (opcional)</span><textarea class="ed-text" data-f="refresco-field" data-bi="${i}" data-sid="${s.id}" data-k="note">${esc(s.note || "")}</textarea></label>${slideFmt("refresco", i, s)}</details>`).join("")}
    <button class="mini danger" data-act="refresco-reset" data-bi="${i}">Restaurar textos de ejemplo<span class="arm-t"> · ¿Seguro?</span></button></div>`;
  let refrescos = [];
  const disposeRefrescos = () => { refrescos.forEach(l => { try { l.dispose(); } catch {} }); refrescos = []; };
  const mountRefrescos = () => { if (window.academiaRefresco) $$(".rf-host .lbl").forEach(r => refrescos.push(window.academiaRefresco.mount(r))); };

  /* ---------- recurso «¿Nos interesa un alimento por tener muchos nutrientes?» (diapositivas) ---------- */
  const matrizHtml = (b, i) => `${b.text ? `<p class="blk-p">${RT(b.text)}</p>` : ""}<div class="mx-host" data-bi="${i}">${window.academiaMatriz ? window.academiaMatriz.html(matrizOf(b)) : ""}</div>`;
  const matrizEditor = (b, i) => `<div class="plate-ed">${matrizOf(b).map(s => `<details class="plate-ed-z"><summary>${esc(s.name)}</summary>
      <label class="pf"><span>Título</span><input class="ed-input" data-f="matriz-field" data-bi="${i}" data-sid="${s.id}" data-k="title" value="${esc(s.title || "")}"></label>
      <label class="pf"><span>Texto</span><textarea class="ed-text" data-f="matriz-field" data-bi="${i}" data-sid="${s.id}" data-k="text">${esc(s.text || "")}</textarea></label>
      <label class="pf"><span>Nota (opcional)</span><textarea class="ed-text" data-f="matriz-field" data-bi="${i}" data-sid="${s.id}" data-k="note">${esc(s.note || "")}</textarea></label>${slideFmt("matriz", i, s)}</details>`).join("")}
    <button class="mini danger" data-act="matriz-reset" data-bi="${i}">Restaurar textos de ejemplo<span class="arm-t"> · ¿Seguro?</span></button></div>`;
  let matrizs = [];
  const disposeMatrizs = () => { matrizs.forEach(l => { try { l.dispose(); } catch {} }); matrizs = []; };
  const mountMatrizs = () => { if (window.academiaMatriz) $$(".mx-host .lbl").forEach(r => matrizs.push(window.academiaMatriz.mount(r))); };

  /* ---------- recurso «¿Nos interesa un alimento por ser natural?» (diapositivas) ---------- */
  const naturalHtml = (b, i) => `${b.text ? `<p class="blk-p">${RT(b.text)}</p>` : ""}<div class="nt-host" data-bi="${i}">${window.academiaNatural ? window.academiaNatural.html(naturalOf(b)) : ""}</div>`;
  const naturalEditor = (b, i) => `<div class="plate-ed">${naturalOf(b).map(s => `<details class="plate-ed-z"><summary>${esc(s.name)}</summary>
      <label class="pf"><span>Título</span><input class="ed-input" data-f="natural-field" data-bi="${i}" data-sid="${s.id}" data-k="title" value="${esc(s.title || "")}"></label>
      <label class="pf"><span>Texto</span><textarea class="ed-text" data-f="natural-field" data-bi="${i}" data-sid="${s.id}" data-k="text">${esc(s.text || "")}</textarea></label>
      <label class="pf"><span>Nota (opcional)</span><textarea class="ed-text" data-f="natural-field" data-bi="${i}" data-sid="${s.id}" data-k="note">${esc(s.note || "")}</textarea></label>${slideFmt("natural", i, s)}</details>`).join("")}
    <button class="mini danger" data-act="natural-reset" data-bi="${i}">Restaurar textos de ejemplo<span class="arm-t"> · ¿Seguro?</span></button></div>`;
  let naturals = [];
  const disposeNaturals = () => { naturals.forEach(l => { try { l.dispose(); } catch {} }); naturals = []; };
  const mountNaturals = () => { if (window.academiaNatural) $$(".nt-host .lbl").forEach(r => naturals.push(window.academiaNatural.mount(r))); };

  /* ---------- recurso «¿Cuánta desinformación sobre nutrición hay en redes?» (diapositivas) ---------- */
  const influHtml = (b, i) => `${b.text ? `<p class="blk-p">${RT(b.text)}</p>` : ""}<div class="if-host" data-bi="${i}">${window.academiaInflu ? window.academiaInflu.html(influOf(b)) : ""}</div>`;
  const influEditor = (b, i) => `<div class="plate-ed">${influOf(b).map(s => `<details class="plate-ed-z"><summary>${esc(s.name)}</summary>
      <label class="pf"><span>Título</span><input class="ed-input" data-f="influ-field" data-bi="${i}" data-sid="${s.id}" data-k="title" value="${esc(s.title || "")}"></label>
      <label class="pf"><span>Texto</span><textarea class="ed-text" data-f="influ-field" data-bi="${i}" data-sid="${s.id}" data-k="text">${esc(s.text || "")}</textarea></label>
      <label class="pf"><span>Nota (opcional)</span><textarea class="ed-text" data-f="influ-field" data-bi="${i}" data-sid="${s.id}" data-k="note">${esc(s.note || "")}</textarea></label>${slideFmt("influ", i, s)}</details>`).join("")}
    <button class="mini danger" data-act="influ-reset" data-bi="${i}">Restaurar textos de ejemplo<span class="arm-t"> · ¿Seguro?</span></button></div>`;
  let influs = [];
  const disposeInflus = () => { influs.forEach(l => { try { l.dispose(); } catch {} }); influs = []; };
  const mountInflus = () => { if (window.academiaInflu) $$(".if-host .lbl").forEach(r => influs.push(window.academiaInflu.mount(r))); };
  /* ---------- recurso «¿Cuánta gente muere en España por lo que come?» (diapositivas) ---------- */
  const gbdHtml = (b, i) => `${b.text ? `<p class="blk-p">${RT(b.text)}</p>` : ""}<div class="gb-host" data-bi="${i}">${window.academiaGbd ? window.academiaGbd.html(gbdOf(b)) : ""}</div>`;
  const gbdEditor = (b, i) => `<div class="plate-ed">${gbdOf(b).map(s => `<details class="plate-ed-z"><summary>${esc(s.name)}</summary>
      <label class="pf"><span>Título</span><input class="ed-input" data-f="gbd-field" data-bi="${i}" data-sid="${s.id}" data-k="title" value="${esc(s.title || "")}"></label>
      <label class="pf"><span>Texto</span><textarea class="ed-text" data-f="gbd-field" data-bi="${i}" data-sid="${s.id}" data-k="text">${esc(s.text || "")}</textarea></label>
      ${s.note !== undefined ? `<label class="pf"><span>Nota bajo el gráfico</span><textarea class="ed-text" data-f="gbd-field" data-bi="${i}" data-sid="${s.id}" data-k="note">${esc(s.note || "")}</textarea></label>` : ""}${slideFmt("gbd", i, s)}
      <div class="gb-ed" data-gb-ed data-bi="${i}" data-sid="${s.id}"></div></details>`).join("")}
    <button class="mini danger" data-act="gbd-reset" data-bi="${i}">Restaurar textos de ejemplo<span class="arm-t"> · ¿Seguro?</span></button></div>`;
  /* cuadro de texto de cada diapositiva: se encuadra arrastrándolo sobre la diapositiva en pequeño (gbd.js, editor).
     Se monta al abrir el desplegable; guarda bx, by, bw (posición y ancho), bal (alineación) y bbg (fondo) en la diapositiva. */
  const gbdSlide = (bi, sid) => { const b = curItem().item.blocks[+bi]; return gbdOf(b).find(s => s.id === sid); };
  function gbdEdMount(host) {
    if (host._ed || !window.academiaGbd || !window.academiaGbd.editor) return;
    const { bi, sid } = host.dataset;
    host._ed = window.academiaGbd.editor(host, () => gbdSlide(bi, sid), patch => {
      const it = curItem().item, b = it.blocks[+bi]; b.slides = gbdOf(b).map(({ name, ...s }) => s);
      const s = b.slides.find(x => x.id === sid);
      for (const [k, v] of Object.entries(patch)) { if (v === null || v === undefined || v === "") delete s[k]; else s[k] = String(v); }
      touch("acad_items", it);
    });
  }
  let gbdEdT = 0;
  const gbdEdRefresh = (bi, sid) => { clearTimeout(gbdEdT); gbdEdT = setTimeout(() => { const h = document.querySelector(`[data-gb-ed][data-bi="${bi}"][data-sid="${sid}"]`); if (h && h._ed) h._ed.refresh(); }, 350); };
  $("#view").addEventListener("toggle", e => { const d = e.target; if (d.open && d.querySelector) { const h = d.querySelector(":scope > [data-gb-ed]"); if (h) gbdEdMount(h); } }, true);
  /* el mismo editor de cuadro de texto para las demás diapositivas (cuadro.js) */
  const CQ = { label: [() => slidesOf, "academiaLabel"], nutri: [() => nutriOf, "academiaNutri"], decide: [() => decideOf, "academiaDecide"], ultra: [() => ultraOf, "academiaUltra"], prote: [() => proteOf, "academiaProte"], azucar: [() => azucarOf, "academiaAzucar"], refresco: [() => refrescoOf, "academiaRefresco"], matriz: [() => matrizOf, "academiaMatriz"], natural: [() => naturalOf, "academiaNatural"], influ: [() => influOf, "academiaInflu"] };
  function cqMount(host) {
    const { kind, bi, sid } = host.dataset, [of, name] = CQ[kind] || [], api = window[name];
    if (host._ed || !api || !window.academiaCuadro) return;
    const block = () => curItem().item.blocks[+bi];
    host._ed = window.academiaCuadro.editor(host, { api, id: sid, all: () => of()(block()), save: patch => {
      const it = curItem().item, b = it.blocks[+bi]; b.slides = of()(b).map(({ name, ...s }) => s);
      const s = b.slides.find(x => x.id === sid);
      for (const [k, v] of Object.entries(patch)) { if (v === null || v === undefined || v === "") delete s[k]; else s[k] = String(v); }
      touch("acad_items", it);
    } });
  }
  /* fuentes y demás textos fijos de cada diapositiva (textos-fijos.js): se leen al abrir el desplegable */
  function txMount(d) {
    const { kind, bi, sid } = d.dataset, [of, name] = kind === "gbd" ? [() => gbdOf, "academiaGbd"] : CQ[kind] || [], api = window[name];
    if (d._tx || !api || !window.academiaFijos) return; d._tx = true;
    window.academiaFijos.editor(d.lastElementChild, { api, id: sid, slides: of()(curItem().item.blocks[+bi]), save: (key, value) => {
      const it = curItem().item, b = it.blocks[+bi]; b.slides = of()(b).map(({ name, ...s }) => s);
      const s = b.slides.find(x => x.id === sid), ov = { ...(s.ov || {}) };
      if (value === null) delete ov[key]; else ov[key] = value;
      s.ov = ov; touch("acad_items", it);
      /* la miniatura se repinta: si no, parece que el texto no cambia */
      clearTimeout(cqT); cqT = setTimeout(() => d.parentElement.querySelector(":scope > [data-cq-ed]")?._ed?.refresh(), 350);
    } });
  }
  $("#view").addEventListener("toggle", e => { if (e.target.open && e.target.matches?.("[data-tx-ed]")) txMount(e.target); }, true);
  let cqT = 0;
  const cqLater = e => { const h = e.target.closest?.("details")?.querySelector(":scope > [data-cq-ed]"); if (h && h._ed && !h.contains(e.target)) { clearTimeout(cqT); cqT = setTimeout(() => h._ed.refresh(), 350); } };
  $("#view").addEventListener("input", cqLater); $("#view").addEventListener("change", cqLater);
  $("#view").addEventListener("toggle", e => { const d = e.target; if (d.open && d.querySelector) { const h = d.querySelector(":scope > [data-cq-ed]"); if (h) cqMount(h); } }, true);
  let gbds = [];
  const disposeGbds = () => { gbds.forEach(l => { try { l.dispose(); } catch {} }); gbds = []; };
  const mountGbds = () => { if (window.academiaGbd) $$(".gb-host .lbl").forEach(r => gbds.push(window.academiaGbd.mount(r))); };
  let decides = [];
  const disposeDecides = () => { decides.forEach(l => { try { l.dispose(); } catch {} }); decides = []; };
  const mountDecides = () => { if (window.academiaDecide) $$(".dc-host .lbl").forEach(r => decides.push(window.academiaDecide.mount(r))); };
  let nutris = [];
  const disposeNutris = () => { nutris.forEach(l => { try { l.dispose(); } catch {} }); nutris = []; };
  const mountNutris = () => { if (window.academiaNutri) $$(".ns-host .lbl").forEach(r => nutris.push(window.academiaNutri.mount(r))); };

  let labels = [];
  const disposeLabels = () => { labels.forEach(l => { try { l.dispose(); } catch {} }); labels = []; };
  const mountLabels = () => { if (window.academiaLabel) $$(".lbl-host .lbl").forEach(r => labels.push(window.academiaLabel.mount(r))); };

  /* ---------- plato de Harvard (3D) ---------- */
  const plateHtml = (b, i) => {
    const zs = zonesOf(b);
    return `${b.text ? `<p class="blk-p">${RT(b.text)}</p>` : ""}
      <section class="plate" data-bi="${i}" aria-label="El plato de Harvard: modelo 3D interactivo">
        <div class="plate-stage">
          <p class="plate-load" role="status">Cargando el plato en 3D…</p>
          <p class="plate-hint" hidden>Gira el plato y pulsa un alimento</p>
          <aside class="plate-panel" tabindex="-1" aria-label="Detalle de la zona del plato" aria-live="polite"></aside>
        </div>
        <ul class="plate-zones" aria-label="Zonas del plato">${zs.map(z => `<li><button type="button" class="plate-chip" data-zone="${esc(z.id)}" aria-expanded="false" disabled><span class="plate-chip-n">${RT(z.name)}</span><span class="plate-chip-s">${esc(z.share)}</span></button></li>`).join("")}</ul>
      </section>`;
  };
  const plateFallback = zs => `<p class="file-meta">No se ha podido cargar el visor 3D (hace falta conexión a internet y un navegador con WebGL). Aquí tienes el contenido en texto:</p>
    ${zs.map(z => `<h2 class="blk-h">${RT(z.title || z.name)} <span class="file-meta">${RT(z.share)}</span></h2><p class="blk-p">${RT(z.text)}</p>${z.examples ? `<p class="blk-p"><strong>Ejemplos:</strong> ${RT(z.examples)}</p>` : ""}${z.tip ? `<p class="blk-p"><strong>Consejo:</strong> ${RT(z.tip)}</p>` : ""}`).join("")}`;
  const plateEditor = (b, i) => `<div class="plate-ed">${zonesOf(b).map((z, zi) => `<details class="plate-ed-z"><summary>${esc(PL(z.name || z.id))}</summary>
      ${PLATE_FIELDS.map(([k, label, long]) => `<label class="pf"><span>${label}</span>${long ? `<textarea class="ed-text" data-f="plate-field" data-bi="${i}" data-zid="${z.id}" data-k="${k}">${esc(z[k] || "")}</textarea>` : `<input class="ed-input" data-f="plate-field" data-bi="${i}" data-zid="${z.id}" data-k="${k}" value="${esc(z[k] || "")}">`}</label>`).join("")}</details>`).join("")}
    <button class="mini danger" data-act="plate-reset" data-bi="${i}">Restaurar textos de ejemplo<span class="arm-t"> · ¿Seguro?</span></button></div>`;
  let plates = [];
  const disposePlates = () => { plates.forEach(p => { try { p.dispose(); } catch {} }); plates = []; };
  async function mountPlates() {
    const f = route.itemId ? findItem(route.itemId) : null;
    if (!f || editing) return;
    for (const root of $$(".plate[data-bi]")) {
      const b = f.item.blocks[+root.dataset.bi]; if (!b) continue;
      try {
        const m = await import("./plato.js");
        if (!root.isConnected) return;
        plates.push(m.mountPlate(root, zonesOf(b)));
      } catch (e) { console.error(e); if (root.isConnected) root.innerHTML = plateFallback(zonesOf(b)); }
    }
  }
  const words = t => esc(t).split(/\s+/).filter(Boolean).map(w => `<span class="w">${w}</span>`).join(" ");
  /* título del documento: con formato (color, tamaño, letra) si lo tiene; si no, palabra a palabra para la animación de entrada */
  const richTitle = t => (window.academiaRich && window.academiaRich.has(t) ? `<span class="w">${RT(t)}</span>` : words(t));
  const delBtn = (act, attrs, label) => `<button class="mini danger" data-act="${act}" ${attrs} aria-label="${label}">${ico("trash")}<span class="arm-t">¿Eliminar?</span></button>`;
  /* «Continuar»: lleva al siguiente documento pendiente; va junto al título de la lista y al final de cada documento */
  const contBtn = (cls = "btn-link") => `<button class="${cls} btn-continue" type="button" data-act="continue"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l11-6.5z"/></svg><span>Continuar</span></button>`;
  const cover = () => `<div class="cover"><img src="assets/mateo-retrato.jpg" alt="Mateo, nutricionista y dietista" width="760" height="636"></div>`;

  /* ---------- vista: lista ---------- */
  function renderList() {
    const a = area(), s = stats(dArea()), pct = Math.round(s.pct * 100), secs = secsFor(dArea());
    const flat = route.area === "recursos" && secs.length === 1 && !editing;
    const ro = inPatients();   /* ficha de paciente: el progreso es suyo y solo se lee */
    const secHtml = secs.map((sec, si) => {
      const items = itemsOf(sec.id), done = items.filter(i => P(i.id).done).length;
      const allSecs = secs.filter(x => x.patient_id === sec.patient_id);
      const ix = allSecs.indexOf(sec);
      const head = editing
        ? `<div class="sec-head"><h2 class="sec-title" style="flex:1"><input class="ed-input" data-f="sec-title" data-sid="${sec.id}" value="${esc(sec.title)}" aria-label="Nombre de la sección"></h2>
            <button class="mini ${sec.published ? "on" : ""}" data-act="sec-pub" data-sid="${sec.id}" aria-pressed="${!!sec.published}" title="Los pacientes solo ven las secciones publicadas">${sec.published ? "Publicada" : "Borrador"}</button>
            <button class="mini" data-act="sec-up" data-sid="${sec.id}" aria-label="Subir sección" ${ix === 0 ? "disabled" : ""}>${ico("up")}</button>
            <button class="mini" data-act="sec-down" data-sid="${sec.id}" aria-label="Bajar sección" ${ix === allSecs.length - 1 ? "disabled" : ""}>${ico("down")}</button>
            ${delBtn("sec-del", `data-sid="${sec.id}"`, "Eliminar sección")}</div>`
        : `<h2 class="sec-head"><button class="sec-toggle" type="button" data-act="sec-toggle" data-sid="${sec.id}" aria-expanded="${!closed.has(sec.id)}" aria-controls="body-${sec.id}"><span class="sec-title">${RT(sec.title)}</span><span class="sec-count">${done}/${items.length}</span>${!sec.published && isAdmin() ? `<span class="pill draft">Borrador</span>` : ""}${ico("down", "chev")}</button></h2>`;
      const rows = items.map((it, ii) => editing
        ? `<div class="ed-item"><div class="ed-bar">
            ${dArea() === "planificacion" ? `<select class="ed-select" data-f="item-type" data-iid="${it.id}" aria-label="Tipo">${Object.entries(TYPES).map(([k, v]) => `<option value="${k}" ${it.type === k ? "selected" : ""}>${v}</option>`).join("")}</select>` : ""}
            <input class="ed-input" style="flex:1;min-width:140px;width:auto" data-f="item-title" data-iid="${it.id}" value="${esc(it.title)}" aria-label="Título del documento"></div>
            <div class="ed-bar"><a class="mini" href="${base()}/${it.id}" aria-label="Editar el contenido de ${esc(PL(it.title))}">${ico("nota")}</a>
            <button class="mini" data-act="item-up" data-iid="${it.id}" aria-label="Subir" ${ii === 0 ? "disabled" : ""}>${ico("up")}</button>
            <button class="mini" data-act="item-down" data-iid="${it.id}" aria-label="Bajar" ${ii === items.length - 1 ? "disabled" : ""}>${ico("down")}</button>
            ${delBtn("item-del", `data-iid="${it.id}"`, "Eliminar documento")}</div></div>`
        : `<div class="item ${P(it.id).done ? "done" : ""}">
            <button class="check" data-act="toggle-item" data-iid="${it.id}" aria-pressed="${!!P(it.id).done}" ${ro ? "disabled" : ""} aria-label="${ro ? "Estado de" : "Marcar"} «${esc(PL(it.title))}»${ro ? ": " + (P(it.id).done ? "completado por el paciente" : "pendiente") : " como completado"}"><span class="circle">${ico("check")}</span></button>
            <a class="item-link" href="${base()}/${it.id}"><span class="item-ico">${ico(itemIcon(it))}</span><span class="item-title">${RT(it.title)}</span></a></div>`).join("");
      const add = editing ? `<div class="ed-bar"><button class="ed-add" data-act="item-add" data-sid="${sec.id}">${ico("plus")} Añadir documento</button>${dArea() === "recursos" ? `<button class="ed-add" data-act="plate-add" data-sid="${sec.id}">${ico("plato")} Añadir plato de Harvard 3D</button><button class="ed-add" data-act="label-add" data-sid="${sec.id}">${ico("etiqueta")} Añadir guía del etiquetado</button><button class="ed-add" data-act="nutri-add" data-sid="${sec.id}">${ico("nutri")} Añadir Nutri-Score</button><button class="ed-add" data-act="decide-add" data-sid="${sec.id}">${ico("decide")} Añadir toma de decisiones</button><button class="ed-add" data-act="ultra-add" data-sid="${sec.id}">${ico("ultra")} Añadir ultraprocesados</button><button class="ed-add" data-act="gbd-add" data-sid="${sec.id}">${ico("gbd")} Añadir muertes por dieta en España</button><button class="ed-add" data-act="prote-add" data-sid="${sec.id}">${ico("prote")} Añadir cuánta proteína</button><button class="ed-add" data-act="azucar-add" data-sid="${sec.id}">${ico("azucar")} Añadir azúcar, edulcorantes o miel</button><button class="ed-add" data-act="refresco-add" data-sid="${sec.id}">${ico("refresco")} Añadir refresco cero o azucarado</button><button class="ed-add" data-act="matriz-add" data-sid="${sec.id}">${ico("matriz")} Añadir muchos nutrientes (reduccionismo)</button><button class="ed-add" data-act="natural-add" data-sid="${sec.id}">${ico("natural")} Añadir ¿por ser natural?</button><button class="ed-add" data-act="influ-add" data-sid="${sec.id}">${ico("influ")} Añadir desinformación en redes</button>` : ""}</div>` : "";
      const isClosed = closed.has(sec.id) && !editing && !flat;
      return `<section class="sec${isClosed ? " closed" : ""}">${flat ? "" : head}<div class="sec-body" id="body-${sec.id}" ${isClosed ? "hidden" : ""}>${rows}${add}</div></section>`;
    }).join("");

    /* avisos y acciones de administración */
    let notes = "";
    const hasGeneral = S.sections.some(x => x.area === dArea() && x.patient_id === null);
    if (isAdmin() && !ro && !hasGeneral) notes += `<p class="empty">Aún no hay contenido inicial en esta página.</p><button class="ed-add" data-act="seed" style="margin-bottom:24px">${ico("plus")} Crear contenido inicial</button>`;
    if (!isAdmin() && route.area === "planificacion" && !secs.some(x => x.patient_id !== null)) notes += `<p class="empty">Tu planificación aparecerá aquí en cuanto esté lista. Vuelve a entrar con tu cuenta cuando te avise.</p>`;
    if (!isAdmin() && !secs.length && route.area === "recursos") notes += `<p class="empty">Todavía no hay recursos publicados.</p>`;
    /* webs que ya tenían contenido: el plato de Harvard no se crea solo; un botón lo añade sin entrar en modo edición */
    if (isAdmin() && route.area === "planificacion" && !editing && secs.length && !S.items.some(i => (i.blocks || []).some(b => b.t === "plate"))) notes += `<button class="ed-add" data-act="plate-add" data-sid="${secs[0].id}" style="margin-bottom:24px">${ico("plato")} Añadir el plato de Harvard 3D</button>`;
    /* lo mismo para la guía del etiquetado, en Recursos */
    if (isAdmin() && route.area === "recursos" && !editing && secs.length && !hasLabel()) notes += `<button class="ed-add" data-act="label-add" data-sid="${secs[0].id}" style="margin-bottom:24px">${ico("etiqueta")} Añadir la guía del etiquetado</button>`;
    if (isAdmin() && route.area === "recursos" && !editing && secs.length && !hasNutri()) notes += `<button class="ed-add" data-act="nutri-add" data-sid="${secs[0].id}" style="margin-bottom:24px">${ico("nutri")} Añadir el apartado Nutri-Score</button>`;
    if (isAdmin() && route.area === "recursos" && !editing && secs.length && !hasDecide()) notes += `<button class="ed-add" data-act="decide-add" data-sid="${secs[0].id}" style="margin-bottom:24px">${ico("decide")} Añadir toma de decisiones en salud</button>`;
    if (isAdmin() && route.area === "recursos" && !editing && secs.length && !hasUltra()) notes += `<button class="ed-add" data-act="ultra-add" data-sid="${secs[0].id}" style="margin-bottom:24px">${ico("ultra")} Añadir ultraprocesados</button>`;
    if (isAdmin() && route.area === "recursos" && !editing && secs.length && !hasGbd()) notes += `<button class="ed-add" data-act="gbd-add" data-sid="${secs[0].id}" style="margin-bottom:24px">${ico("gbd")} Añadir muertes por dieta en España</button>`;
    if (isAdmin() && route.area === "recursos" && !editing && secs.length && !hasProte()) notes += `<button class="ed-add" data-act="prote-add" data-sid="${secs[0].id}" style="margin-bottom:24px">${ico("prote")} Añadir cuánta proteína necesitamos</button>`;
    if (isAdmin() && route.area === "recursos" && !editing && secs.length && !hasAzucar()) notes += `<button class="ed-add" data-act="azucar-add" data-sid="${secs[0].id}" style="margin-bottom:24px">${ico("azucar")} Añadir azúcar, edulcorantes o miel</button>`;
    if (isAdmin() && route.area === "recursos" && !editing && secs.length && !hasRefresco()) notes += `<button class="ed-add" data-act="refresco-add" data-sid="${secs[0].id}" style="margin-bottom:24px">${ico("refresco")} Añadir refresco cero o azucarado</button>`;
    if (isAdmin() && route.area === "recursos" && !editing && secs.length && !hasMatriz()) notes += `<button class="ed-add" data-act="matriz-add" data-sid="${secs[0].id}" style="margin-bottom:24px">${ico("matriz")} Añadir muchos nutrientes (reduccionismo)</button>`;
    if (isAdmin() && route.area === "recursos" && !editing && secs.length && !hasInflu()) notes += `<button class="ed-add" data-act="influ-add" data-sid="${secs[0].id}" style="margin-bottom:24px">${ico("influ")} Añadir desinformación en redes</button>`;
    if (isAdmin() && route.area === "recursos" && !editing && secs.length && !hasNatural()) notes += `<button class="ed-add" data-act="natural-add" data-sid="${secs[0].id}" style="margin-bottom:24px">${ico("natural")} Añadir ¿por ser natural?</button>`;
    if (isAdmin() && route.area === "planificacion" && !editing) notes += `<p class="empty">Esto lo ven todos los pacientes. La planificación de cada persona se prepara en Pacientes.</p>`;
    if (ro && !secs.length) notes += `<p class="empty">Todavía no hay ninguna semana para esta persona. Pulsa «Añadir semana» para preparar la primera.</p>`;
    const adds = ro
      ? `<div class="sec-actions"><button class="ed-add" data-act="week-add">${ico("plus")} Añadir semana</button>${editing ? `<button class="ed-add" data-act="sec-add">${ico("plus")} Añadir sección</button>` : ""}</div>`
      : editing ? `<div class="sec-actions"><button class="ed-add" data-act="sec-add">${ico("plus")} Añadir sección${route.area === "recursos" ? " (opcional)" : ""}</button></div>` : "";

    const title = words(a.title);
    const about = ro
      ? `<p>${esc(a.intro)}</p><p>${s.done} de ${s.total} documentos publicados completados por esta persona.</p>${secs.some(x => !x.published) ? `<p>Las semanas en borrador no las ve todavía.</p>` : ""}`
      : editing && isAdmin() ? `<textarea class="ed-text" data-f="area-intro" aria-label="Descripción de la página">${esc(intro(route.area))}</textarea>` : `<p>${RT(intro(route.area))}</p>`;
    return `<div class="page">
      <div class="col-main">
        ${editing || ro ? `<h1 class="title">${title}</h1>` : `<div class="title-row"><h1 class="title">${title}</h1>${contBtn()}</div>`}
        <div class="progress" role="progressbar" aria-label="Progreso" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pct}"><i style="transform:scaleX(${s.pct})"></i></div>
        <p class="progress-label"><span class="n">${s.done}</span> de ${s.total} completadas (<span class="p">${pct}</span>%)</p>
        ${notes}${secHtml}${adds}
      </div>
      <aside class="aside${route.area === "planificacion" ? " aside-lg" : ""}">${cover()}<div class="about"><h3>Acerca de</h3><span class="tag">${esc(a.tag)}</span>${about}</div></aside>
    </div>`;
  }

  /* ---------- vista: lista de pacientes (solo nutricionista) ---------- */
  function renderPatients() {
    const rows = S.patients.map(p => {
      const secs = S.sections.filter(s => s.area === "planificacion" && s.patient_id === p.id);
      const pub = secs.filter(s => s.published), draft = secs.length - pub.length;
      const items = pub.flatMap(s => itemsOf(s.id)), done = items.filter(i => ((S.allProgress[p.id] || {})[i.id] || {}).done).length;
      const name = patientName(p), q = (name + " " + (p.email || "")).toLowerCase();
      const stat = secs.length ? `${pub.length} ${pub.length === 1 ? "semana publicada" : "semanas publicadas"}${draft ? ` · ${draft} en borrador` : ""}` : "Sin semanas todavía";
      return `<a class="pat" href="#/pacientes/${p.id}" data-q="${esc(q)}">
        <span class="pat-avatar" aria-hidden="true">${esc(name.trim().charAt(0).toUpperCase() || "?")}</span>
        <span class="pat-main"><span class="pat-name">${esc(name)}</span><span class="pat-sub">${esc(p.email || "")}</span></span>
        <span class="pat-stat"><span>${stat}</span>${items.length ? `<span>${done}/${items.length} completados</span>` : ""}</span>
        ${ico("down", "pat-go")}</a>`;
    }).join("");
    return `<div class="page">
      <div class="col-main">
        <h1 class="title">${words("Pacientes")}</h1>
        ${S.patients.length ? `<label class="search"><span class="sr">Buscar paciente por nombre o correo</span><input type="search" class="search-input" data-f="pat-filter" placeholder="Buscar por nombre o correo" autocomplete="off"></label>
        <p class="progress-label"><span class="pat-count">${S.patients.length}</span> ${S.patients.length === 1 ? "paciente" : "pacientes"}</p>
        <div class="pat-list" role="list">${rows}</div>
        <p class="empty pat-none" hidden>Ningún paciente coincide con la búsqueda.</p>`
        : `<p class="empty">Todavía no hay pacientes. Cuando alguien cree su cuenta con tu enlace de invitación, aparecerá aquí.</p><button class="ed-add" data-act="copy-link">${ico("plus")} Crear enlace de invitación</button>`}
      </div>
      <aside class="aside">${cover()}<div class="about"><h3>Acerca de</h3><span class="tag">Solo para ti</span><p>Aquí entregas la planificación nutricional de cada persona. Entra en un paciente, añade su semana y publícala cuando esté lista.</p></div></aside>
    </div>`;
  }

  /* ---------- vista: documento ---------- */
  function renderDoc({ item, sec }) {
    const ro = inPatients();
    const chk = P(item.id).checks;
    const blocks = editing
      ? item.blocks.map((b, i) => `<div class="ed-row">
          <div class="ed-ctl"><select class="ed-select" data-f="blk-type" data-bi="${i}" aria-label="Tipo de bloque">${Object.entries(BTYPES).map(([k, v]) => `<option value="${k}" ${b.t === k ? "selected" : ""}>${v}</option>`).join("")}</select></div>
          <div class="ed-meta">${b.t === "p" ? `<textarea class="ed-text" data-f="blk-text" data-bi="${i}" aria-label="Texto">${esc(b.text)}</textarea>` : `<input class="ed-input" data-f="blk-text" data-bi="${i}" value="${esc(b.text)}" aria-label="${b.t === "file" ? "Nombre que verá el paciente" : b.t === "plate" ? "Texto sobre el plato (opcional)" : b.t === "label" || b.t === "nutri" || b.t === "decide" || b.t === "ultra" || b.t === "gbd" || b.t === "prote" || b.t === "azucar" || b.t === "refresco" || b.t === "matriz" ? "Texto antes de la guía (opcional)" : "Texto"}"${b.t === "plate" ? ' placeholder="Texto sobre el plato (opcional)"' : b.t === "label" || b.t === "nutri" || b.t === "decide" || b.t === "ultra" || b.t === "gbd" || b.t === "prote" || b.t === "azucar" || b.t === "refresco" || b.t === "matriz" ? ' placeholder="Texto antes de la guía (opcional)"' : ""}>`}
            ${["h", "p", "li"].includes(b.t) ? blkFmtEd(b, i) : ""}
            ${b.t === "plate" ? plateEditor(b, i) : ""}
            ${b.t === "label" ? labelEditor(b, i) : ""}
            ${b.t === "nutri" ? nutriEditor(b, i) : ""}${b.t === "decide" ? decideEditor(b, i) : ""}${b.t === "ultra" ? ultraEditor(b, i) : ""}${b.t === "gbd" ? gbdEditor(b, i) : ""}${b.t === "prote" ? proteEditor(b, i) : ""}${b.t === "azucar" ? azucarEditor(b, i) : ""}${b.t === "refresco" ? refrescoEditor(b, i) : ""}${b.t === "matriz" ? matrizEditor(b, i) : ""}${b.t === "natural" ? naturalEditor(b, i) : ""}${b.t === "influ" ? influEditor(b, i) : ""}
            ${b.t === "file" ? `<div class="file-edit">
              ${b.path ? `<span class="file-meta">${fileKind(b.mime, b.name)} · ${fmtSize(b.size || 0)} · <span class="file-name">${esc(b.name)}</span></span>` : `<span class="file-meta">Sin archivo todavía</span>`}
              <label class="ed-add">${ico("plus")} ${b.path ? "Cambiar archivo" : "Subir PDF o Word"}<input type="file" hidden accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document" data-f="blk-file" data-bi="${i}"></label>
            </div>` : ""}</div>
          <div class="ed-ctl"><button class="mini" data-act="blk-up" data-bi="${i}" aria-label="Subir" ${i === 0 ? "disabled" : ""}>${ico("up")}</button>
            <button class="mini" data-act="blk-down" data-bi="${i}" aria-label="Bajar" ${i === item.blocks.length - 1 ? "disabled" : ""}>${ico("down")}</button>
            <button class="mini danger" data-act="blk-del" data-bi="${i}" aria-label="Eliminar bloque">${ico("trash")}</button></div></div>`).join("")
        + `<div class="ed-bar" style="margin-top:12px">${Object.entries(BTYPES).map(([k, v]) => `<button class="ed-add" data-act="blk-add" data-t="${k}">${ico("plus")} ${v}</button>`).join("")}</div>`
      : item.blocks.map((b, i) => {
          if (b.t === "h") return `<h2 class="blk-h"${blkFmt(b)}>${RT(b.text)}</h2>`;
          if (b.t === "li") return `<p class="blk-li"${blkFmt(b)}>${RT(b.text)}</p>`;
          if (b.t === "plate") return plateHtml(b, i);
          if (b.t === "label") return labelHtml(b, i);
          if (b.t === "nutri") return nutriHtml(b, i);
          if (b.t === "decide") return decideHtml(b, i);
          if (b.t === "ultra") return ultraHtml(b, i);
          if (b.t === "gbd") return gbdHtml(b, i);
          if (b.t === "prote") return proteHtml(b, i);
          if (b.t === "azucar") return azucarHtml(b, i);
          if (b.t === "refresco") return refrescoHtml(b, i);
          if (b.t === "matriz") return matrizHtml(b, i);
          if (b.t === "natural") return naturalHtml(b, i);
          if (b.t === "influ") return influHtml(b, i);
          if (b.t === "file") {
            if (!b.path) return "";
            return `<button class="file-card" data-act="open-file" data-bi="${i}" ${DEMO ? "disabled" : ""}>
              <span class="file-tag">${fileKind(b.mime, b.name)}</span>
              <span class="file-body"><span class="file-title">${RT(b.text || b.name)}</span><span class="file-meta">${fmtSize(b.size || 0)} · ${DEMO ? "Disponible con la base de datos conectada" : "Abrir o descargar"}</span></span>
              ${ico("down", "file-dl")}</button>`;
          }
          if (b.t === "check") { const on = !!chk[bk(b, i)]; return `<div class="blk-check ${on ? "on" : ""}"><button class="check" data-act="toggle-block" data-bi="${i}" aria-pressed="${on}" ${ro ? "disabled" : ""} aria-label="Marcar «${esc(PL(b.text))}»"><span class="circle">${ico("check")}</span></button><span class="txt">${RT(b.text)}</span></div>`; }
          return `<p class="blk-p"${blkFmt(b)}>${RT(b.text)}</p>`;
        }).join("");
    const title = editing ? `<input class="ed-input" data-f="item-title" data-iid="${item.id}" value="${esc(item.title)}" aria-label="Título">` : richTitle(item.title);
    const checks = item.blocks.map((b, i) => [b, i]).filter(([b]) => b.t === "check"), cd = checks.filter(([b, i]) => chk[bk(b, i)]).length;
    return `<article class="doc${item.blocks.some(b => b.t === "plate" || b.t === "label" || b.t === "nutri" || b.t === "decide" || b.t === "ultra" || b.t === "gbd" || b.t === "prote" || b.t === "azucar" || b.t === "refresco" || b.t === "matriz" || b.t === "natural" || b.t === "influ") ? " doc-wide" : ""}">
      <p class="crumb">${esc(area().title)}${(sec.title || "").trim() === area().title.trim() ? "" : ` · ${esc(PL(sec.title))}`}${checks.length ? ` · <span class="cc">${cd}/${checks.length}</span> en la cesta` : ""}${!sec.published && isAdmin() ? ` · <span class="pill draft">Borrador</span>` : ""}</p>
      <h1 class="title">${title}</h1>
      <div class="body">${blocks}</div>
      <div class="doc-actions">
        ${ro
          ? `<p class="file-meta">${P(item.id).done ? "Completado por el paciente" : "El paciente aún no lo ha marcado como completado"}</p>`
          : `<button class="btn-line ${prog(item.id).done ? "on" : ""}" data-act="doc-done">${ico("check")} ${prog(item.id).done ? "Completado" : "Marcar como completado"}</button>
        ${checks.length && !editing ? `<button class="btn-line" data-act="uncheck-all">Vaciar la cesta</button>` : ""}${editing ? "" : contBtn("btn-line")}`}
      </div></article>`;
  }

  /* ---------- render y movimiento ---------- */
  function render(animate = true, focusSel = null) {
    if (mm) { mm.revert(); mm = null; }
    if (MO) MO.resetReveal();
    disposePlates(); disposeLabels(); disposeNutris(); disposeDecides(); disposeUltras(); disposeGbds(); disposeProtes(); disposeAzucars(); disposeRefrescos(); disposeMatrizs(); disposeNaturals(); disposeInflus();
    if (inPatients() && !isAdmin()) { location.hash = "#/planificacion"; return; }
    if (inPatients() && route.patientId && !patientById(route.patientId)) { location.hash = "#/pacientes"; return; }
    const f = route.itemId ? findItem(route.itemId) : null;
    if (route.itemId && (!f || (inPatients() && f.sec.patient_id !== route.patientId))) { location.hash = base(); return; }
    const patientList = inPatients() && !route.patientId;
    $("#view").innerHTML = patientList ? renderPatients() : f ? renderDoc(f) : renderList();
    $$(".nav-item").forEach(n => n.dataset.nav === route.area ? n.setAttribute("aria-current", "page") : n.removeAttribute("aria-current"));
    $("#btn-back").hidden = !(route.itemId || (inPatients() && route.patientId));
    $("#edit-pill").hidden = !editing;
    /* sin «Volver» ni «Modo edición», la barra superior se recoge (styles.css: .topbar.is-empty) */
    $("#topbar").classList.toggle("is-empty", $("#btn-back").hidden && !editing);
    document.title = (patientList ? "Pacientes" : (f ? PL(f.item.title) + " · " : "") + area().title) + " · Infórmate Academia";
    moveInk();
    if (f && !editing) { mountPlates(); mountLabels(); mountNutris(); mountDecides(); mountUltras(); mountGbds(); mountProtes(); mountAzucars(); mountRefrescos(); mountMatrizs(); mountNaturals(); mountInflus(); if (window.academiaFijos) $$("[data-bi] > .lbl").forEach(r => window.academiaFijos.apply(r, f.item.blocks[+r.parentElement.dataset.bi].slides)); }
    /* bloques del documento que empiezan por debajo de la pantalla: entran al hacer scroll
       (.gb-host no: es un recorrido tan alto que nunca llega a verse el 8 % que pide reveal, y se quedaría oculto) */
    if (f && !editing && animate && MO) MO.reveal($$(".body > *:not(.gb-host), .doc-actions"));
    if (animate) motion(!!f, patientList);
    if (focusSel) { const el = focusSel.startsWith("LAST:") ? $$(focusSel.slice(5)).pop() : $(focusSel); if (el) el.focus(); }
  }

  /* pestañas que se deslizan en pantallas muy estrechas: se difumina el borde por el que hay más (styles.css) */
  const navEl = $(".nav");
  const navEdges = () => { const l = navEl.scrollLeft, m = navEl.scrollWidth - navEl.clientWidth; navEl.classList.toggle("more-l", m > 1 && l > 2); navEl.classList.toggle("more-r", m > 1 && l < m - 2); };
  navEl.addEventListener("scroll", navEdges, { passive: true });
  /* la «tinta» del menú se desliza a la entrada activa: en vertical en el ordenador y en horizontal en el móvil */
  let inkReady = false;
  function moveInk(instant = false) {
    const ink = $(".nav-ink"), act = $('.nav-item[aria-current="page"]');
    if (!ink || !act || getComputedStyle(ink).display === "none" || !act.offsetWidth) return;
    const to = { x: act.offsetLeft, y: act.offsetTop, width: act.offsetWidth, height: act.offsetHeight };
    if (hasGsap && !calm() && inkReady && !instant) gsap.to(ink, { ...to, duration: .38, ease: EZ.out, overwrite: true });
    else if (hasGsap) gsap.set(ink, to);
    else Object.assign(ink.style, { transform: `translate(${to.x}px, ${to.y}px)`, width: to.width + "px", height: to.height + "px" });
    inkReady = true;
    /* pantallas muy estrechas: la fila de pestañas se desliza en horizontal y la activa queda a la vista */
    const nav = act.parentElement;
    if (nav.scrollWidth > nav.clientWidth + 1) nav.scrollTo({ left: act.offsetLeft - (nav.clientWidth - act.offsetWidth) / 2, behavior: calm() || instant ? "auto" : "smooth" });
    navEdges();
  }

  /* entrada de cada vista: título palabra a palabra, la barra de progreso se llena, el contenido llega en cascada */
  function motion(isDoc, isPatients = false) {
    if (!hasGsap) return;
    const t0 = "enter" in document.body.dataset ? .2 : 0;   /* primera carga: primero entra la hoja (styles.css) */
    mm = gsap.matchMedia();
    mm.add("(prefers-reduced-motion: no-preference)", () => {
      const tl = gsap.timeline({ defaults: { ease: EZ.out }, delay: t0 });
      tl.from(".title .w", { yPercent: 60, autoAlpha: 0, duration: .75, stagger: .05 });
      /* clearProps: al terminar no queda ningún transform en línea (así siguen funcionando :hover, :active y los paneles fijos) */
      const C = { clearProps: "transform" };
      if (isPatients) {
        tl.from(".search, .col-main > .progress-label, .col-main > .empty, .col-main > .ed-add", { y: 8, autoAlpha: 0, duration: .5, stagger: .06, ...C }, .12)
          .from(".pat", { y: 12, autoAlpha: 0, duration: .5, stagger: { each: .045, amount: .45 }, ...C }, .2)
          .from(".aside", { y: 18, autoAlpha: 0, duration: .75, ...C }, .1)
          .from(".cover img", { scale: 1.08, duration: 1.4 }, .1);
        if (MO) MO.count($(".pat-count"), { dur: 700, delay: t0 * 1000 + 150 });
      } else if (!isDoc) {
        tl.from(".progress i", { scaleX: 0, duration: 1.05, ease: EZ.inOut }, .1)
          .from(".progress-label", { autoAlpha: 0, y: 6, duration: .5, ...C }, .14)
          .from(".title-row .btn-continue", { autoAlpha: 0, x: -6, duration: .5, ...C }, .3)
          .from(".sec-body", { autoAlpha: 0, duration: .6, stagger: .09 }, .24)   /* la línea de cada sección llega con su cabecera */
          .from(".col-main > .empty, .col-main > .ed-add, .sec-head, .item, .ed-item, .sec-body > .ed-bar, .sec-actions", { y: 12, autoAlpha: 0, duration: .55, stagger: { each: .045, amount: .5 }, ...C }, .2)
          .from(".aside", { y: 18, autoAlpha: 0, duration: .75, ...C }, .1)
          .from(".cover img", { scale: 1.08, duration: 1.4 }, .1);
        if (MO) { const o = { dur: 1000, delay: t0 * 1000 + 100 }; MO.count($(".progress-label .n"), o); MO.count($(".progress-label .p"), o); }
        if (window.ScrollTrigger) gsap.fromTo(".cover img", { scale: 1 }, { scale: 1.08, ease: "none", scrollTrigger: { trigger: "#view", start: "top top", end: "bottom bottom", scrub: .6 } });
      } else {
        /* los bloques que quedan por debajo de la pantalla entran después, al hacer scroll (.rv) */
        const vis = $$(".body > *, .doc-actions").filter(el => !el.classList.contains("rv"));
        tl.from(".crumb", { autoAlpha: 0, y: 6, duration: .5 }, 0);
        if (vis.length) tl.from(vis, { y: 14, autoAlpha: 0, duration: .6, stagger: { each: .05, amount: .45 }, clearProps: "transform" }, .18);
      }
    });
  }

  function setProgress() {
    const s = stats(dArea()), bar = $(".progress i"), pct = Math.round(s.pct * 100);
    if (!bar) return;
    $(".progress").setAttribute("aria-valuenow", pct);
    const n = $(".progress-label .n"), p = $(".progress-label .p"), n0 = parseInt(n.textContent, 10) || 0, p0 = parseInt(p.textContent, 10) || 0;
    n.textContent = s.done; p.textContent = pct;
    if (calm()) { bar.style.transform = `scaleX(${s.pct})`; return; }
    gsap.to(bar, { scaleX: s.pct, duration: .6, ease: EZ.out, overwrite: true });
    if (MO) { MO.count(n, { from: n0, dur: 420 }); MO.count(p, { from: p0, dur: 600 }); }
  }
  /* la casilla «late» una vez al marcarse */
  const pop = (el, on) => play(el, on ? [{ transform: "scale(.82)" }, { transform: "scale(1.1)", offset: .55 }, { transform: "scale(1)" }] : [{ transform: "scale(.9)" }, { transform: "scale(1)" }], { duration: on ? 420 : 220, easing: EC.out });

  /* ---------- acciones ---------- */
  const move = (arr, i, d) => { const j = i + d; if (j < 0 || j >= arr.length) return false; [arr[i], arr[j]] = [arr[j], arr[i]]; return true; };
  const renumber = (list, table) => list.forEach((x, i) => { if (x.pos !== i) { x.pos = i; touch(table, x); } });
  const sibs = sec => S.sections.filter(s => s.area === sec.area && s.patient_id === sec.patient_id).sort(byPos);
  const curItem = () => (route.itemId ? findItem(route.itemId) : null);
  const saveProg = id => run(() => B.progress(id));

  function removeFile(path) { if (!DEMO && path) sb.storage.from("academia").remove([path]).then(({ error }) => { if (error) console.error(error); }); }

  async function uploadBlockFile(el) {
    const file = el.files && el.files[0];
    el.value = "";
    if (!file) return;
    if (!FILE_OK.test(file.name)) return toast("Solo se admiten PDF o Word (.pdf, .doc, .docx)", 4500);
    if (file.size > MAX_FILE) return toast("El archivo supera 20 MB. Compártelo más pequeño.", 4500);
    if (DEMO) return toast("Para subir archivos, conecta la base de datos (ver GUIA.md).", 5000);
    const item = curItem().item, b = item.blocks[+el.dataset.bi];
    const safe = file.name.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^\w.-]+/g, "_");
    const path = `${item.id}/${uid()}-${safe}`;
    setStatus("Subiendo archivo…");
    const { error } = await sb.storage.from("academia").upload(path, file, { contentType: file.type || "application/octet-stream", upsert: false });
    if (error) { setStatus("Error al subir", true); return toast("No se pudo subir el archivo: " + error.message, 6000); }
    const old = b.path;
    Object.assign(b, { path, name: file.name, mime: file.type || (/\.pdf$/i.test(file.name) ? "application/pdf" : "application/msword"), size: file.size });
    if (!b.text) b.text = file.name.replace(/\.\w+$/, "");
    touch("acad_items", item); await flush();
    if (old) removeFile(old);
    render(false);
    toast("Archivo subido. Ya lo pueden abrir los pacientes con acceso.", 4000);
  }

  /* El plato vive en su sección «El plato de Harvard» dentro de Planificación nutricional.
     Si quedó en Recursos o en la bienvenida (versiones anteriores), se mueve sin perder sus textos; la sección se crea si no existe. */
  const PLATE_SECTION = "El plato de Harvard";
  async function movePlateToPlanning() {
    if (!isAdmin()) return false;
    const plateItem = S.items.find(i => (i.blocks || []).some(b => b.t === "plate"));
    if (!plateItem) return false;
    /* vale cualquier sección general de Planificación cuyo título mencione «Harvard» (p. ej. «Plato de Harvard» o «Plato Harvard») */
    const isPlateSec = s => s.area === "planificacion" && s.patient_id === null && /harvard/i.test(PL(s.title || ""));
    const cur = S.sections.find(s => s.id === plateItem.section_id) || {};
    if (isPlateSec(cur)) return false;
    let dest = S.sections.filter(isPlateSec).sort(byPos)[0];
    if (!dest) {
      const gen = S.sections.filter(s => s.area === "planificacion" && s.patient_id === null);
      dest = { id: uid(), area: "planificacion", patient_id: null, title: PLATE_SECTION, pos: gen.length, published: true };
      S.sections.push(dest); touch("acad_sections", dest);
    }
    const pos = Math.max(-1, ...itemsOf(dest.id).map(x => x.pos)) + 1;
    Object.assign(plateItem, { section_id: dest.id, pos });
    touch("acad_items", plateItem); await flush();
    return true;
  }

  const acts = {
    "toggle-item"(el) {
      const p = ensureProg(el.dataset.iid); p.done = !p.done;
      el.setAttribute("aria-pressed", p.done); el.closest(".item").classList.toggle("done", p.done);
      pop(el.querySelector(".circle"), p.done);
      const sec = S.sections.find(s => s.id === findItem(el.dataset.iid).sec.id), c = el.closest(".sec").querySelector(".sec-count");
      if (c) { c.textContent = `${itemsOf(sec.id).filter(i => prog(i.id).done).length}/${itemsOf(sec.id).length}`; play(c, [{ transform: "scale(1.14)" }, { transform: "scale(1)" }], { duration: 280, easing: EC.out }); }
      setProgress(); saveProg(el.dataset.iid);
    },
    "sec-toggle"(el) {
      const id = el.dataset.sid; closed.has(id) ? closed.delete(id) : closed.add(id);
      const box = el.closest(".sec"), body = $("#body-" + id), isC = closed.has(id);
      el.setAttribute("aria-expanded", !isC); box.classList.toggle("closed", isC);
      /* acordeón: la sección se pliega y se despliega con su altura, sin saltos; si se pulsa a medias, sigue desde donde está */
      const cur = body.hidden ? 0 : body.getBoundingClientRect().height;
      if (body._a) { body._a.cancel(); body._a = null; }
      if (calm() || !body.animate) { body.hidden = isC; return; }
      body.hidden = false;
      const end = isC ? 0 : body.getBoundingClientRect().height;
      body.style.overflow = "hidden";
      const a = body._a = body.animate([{ height: cur + "px", opacity: isC || cur ? 1 : 0 }, { height: end + "px", opacity: isC ? 0 : 1 }], { duration: isC ? 220 : 340, easing: EC.out });
      a.onfinish = () => { body._a = null; body.style.overflow = ""; if (isC) body.hidden = true; };
      if (!isC) gsap.from(body.querySelectorAll(".item"), { y: -6, autoAlpha: 0, duration: .34, stagger: .035, ease: EZ.out, clearProps: "transform,opacity,visibility" });
    },
    "toggle-block"(el) {
      const f = curItem(), i = +el.dataset.bi, b = f.item.blocks[i], p = ensureProg(f.item.id);
      p.checks[bk(b, i)] = !p.checks[bk(b, i)];
      el.setAttribute("aria-pressed", !!p.checks[bk(b, i)]); el.closest(".blk-check").classList.toggle("on", !!p.checks[bk(b, i)]);
      pop(el.querySelector(".circle"), !!p.checks[bk(b, i)]);
      const ch = f.item.blocks.map((x, j) => [x, j]).filter(([x]) => x.t === "check"), cc = $(".cc");
      if (cc) cc.textContent = `${ch.filter(([x, j]) => p.checks[bk(x, j)]).length}/${ch.length}`;
      saveProg(f.item.id);
    },
    "uncheck-all"() { const f = curItem(); ensureProg(f.item.id).checks = {}; saveProg(f.item.id); render(false); toast("Cesta vaciada"); },
    "doc-done"(el) { const f = curItem(), p = ensureProg(f.item.id); p.done = !p.done; saveProg(f.item.id);
      el.classList.toggle("on", p.done); el.innerHTML = `${ico("check")} ${p.done ? "Completado" : "Marcar como completado"}`;   /* sin repintar: así el plato 3D no se reinicia */
      toast(p.done ? "Marcado como completado" : "Marcado como pendiente"); },

    seed() { run(async () => {
      const d = window.academiaSeed[route.area](); S.sections.push(...d.sections); S.items.push(...d.items);
      d.sections.forEach(x => touch("acad_sections", x)); d.items.forEach(x => touch("acad_items", x)); await flush(); render(false); toast("Contenido inicial creado");
    }); },
    "sec-add"() { run(async () => {
      const patient = inPatients() ? S.viewPatient : null;
      const sec = { id: uid(), area: dArea(), patient_id: patient, title: "Nueva sección", pos: S.sections.filter(s => s.area === dArea() && s.patient_id === patient).length, published: patient === null };
      S.sections.push(sec); touch("acad_sections", sec); await flush(); render(false, "LAST:[data-f=sec-title]");
    }); },
    "week-add"() { run(async () => {
      if (!S.viewPatient) return;
      const mine = S.sections.filter(s => s.area === "planificacion" && s.patient_id === S.viewPatient);
      const n = Math.max(0, ...mine.map(s => +((/^Semana (\d+)/.exec(PL(s.title)) || [])[1] || 0))) + 1;
      const w = window.academiaSeed.week(n, S.viewPatient); w.sections[0].pos = mine.length;
      S.sections.push(...w.sections); S.items.push(...w.items);
      w.sections.forEach(x => touch("acad_sections", x)); w.items.forEach(x => touch("acad_items", x)); await flush(); render(false);
      toast(`Semana ${n} creada en borrador. Edítala y pulsa «Borrador» para publicarla.`, 5000);
    }); },
    "copy-link"() { copyRegLink(); },
    "plate-add"(el) { run(async () => {
      const sec = S.sections.find(x => x.id === el.dataset.sid), it = window.academiaSeed.harvard(sec, itemsOf(sec.id).length);
      S.items.push(it); touch("acad_items", it); await flush(); render(false); toast("Plato de Harvard añadido. Ábrelo para editar sus textos.", 4500);
    }); },
    "label-add"(el) { run(async () => {
      const sec = S.sections.find(x => x.id === el.dataset.sid), it = window.academiaSeed.etiquetado(sec, itemsOf(sec.id).length);
      S.items.push(it); touch("acad_items", it); await flush(); render(false); toast("Guía del etiquetado añadida. Ábrela para editar sus textos.", 4500);
    }); },
    "nutri-add"(el) { run(async () => {
      const sec = S.sections.find(x => x.id === el.dataset.sid), it = window.academiaSeed.nutriscore(sec, itemsOf(sec.id).length);
      S.items.push(it); touch("acad_items", it); await flush(); render(false); toast("Apartado Nutri-Score añadido. Ábrelo para editar sus textos.", 4500);
    }); },
    "decide-add"(el) { run(async () => {
      const sec = S.sections.find(x => x.id === el.dataset.sid), it = window.academiaSeed.decisiones(sec, itemsOf(sec.id).length);
      S.items.push(it); touch("acad_items", it); await flush(); render(false); toast("Toma de decisiones añadida. Ábrela para editar sus textos.", 4500);
    }); },
    "ultra-add"(el) { run(async () => {
      const sec = S.sections.find(x => x.id === el.dataset.sid), it = window.academiaSeed.ultraprocesados(sec, itemsOf(sec.id).length);
      S.items.push(it); touch("acad_items", it); await flush(); render(false); toast("Ultraprocesados añadido. Ábrelo para editar sus textos.", 4500);
    }); },
    "gbd-add"(el) { run(async () => {
      const sec = S.sections.find(x => x.id === el.dataset.sid), it = window.academiaSeed.gbd(sec, itemsOf(sec.id).length);
      S.items.push(it); touch("acad_items", it); await flush(); render(false); toast("Muertes por dieta en España añadido. Ábrelo para editar sus textos.", 4500);
    }); },
    "prote-add"(el) { run(async () => {
      const sec = S.sections.find(x => x.id === el.dataset.sid), it = window.academiaSeed.proteina(sec, itemsOf(sec.id).length);
      S.items.push(it); touch("acad_items", it); await flush(); render(false); toast("Cuánta proteína necesitamos añadido. Ábrelo para editar sus textos.", 4500);
    }); },
    "azucar-add"(el) { run(async () => {
      const sec = S.sections.find(x => x.id === el.dataset.sid), it = window.academiaSeed.azucar(sec, itemsOf(sec.id).length);
      S.items.push(it); touch("acad_items", it); await flush(); render(false); toast("Azúcar, edulcorantes o miel añadido. Ábrelo para editar sus textos.", 4500);
    }); },
    "refresco-add"(el) { run(async () => {
      const sec = S.sections.find(x => x.id === el.dataset.sid), it = window.academiaSeed.refresco(sec, itemsOf(sec.id).length);
      S.items.push(it); touch("acad_items", it); await flush(); render(false); toast("Refresco cero o azucarado añadido. Ábrelo para editar sus textos.", 4500);
    }); },
    "azucar-reset"(el) { const it = curItem().item, b = it.blocks[+el.dataset.bi]; b.slides = window.academiaSeed.azucarSlides(); touch("acad_items", it); render(false); toast("Textos de ejemplo restaurados"); },
    "refresco-reset"(el) { const it = curItem().item, b = it.blocks[+el.dataset.bi]; b.slides = window.academiaSeed.refrescoSlides(); touch("acad_items", it); render(false); toast("Textos de ejemplo restaurados"); },
    "matriz-add"(el) { run(async () => {
      const sec = S.sections.find(x => x.id === el.dataset.sid), it = window.academiaSeed.matriz(sec, itemsOf(sec.id).length);
      S.items.push(it); touch("acad_items", it); await flush(); render(false); toast("Recurso de los nutrientes añadido. Ábrelo para editar sus textos.", 4500);
    }); },
    "matriz-reset"(el) { const it = curItem().item, b = it.blocks[+el.dataset.bi]; b.slides = window.academiaSeed.matrizSlides(); touch("acad_items", it); render(false); toast("Textos de ejemplo restaurados"); },
    "natural-add"(el) { run(async () => {
      const sec = S.sections.find(x => x.id === el.dataset.sid), it = window.academiaSeed.natural(sec, itemsOf(sec.id).length);
      S.items.push(it); touch("acad_items", it); await flush(); render(false); toast("Recurso «por ser natural» añadido. Ábrelo para editar sus textos.", 4500);
    }); },
    "influ-add"(el) { run(async () => {
      const sec = S.sections.find(x => x.id === el.dataset.sid), it = window.academiaSeed.influ(sec, itemsOf(sec.id).length);
      S.items.push(it); touch("acad_items", it); await flush(); render(false); toast("Recurso de desinformación en redes añadido. Ábrelo para editar sus textos.", 4500);
    }); },
    "influ-reset"(el) { const it = curItem().item, b = it.blocks[+el.dataset.bi]; b.slides = window.academiaSeed.influSlides(); touch("acad_items", it); render(false); toast("Textos de ejemplo restaurados"); },
    "natural-reset"(el) { const it = curItem().item, b = it.blocks[+el.dataset.bi]; b.slides = window.academiaSeed.naturalSlides(); touch("acad_items", it); render(false); toast("Textos de ejemplo restaurados"); },
    "prote-reset"(el) { const it = curItem().item, b = it.blocks[+el.dataset.bi]; b.slides = window.academiaSeed.proteSlides(); touch("acad_items", it); render(false); toast("Textos de ejemplo restaurados"); },
    "gbd-reset"(el) { const it = curItem().item, b = it.blocks[+el.dataset.bi]; b.slides = window.academiaSeed.gbdSlides(); touch("acad_items", it); render(false); toast("Textos de ejemplo restaurados"); },
    "ultra-reset"(el) { const it = curItem().item, b = it.blocks[+el.dataset.bi]; b.slides = window.academiaSeed.ultraSlides(); touch("acad_items", it); render(false); toast("Textos de ejemplo restaurados"); },
    "decide-reset"(el) { const it = curItem().item, b = it.blocks[+el.dataset.bi]; b.slides = window.academiaSeed.decideSlides(); touch("acad_items", it); render(false); toast("Textos de ejemplo restaurados"); },
    "nutri-reset"(el) { const it = curItem().item, b = it.blocks[+el.dataset.bi]; b.slides = window.academiaSeed.nutriSlides(); touch("acad_items", it); render(false); toast("Textos de ejemplo restaurados"); },
    "fmt-reset"(el) {
      const it = curItem().item, b = it.blocks[+el.dataset.bi], list = (el.dataset.kind === "nutri" ? nutriOf : el.dataset.kind === "decide" ? decideOf : el.dataset.kind === "ultra" ? ultraOf : el.dataset.kind === "gbd" ? gbdOf : el.dataset.kind === "prote" ? proteOf : el.dataset.kind === "azucar" ? azucarOf : el.dataset.kind === "refresco" ? refrescoOf : el.dataset.kind === "natural" ? naturalOf : el.dataset.kind === "influ" ? influOf : el.dataset.kind === "matriz" ? matrizOf : slidesOf)(b).map(({ name, ...s }) => s);
      const s = list.find(x => x.id === el.dataset.sid); ["tsize", "tcolor", "size", "color"].forEach(k => delete s[k]);
      b.slides = list; touch("acad_items", it); render(false); toast("Letra restablecida");
    },
    "blk-fmt-reset"(el) { const it = curItem().item, b = it.blocks[+el.dataset.bi]; delete b.size; delete b.color; touch("acad_items", it); render(false); toast("Letra restablecida"); },
    "label-reset"(el) { const it = curItem().item, b = it.blocks[+el.dataset.bi]; b.slides = window.academiaSeed.labelSlides(); touch("acad_items", it); render(false); toast("Textos de ejemplo restaurados"); },
    "plate-reset"(el) { const it = curItem().item, b = it.blocks[+el.dataset.bi]; b.zones = window.academiaSeed.plateZones(); touch("acad_items", it); render(false); toast("Textos de ejemplo restaurados"); },
    "sec-pub"(el) { const s = S.sections.find(x => x.id === el.dataset.sid); s.published = !s.published; touch("acad_sections", s); flush(); render(false); toast(s.published ? "Publicada: el paciente ya la ve" : "En borrador: el paciente no la ve"); },
    "sec-del"(el) { run(async () => {
      const id = el.dataset.sid; S.sections = S.sections.filter(x => x.id !== id); S.items = S.items.filter(x => x.section_id !== id);
      [...dirty].forEach(([k, j]) => { if (j.row.id === id || j.row.section_id === id) dirty.delete(k); });
      render(false); await B.del("acad_sections", id); toast("Sección eliminada");
    }); },
    "sec-up"(el) { const s = S.sections.find(x => x.id === el.dataset.sid), l = sibs(s); move(l, l.indexOf(s), -1); renumber(l, "acad_sections"); flush(); render(false); },
    "sec-down"(el) { const s = S.sections.find(x => x.id === el.dataset.sid), l = sibs(s); move(l, l.indexOf(s), 1); renumber(l, "acad_sections"); flush(); render(false); },
    "item-add"(el) { run(async () => {
      const sec = S.sections.find(x => x.id === el.dataset.sid), id = uid();
      const it = { id, section_id: sec.id, pos: itemsOf(sec.id).length, type: dArea() === "planificacion" ? "nota" : "recurso", title: "Nuevo documento", blocks: [window.academiaSeed.block("p", "")] };
      S.items.push(it); touch("acad_items", it); await flush(); render(false, `[data-iid="${id}"][data-f=item-title]`);
    }); },
    "item-del"(el) { run(async () => {
      const id = el.dataset.iid, f = findItem(id), secId = f.sec.id;
      S.items = S.items.filter(x => x.id !== id); dirty.delete("acad_items:" + id); delete S.progress[id];
      renumber(itemsOf(secId), "acad_items"); render(false);
      await B.del("acad_items", id); await flush(); toast("Documento eliminado");
    }); },
    "item-up"(el) { const f = findItem(el.dataset.iid), l = itemsOf(f.sec.id); move(l, l.indexOf(f.item), -1); renumber(l, "acad_items"); flush(); render(false); },
    "item-down"(el) { const f = findItem(el.dataset.iid), l = itemsOf(f.sec.id); move(l, l.indexOf(f.item), 1); renumber(l, "acad_items"); flush(); render(false); },
    "blk-add"(el) { const f = curItem(), t = el.dataset.t; const nb = window.academiaSeed.block(t, ""); if (t === "plate") nb.zones = window.academiaSeed.plateZones(); if (t === "label") nb.slides = window.academiaSeed.labelSlides(); if (t === "nutri") nb.slides = window.academiaSeed.nutriSlides(); if (t === "decide") nb.slides = window.academiaSeed.decideSlides(); if (t === "ultra") nb.slides = window.academiaSeed.ultraSlides(); if (t === "gbd") nb.slides = window.academiaSeed.gbdSlides(); if (t === "prote") nb.slides = window.academiaSeed.proteSlides(); if (t === "azucar") nb.slides = window.academiaSeed.azucarSlides(); if (t === "refresco") nb.slides = window.academiaSeed.refrescoSlides(); if (t === "natural") nb.slides = window.academiaSeed.naturalSlides(); if (t === "influ") nb.slides = window.academiaSeed.influSlides(); if (t === "matriz") nb.slides = window.academiaSeed.matrizSlides(); f.item.blocks.push(nb); touch("acad_items", f.item); render(false, "LAST:.ed-row [data-f=blk-text]"); },
    "blk-del"(el) { const f = curItem(), b = f.item.blocks[+el.dataset.bi]; if (b.path) removeFile(b.path); f.item.blocks.splice(+el.dataset.bi, 1); touch("acad_items", f.item); render(false); },
    async "open-file"(el) {
      const b = curItem().item.blocks[+el.dataset.bi];
      if (!b || !b.path) return;
      const w = window.open("", "_blank", "noopener");
      const { data, error } = await sb.storage.from("academia").createSignedUrl(b.path, 3600, { download: b.name });
      if (error || !data) { if (w) w.close(); toast("No se pudo abrir el archivo: " + (error ? error.message : "sin respuesta"), 5000); return; }
      if (w) w.location = data.signedUrl; else location.href = data.signedUrl;
    },
    "blk-up"(el) { const f = curItem(); move(f.item.blocks, +el.dataset.bi, -1); touch("acad_items", f.item); render(false); },
    "blk-down"(el) { const f = curItem(); move(f.item.blocks, +el.dataset.bi, 1); touch("acad_items", f.item); render(false); }
  };
  const ARM = new Set(["sec-del", "item-del", "plate-reset", "label-reset", "nutri-reset", "decide-reset", "ultra-reset", "gbd-reset", "prote-reset", "azucar-reset", "refresco-reset", "matriz-reset", "natural-reset", "influ-reset"]);

  $("#view").addEventListener("click", e => {
    const el = e.target.closest("[data-act]"); if (!el || !acts[el.dataset.act]) return;
    if (ARM.has(el.dataset.act) && !el.classList.contains("armed")) {
      el.classList.add("armed"); el.setAttribute("aria-label", "Confirmar: eliminar");
      clearTimeout(el._t); el._t = setTimeout(() => el.classList.remove("armed"), 3500); return;
    }
    acts[el.dataset.act](el);
  });

  $("#view").addEventListener("input", e => {
    const el = e.target, f = el.dataset.f; if (!f || !isAdmin()) return;
    if (f === "pat-filter") {
      const q = el.value.trim().toLowerCase(); let n = 0;
      $$(".pat").forEach(r => { const hit = !q || r.dataset.q.includes(q); r.hidden = !hit; if (hit) n++; });
      $(".pat-none").hidden = n > 0; $(".pat-count").textContent = n;
      return;
    }
    if (f === "area-intro") { S.settings["intro:" + route.area] = el.value; touch("acad_settings", { key: "intro:" + route.area, value: el.value }); return; }
    if (f === "sec-title") { const s = S.sections.find(x => x.id === el.dataset.sid); s.title = el.value; touch("acad_sections", s); }
    else if (f === "item-title") { const it = S.items.find(x => x.id === el.dataset.iid); it.title = el.value; touch("acad_items", it); }
    else if (f === "plate-field") {
      const it = curItem().item, b = it.blocks[+el.dataset.bi]; b.zones = zonesOf(b);
      b.zones.find(z => z.id === el.dataset.zid)[el.dataset.k] = el.value; touch("acad_items", it);
    }
    else if (f === "blk-fmt") {
      const it = curItem().item; it.blocks[+el.dataset.bi][el.dataset.k] = el.value; fixOut(el); touch("acad_items", it);
    }
    else if (f === "gbd-field") {
      fixOut(el);
      const it = curItem().item, b = it.blocks[+el.dataset.bi]; b.slides = gbdOf(b).map(({ name, ...s }) => s);
      b.slides.find(s => s.id === el.dataset.sid)[el.dataset.k] = el.value; touch("acad_items", it);
      gbdEdRefresh(el.dataset.bi, el.dataset.sid);
    }
    else if (f === "azucar-field" || f === "refresco-field" || f === "matriz-field" || f === "natural-field" || f === "influ-field") {
      fixOut(el);
      const Of = f === "azucar-field" ? azucarOf : f === "matriz-field" ? matrizOf : f === "natural-field" ? naturalOf : f === "influ-field" ? influOf : refrescoOf;
      const it = curItem().item, b = it.blocks[+el.dataset.bi]; b.slides = Of(b).map(({ name, ...s }) => s);
      b.slides.find(s => s.id === el.dataset.sid)[el.dataset.k] = el.value; touch("acad_items", it);
    }
    else if (f === "prote-field") {
      fixOut(el);
      const it = curItem().item, b = it.blocks[+el.dataset.bi]; b.slides = proteOf(b).map(({ name, ...s }) => s);
      b.slides.find(s => s.id === el.dataset.sid)[el.dataset.k] = el.value; touch("acad_items", it);
    }
    else if (f === "ultra-field") {
      fixOut(el);
      const it = curItem().item, b = it.blocks[+el.dataset.bi]; b.slides = ultraOf(b).map(({ name, ...s }) => s);
      b.slides.find(s => s.id === el.dataset.sid)[el.dataset.k] = el.value; touch("acad_items", it);
    }
    else if (f === "decide-field") {
      fixOut(el);
      const it = curItem().item, b = it.blocks[+el.dataset.bi]; b.slides = decideOf(b).map(({ name, ...s }) => s);
      b.slides.find(s => s.id === el.dataset.sid)[el.dataset.k] = el.value; touch("acad_items", it);
    }
    else if (f === "nutri-field") {
      fixOut(el);
      const it = curItem().item, b = it.blocks[+el.dataset.bi]; b.slides = nutriOf(b).map(({ name, ...s }) => s);
      b.slides.find(s => s.id === el.dataset.sid)[el.dataset.k] = el.value; touch("acad_items", it);
    }
    else if (f === "label-field") {
      fixOut(el);
      const it = curItem().item, b = it.blocks[+el.dataset.bi]; b.slides = slidesOf(b).map(({ name, ...s }) => s);
      b.slides.find(s => s.id === el.dataset.sid)[el.dataset.k] = el.value; touch("acad_items", it);
    }
    else if (f === "blk-text") { const it = curItem().item; it.blocks[+el.dataset.bi].text = el.value; touch("acad_items", it); }
  });
  $("#view").addEventListener("change", e => {
    const el = e.target, f = el.dataset.f;
    if (f === "item-type") { const it = S.items.find(x => x.id === el.dataset.iid); it.type = el.value; touch("acad_items", it); }
    if (f === "blk-file") { uploadBlockFile(el); return; }
    if (f === "blk-type") { const it = curItem().item, b = it.blocks[+el.dataset.bi]; b.t = el.value; if (!b.id) b.id = uid(); if (b.t === "plate" && !b.zones) b.zones = window.academiaSeed.plateZones(); if (b.t === "label" && !b.slides) b.slides = window.academiaSeed.labelSlides(); if (b.t === "nutri" && !b.slides) b.slides = window.academiaSeed.nutriSlides(); if (b.t === "decide" && !b.slides) b.slides = window.academiaSeed.decideSlides(); if (b.t === "ultra" && !b.slides) b.slides = window.academiaSeed.ultraSlides(); if (b.t === "gbd" && !b.slides) b.slides = window.academiaSeed.gbdSlides(); if (b.t === "prote" && !b.slides) b.slides = window.academiaSeed.proteSlides(); if (b.t === "azucar" && !b.slides) b.slides = window.academiaSeed.azucarSlides(); if (b.t === "refresco" && !b.slides) b.slides = window.academiaSeed.refrescoSlides(); if (b.t === "natural" && !b.slides) b.slides = window.academiaSeed.naturalSlides(); if (b.t === "influ" && !b.slides) b.slides = window.academiaSeed.influSlides(); if (b.t === "matriz" && !b.slides) b.slides = window.academiaSeed.matrizSlides(); touch("acad_items", it); render(false); }
  });

  /* ---------- barra de formato: color, tamaño, letra y negrita para la parte seleccionada de un texto ----------
     Inserta marcas en el propio texto ([c=#hex]…[/c], [t=150]…[/t], [f=serif]…[/f], [b]…[/b]); se guardan como el resto del texto
     y data.js (academiaRich) las convierte al mostrarlas. Sin selección, se aplica al campo entero (p. ej. todo el título). */
  const RICH_F = new Set(["blk-text", "label-field", "nutri-field", "decide-field", "ultra-field", "gbd-field", "prote-field", "azucar-field", "refresco-field", "matriz-field", "natural-field", "influ-field", "item-title", "sec-title", "area-intro", "plate-field"]);
  const richField = el => el && el.matches && el.matches("input.ed-input, textarea.ed-text") && el.type !== "number" && RICH_F.has(el.dataset.f);
  const rtBar = document.createElement("div");
  rtBar.className = "rt-bar"; rtBar.hidden = true;
  rtBar.setAttribute("role", "toolbar"); rtBar.setAttribute("aria-label", "Formato de la parte seleccionada");
  rtBar.innerHTML = `<button type="button" class="rt-b" data-rt="b" aria-label="Negrita" title="Negrita">B</button>
    <label class="rt-col" title="Color de la selección"><span aria-hidden="true">A</span><i class="rt-sw"></i><input type="color" value="#8E1B4C" data-rt-color aria-label="Color de la selección"></label>
    <button type="button" data-rt="nc" title="Devuelve la selección al color de letra original (la negrita se queda)">Color original</button>
    ${window.academiaRich.size.control}
    <select data-rt-font aria-label="Letra de la selección"><option value="">Letra</option><option value="normal">Normal</option><option value="serif">Serif</option><option value="redonda">Redondeada</option></select>
    <select data-rt-align aria-label="Alineación del texto"><option value="">Alinear</option><option value="left">Izquierda</option><option value="center">Centrado</option><option value="right">Derecha</option><option value="justify">Justificado</option></select>
    <button type="button" data-rt="x" title="Quitar formato">Quitar formato</button>
    <span class="rt-hint">Selecciona una parte del texto; sin selección se aplica a todo</span>`;
  document.body.appendChild(rtBar);
  let rtEl = null, rtSel = [0, 0];
  const rtPlace = () => {
    if (!rtEl || !rtEl.isConnected) { rtBar.hidden = true; return; }
    const r = rtEl.getBoundingClientRect(), h = rtBar.offsetHeight || 44;
    rtBar.style.left = Math.max(8, Math.min(r.left, innerWidth - rtBar.offsetWidth - 8)) + "px";
    rtBar.style.top = (r.top - h - 6 < 8 ? r.bottom + 6 : r.top - h - 6) + "px";
  };
  /* tamaño del primer carácter de la selección (sin selección, del comienzo del campo) */
  const rtSize = () => {
    const [a, z] = rtSel, from = a === z ? 0 : a, rx = /\[t=(\d{2,3})\]|\[\/t\]|\[[^\[\]]*\]|[\s\S]/g, open = [];
    for (let m; (m = rx.exec(rtEl.value));) {
      if (m[1]) open.push(+m[1]); else if (m[0] === "[/t]") open.pop(); else if (m[0].length === 1 && m.index >= from) break;
    }
    return open.length ? open[open.length - 1] : 100;
  };
  const rtKeep = () => { if (!rtEl) return; rtSel = [rtEl.selectionStart, rtEl.selectionEnd]; window.academiaRich.size.show(rtBar, rtSize()); };
  function rtApply(open, close) {
    const el = rtEl; if (!el || !el.isConnected) return;
    let [a, z] = rtSel; if (a === z) { a = 0; z = el.value.length; }
    const v = el.value, part = v.slice(a, z);
    /* cada línea por separado: las marcas no cruzan párrafos */
    const out = open ? part.split("\n").map(l => (l.trim() ? open + l + close : l)).join("\n") : window.academiaRich.plain(part);
    el.value = v.slice(0, a) + out + v.slice(z);
    el.dispatchEvent(new Event("input", { bubbles: true }));
    el.focus(); el.setSelectionRange(a, a + out.length); rtKeep(); rtPlace();
    toast(open ? "Formato aplicado" : "Formato quitado");
  }
  /* cambia una sola marca (color o tamaño) en la selección (sin selección, en todo el campo), aunque esté dentro de un tramo
     más largo: no anida marcas, así los tamaños no se multiplican al pulsar varias veces. value "" = sin marca */
  function rtSet(start, end, value) {
    const el = rtEl; if (!el || !el.isConnected) return;
    let [a, z] = rtSel; if (a === z) { a = 0; z = el.value.length; }
    const v = el.value, rx = /\[[^\[\]]*\]|\n|[\s\S]/g;
    let out = "", old = "", open = "", na = 0, nz = 0;
    const shut = () => { if (open) { out += end; open = ""; } };
    for (let m; (m = rx.exec(v));) {
      const t = m[0];
      if (m.index <= a) na = out.length;
      if (start.test(t)) old = t;
      else if (t === end) old = "";
      else if (t.length > 1 || t === "\n") { shut(); out += t; }
      else {
        const want = m.index >= a && m.index < z ? value : old;
        if (want !== open) { shut(); if (want) { out += want; open = want; } }
        if (m.index === a) na = out.length;
        out += t; if (m.index < z) nz = out.length;
      }
    }
    shut();
    el.value = out;
    el.dispatchEvent(new Event("input", { bubbles: true }));
    el.focus(); el.setSelectionRange(na, Math.max(na, nz)); rtKeep(); rtPlace();
  }
  $("#view").addEventListener("focusin", e => { if (!richField(e.target)) return; rtEl = e.target; rtKeep(); rtBar.hidden = false; rtPlace(); });
  ["select", "keyup", "mouseup"].forEach(ev => $("#view").addEventListener(ev, e => { if (e.target === rtEl) rtKeep(); }));
  document.addEventListener("focusout", () => setTimeout(() => {
    const a = document.activeElement; if (!rtBar.contains(a) && a !== rtEl) rtBar.hidden = true;
  }, 120));
  addEventListener("scroll", rtPlace, { passive: true, capture: true }); addEventListener("resize", rtPlace);
  rtBar.addEventListener("mousedown", e => { if (e.target.closest("button")) e.preventDefault(); });
  rtBar.addEventListener("click", e => {
    const s = e.target.closest("[data-sz]");
    if (s) {
      if (!rtEl) return;
      const n = window.academiaRich.size.next(rtSize(), +s.dataset.sz);
      return rtSet(/^\[t=\d+\]$/, "[/t]", n === 100 ? "" : `[t=${n}]`);
    }
    const b = e.target.closest("[data-rt]"); if (!b) return;
    if (b.dataset.rt === "b") rtApply("[b]", "[/b]"); else if (b.dataset.rt === "nc") { rtSet(/^\[c=#/, "[/c]", ""); toast("Color original"); } else rtApply(null);
  });
  rtBar.addEventListener("input", e => { if (e.target.matches("[data-rt-color]")) rtBar.querySelector(".rt-sw").style.background = e.target.value; });
  rtBar.addEventListener("change", e => {
    const t = e.target;
    if (t.matches("[data-rt-color]") && /^#[0-9a-f]{6}$/i.test(t.value)) rtApply(`[c=${t.value}]`, "[/c]");
    if (t.matches("[data-rt-align]") && t.value && rtEl) {   /* la alineación es de todo el texto */
      rtEl.value = rtEl.value.replace(/\[a=\w+\]|\[\/a\]/g, ""); rtSel = [0, 0]; rtApply(`[a=${t.value}]`, "[/a]"); t.value = "";
    }
    if (t.matches("[data-rt-font]") && t.value) { rtApply(`[f=${t.value}]`, "[/f]"); t.value = ""; }
  });

  /* ---------- barra superior y lateral ---------- */
  $("#btn-back").addEventListener("click", () => { location.hash = route.itemId ? base() : "#/pacientes"; });
  acts.continue = () => {
    const items = areaItems(route.area); let next;
    if (route.itemId) { const i = items.findIndex(x => x.id === route.itemId); next = items[i + 1] || items.find(x => !prog(x.id).done); } else next = items.find(x => !prog(x.id).done);
    if (!next) { toast("¡Todo completado!"); return; }
    location.hash = `#/${route.area}/${next.id}`;
  };
  /* «Más» en el pie del panel lateral: despliega «Copiar enlace de registro» y «Restaurar ejemplo» */
  const moreBtn = $("#btn-more"), moreMenu = $("#more-menu");
  const setMore = open => { moreBtn.setAttribute("aria-expanded", open); moreMenu.hidden = !open; };
  moreBtn.addEventListener("click", () => setMore(moreMenu.hidden));
  moreMenu.addEventListener("click", e => { if (e.target.closest("#btn-invite")) setMore(false); });
  document.addEventListener("keydown", e => { if (e.key === "Escape" && !moreMenu.hidden) { setMore(false); moreBtn.focus(); } });
  document.addEventListener("click", e => { if (!moreMenu.hidden && !e.target.closest("#edit-tools")) setMore(false); });
  $("#btn-textos").addEventListener("click", () => { if (editing) $("#btn-edit").click(); window.Textos.toggle(); });
  $("#btn-edit").addEventListener("click", () => { if (window.Textos.editing) window.Textos.stop(); }, true);
  $("#btn-edit").addEventListener("click", async e => {
    editing = !editing;
    e.currentTarget.setAttribute("aria-pressed", editing); e.currentTarget.querySelector("span").textContent = editing ? "Terminar edición" : "Editar contenido";
    $("#edit-tools").hidden = !editing; setMore(false);
    if (!editing) await flush();
    render(false);
    play($("#view"), [{ opacity: .35 }, { opacity: 1 }], { duration: 260, easing: EC.out });   /* el cambio a edición se funde, no salta */
    toast(editing ? "Modo edición activado" : "Cambios guardados");
  });
  $("#btn-invite").addEventListener("click", copyRegLink);
  $("#btn-delete-account").addEventListener("click", async e => {
    const b = e.currentTarget;
    if (!b.dataset.armed) { b.dataset.armed = "1"; b.textContent = "Pulsa otra vez: se borra todo"; setTimeout(() => { delete b.dataset.armed; b.textContent = "Eliminar mi cuenta"; }, 4000); return; }
    const { error } = await sb.rpc("delete_my_account");
    if (error) { toast("No se pudo eliminar la cuenta: " + error.message, 5000); return; }
    await sb.auth.signOut(); resetApp(); showAuth("login", "Tu cuenta y tus datos se han eliminado.", "ok");
  });
  $("#btn-demo-reset").addEventListener("click", e => {
    const b = e.currentTarget;
    if (!b.dataset.armed) { b.dataset.armed = "1"; b.textContent = "Pulsa otra vez para confirmar"; setTimeout(() => { delete b.dataset.armed; b.textContent = "Restaurar ejemplo"; }, 3500); return; }
    delete b.dataset.armed; b.textContent = "Restaurar ejemplo";
    localStorage.removeItem(DEMO_KEY); demo.load(); render(false); toast("Ejemplo restaurado");
  });
  $("#btn-logout").addEventListener("click", async () => { if (window.Textos.editing) window.Textos.stop(); await flush(); await sb.auth.signOut(); resetApp(); showPortada(); });

  const themeBtn = $("#btn-theme");
  const isDark = () => (document.documentElement.dataset.theme || (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light")) === "dark";
  const syncTheme = () => { const d = isDark(); themeBtn.querySelector("span").textContent = d ? "Modo claro" : "Modo oscuro"; themeBtn.setAttribute("aria-label", d ? "Cambiar a modo claro" : "Cambiar a modo oscuro"); themeBtn.title = d ? "Cambiar a modo claro" : "Cambiar a modo oscuro"; $('meta[name="theme-color"]').setAttribute("content", d ? "#101416" : "#EFECE5"); };
  themeBtn.addEventListener("click", () => {
    const n = isDark() ? "light" : "dark";
    const apply = () => { document.documentElement.dataset.theme = n; try { localStorage.setItem("academia-tema", n); } catch {} syncTheme(); };
    /* fundido corto entre claro y oscuro en los navegadores que lo permiten; si no, cambia al instante */
    if (document.startViewTransition && !calm()) document.startViewTransition(apply).ready.catch(() => {});   /* si el fundido se omite (pestaña oculta, doble clic), el cambio se aplica igual */
    else apply();
  });
  syncTheme();

  /* barra superior: al desplazar, una línea fina la separa del contenido */
  let scrolled = false;
  const onScroll = () => { const s = window.scrollY > 6; if (s !== scrolled) { scrolled = s; $("#topbar").classList.toggle("is-scrolled", s); } };
  window.addEventListener("scroll", onScroll, { passive: true });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => moveInk(true));

  /* ---------- rutas ---------- */
  function parse() {
    const [, a, x, y] = (location.hash || "").match(/^#\/(planificacion|recursos|pacientes)(?:\/([\w-]+))?(?:\/([\w-]+))?/) || [];
    route = a === "pacientes" ? { area: a, patientId: x || null, itemId: y || null } : { area: a || "planificacion", patientId: null, itemId: x || null };
    if (!a) history.replaceState(null, "", "#/planificacion");
    S.viewPatient = inPatients() ? route.patientId : null;
    render(true); window.scrollTo(0, 0); $("#view").focus({ preventScroll: true });
  }
  window.addEventListener("hashchange", () => { if (document.body.dataset.state === "app") { flush(); parse(); } });
  window.addEventListener("resize", () => moveInk(true));

  /* ---------- acceso ---------- */
  const state = s => { document.body.dataset.state = s; };
  const fail = m => { state("auth"); $("#auth").innerHTML = `<div class="auth-card"><h1>Infórmate Academia</h1><p class="auth-msg err">${esc(m)}</p></div>`; };
  const nice = m => /invalid login/i.test(m) ? "Correo o contraseña incorrectos." : /not confirmed/i.test(m) ? "Confirma primero tu correo: te hemos enviado un enlace." : /database error/i.test(m) ? "Código de invitación no válido o agotado." : /already registered/i.test(m) ? "Ese correo ya tiene cuenta. Entra con tu contraseña." : /rate limit|too many|seconds/i.test(m) ? "Has pedido demasiados correos seguidos. Espera unos minutos y vuelve a probar." : /session missing|expired|invalid.*(token|link)/i.test(m) ? "El enlace ha caducado. Pide uno nuevo." : /different from the old|same password/i.test(m) ? "La contraseña nueva debe ser distinta de la anterior." : /password/i.test(m) ? "La contraseña debe tener al menos 8 caracteres." : m;

  /* el enlace de invitación trae el código: ?registro=ABCD1234 */
  const inviteCode = () => (new URLSearchParams(location.search).get("registro") || "").replace(/[^A-Za-z0-9-]/g, "").toUpperCase().slice(0, 24);
  let authMode = null;
  function showAuth(mode = "login", msg = "", kind = "err") {
    state("auth");
    const login = mode === "login", signup = mode === "signup", forgot = mode === "forgot", reset = mode === "reset";
    const lede = reset ? "Elige una contraseña nueva para tu cuenta." : forgot ? "Escribe tu correo y te enviamos un enlace para elegir una contraseña nueva." : "Tu planificación nutricional, semana a semana, siempre en el mismo enlace.";
    const label = login ? "Entrar" : signup ? "Crear mi cuenta" : forgot ? "Enviarme el enlace" : "Guardar contraseña nueva";
    $("#auth").innerHTML = `<div class="auth-card">
      <img class="auth-photo" src="assets/mateo-avatar.jpg" alt="Mateo, nutricionista y dietista" width="72" height="72">
      <h2>${RT(window.Portada.data.acceso.titulo)}</h2>
      <p class="lede">${reset || forgot ? lede : RT(window.Portada.data.acceso.texto)}</p>
      ${login || signup ? `<div class="tabs" role="tablist"><button role="tab" type="button" data-mode="login" aria-selected="${login}">Entrar</button><button role="tab" type="button" data-mode="signup" aria-selected="${signup}">Crear cuenta</button></div>` : ""}
      <form class="auth-form" id="auth-form" novalidate>
        ${signup ? `<label class="field">Nombre<input name="name" autocomplete="name" required></label>` : ""}
        ${reset ? "" : `<label class="field">Correo<input name="email" type="email" autocomplete="email" required></label>`}
        ${forgot ? "" : `<label class="field">${reset ? "Contraseña nueva" : "Contraseña"}<input name="password" type="password" autocomplete="${login ? "current-password" : "new-password"}" minlength="8" required></label>`}
        ${reset ? `<label class="field">Repite la contraseña<input name="password2" type="password" autocomplete="new-password" minlength="8" required></label>` : ""}
        ${signup ? `<label class="field">Código de invitación<input name="code" autocomplete="off" required value="${esc(inviteCode())}" style="text-transform:uppercase"></label>
        <label class="consent"><input type="checkbox" name="consent" required><span>He leído y acepto la <a href="legal.html" target="_blank" rel="noopener">política de privacidad</a>.</span></label>` : ""}
        <p class="auth-msg ${kind}" id="auth-msg" role="alert">${esc(msg)}</p>
        <button class="btn-solid" type="submit">${label}</button>
        ${login ? `<button class="link-btn" type="button" data-mode="forgot">He olvidado mi contraseña</button>` : ""}
        ${forgot || reset ? `<button class="link-btn" type="button" data-mode="login">Volver a entrar</button>` : ""}
      </form></div>`;
    $$("#auth [data-mode]").forEach(b => b.addEventListener("click", () => showAuth(b.dataset.mode)));
    /* movimiento: la tarjeta entra la primera vez; al cambiar de pestaña, la activa se desliza y el formulario se funde */
    const prev = authMode; authMode = mode;
    if (prev === null) { const box = $("#auth"); box.dataset.enter = ""; setTimeout(() => delete box.dataset.enter, 1300); }
    else if (prev !== mode) {
      const tabs = $("#auth .tabs"), from = { login: "1", signup: "2" }[prev];
      if (tabs && from && !calm()) { tabs.dataset.from = from; requestAnimationFrame(() => requestAnimationFrame(() => delete tabs.dataset.from)); }
      play($("#auth-form"), [{ opacity: 0, transform: "translateY(6px)" }, { opacity: 1, transform: "none" }], { duration: 300, easing: EC.out });
      play($("#auth .lede"), [{ opacity: .4 }, { opacity: 1 }], { duration: 300, easing: EC.out });
    }
    if (msg) window.Portada.open();   /* un aviso (cuenta borrada, enlace caducado…) se ve con la nevera abierta */
    $("#auth-form").addEventListener("submit", async e => {
      e.preventDefault();
      const f = new FormData(e.target), btn = $(".btn-solid"), say = (m, k = "err") => { const el = $("#auth-msg"); el.textContent = m; el.className = "auth-msg " + k; };
      const email = String(f.get("email") || "").trim(), password = String(f.get("password") || "");
      if (forgot && !email) return say("Escribe tu correo.");
      if (reset && !password) return say("Escribe la contraseña nueva.");
      if (!forgot && !reset && (!email || !password)) return say("Escribe tu correo y tu contraseña.");
      btn.disabled = true;
      try {
        if (forgot) {
          const { error } = await sb.auth.resetPasswordForEmail(email, { redirectTo: location.origin + location.pathname });
          if (error) throw error;
          say("Si ese correo tiene cuenta, te hemos enviado un enlace. Ábrelo desde este mismo dispositivo.", "ok");
        } else if (reset) {
          if (password.length < 8) throw new Error("La contraseña debe tener al menos 8 caracteres.");
          if (password !== String(f.get("password2") || "")) throw new Error("Las dos contraseñas no coinciden.");
          const { data, error } = await sb.auth.updateUser({ password });
          if (error) throw error;
          history.replaceState(null, "", location.pathname);
          await enter(data.user);
          toast("Contraseña cambiada. Ya estás dentro.", 4000);
        } else if (login) {
          const { data, error } = await sb.auth.signInWithPassword({ email, password });
          if (error) throw error; await enter(data.user);
        } else {
          if (password.length < 8) throw new Error("La contraseña debe tener al menos 8 caracteres.");
          if (!f.get("consent")) throw new Error("Debes aceptar la política de privacidad.");
          if (!String(f.get("code") || "").trim()) throw new Error("Necesitas un código de invitación. Pídeselo a tu nutricionista.");
          const { data, error } = await sb.auth.signUp({ email, password, options: { emailRedirectTo: location.origin + location.pathname, data: { full_name: String(f.get("name") || "").trim(), invite_code: String(f.get("code") || "").trim().toUpperCase(), consent: "true" } } });
          if (error) throw error;
          if (data.session) await enter(data.user); else say("Cuenta creada. Te hemos enviado un correo: confírmalo y vuelve a entrar.", "ok");
        }
      } catch (err) { say(nice(err.message || String(err))); }
      btn.disabled = false;
    });
  }

  /* portada pública: lo primero que ve quien llega sin sesión (también con el enlace de registro) */
  const wantsSignup = () => new URLSearchParams(location.search).has("registro");
  /* ?admin: enlace de administración, abre directamente el acceso (el rol lo decide la cuenta) */
  const wantsAdmin = () => new URLSearchParams(location.search).has("admin");
  function showPortada() {
    authMode = null;
    window.Portada.show({ open: wantsSignup() || wantsAdmin() });
    showAuth(wantsSignup() ? "signup" : "login");
  }
  /* «Portada web»: primero se ve como la ve un visitante (con el acceso puesto); se edita solo al pulsar «Editar» */
  $("#btn-portada").addEventListener("click", () => { flush(); authMode = null; showAuth("login"); window.Portada.preview({ sb, onExit: () => { $("#portada dialog")?.close(); state("app"); render(false); } }); });

  function resetApp() { Object.assign(S, { me: null, sections: [], items: [], progress: {}, settings: {}, patients: [], viewPatient: null }); editing = false; dirty.clear(); authMode = null; }

  async function enter(user) {
    const { data: prof, error } = await sb.from("profiles").select("role,status,full_name,email").eq("id", user.id).maybeSingle();
    if (error || !prof) { await sb.auth.signOut(); return showAuth("login", "Tu cuenta aún no está lista. Inténtalo de nuevo en un momento."); }
    if (prof.status === "blocked") { await sb.auth.signOut(); return showAuth("login", "Esta cuenta está bloqueada. Escribe a tu nutricionista."); }
    S.me = { id: user.id, email: prof.email || user.email, name: prof.full_name || prof.email || user.email, role: prof.role };
    try { await B.load(); } catch (e) { console.error(e); return fail("No se pudo cargar el contenido. ¿Has ejecutado supabase/academia.sql? (" + (e.message || e) + ")"); }
    start();
  }

  function start() {
    /* primera carga: la barra lateral, la hoja y la barra superior entran por orden (styles.css, body[data-enter]) */
    if (!("enter" in document.body.dataset)) { document.body.dataset.enter = ""; setTimeout(() => delete document.body.dataset.enter, 1400); }
    state("app");
    /* la ventana de acceso es modal: si sigue abierta, aunque la portada ya no se vea, bloquea todos los toques de la web */
    $("#portada dialog")?.close();
    $(".admin-only").hidden = !isAdmin();
    $("#btn-demo-reset").hidden = !DEMO;
    $("#btn-invite").hidden = false;
    $("#account-name").textContent = DEMO ? "Modo demostración: los datos solo se guardan en este navegador" : S.me.name;
    $("#btn-logout").hidden = DEMO;
    $("#btn-delete-account").hidden = DEMO || isAdmin();
    $$(".admin-nav").forEach(n => (n.hidden = !isAdmin()));
    /* textos fijos de toda la web: cambios de la administradora (textos.js) */
    window.Textos.load(S.settings.textos, v => { S.settings.textos = v; touch("acad_settings", { key: "textos", value: v }); });
    parse();
    movePlateToPlanning().then(moved => { if (moved) render(false); }).catch(e => console.error(e));
  }

  /* refresco al volver a la pestaña: el paciente ve lo nuevo sin recargar */
  let lastLoad = Date.now();
  document.addEventListener("visibilitychange", async () => {
    if (document.hidden) { flush(); return; }
    if (DEMO || !S.me || editing || dirty.size || Date.now() - lastLoad < 15000) return;
    try { await B.load(); lastLoad = Date.now(); render(false); } catch {}
  });
  window.addEventListener("pagehide", flush);

  /* ---------- arranque ---------- */
  (async function boot() {
    await window.Portada.load(sb);
    if (DEMO && new URLSearchParams(location.search).has("portada")) { S.me = { id: "demo", email: "", name: "Mateo", role: "admin" }; demo.load(); start(); window.Portada.show(); return showAuth("login"); }
    if (DEMO) { S.me = { id: "demo", email: "", name: "Mateo", role: "admin" }; demo.load(); return start(); }
    if (!sb) return fail("No se pudo cargar la conexión con Supabase. Comprueba tu conexión a internet y recarga.");
    sb.auth.onAuthStateChange(ev => {
      if (ev === "SIGNED_OUT" && S.me) { resetApp(); showAuth("login"); }
      if (ev === "PASSWORD_RECOVERY") showAuth("reset");
    });
    const { data: { session } } = await sb.auth.getSession();
    if (RECOVERY && session) return showAuth("reset");   /* el enlace del correo: primero elige contraseña, no entres sin más */
    if (LINK_ERR && !session) { history.replaceState(null, "", location.pathname); return showAuth("forgot", "El enlace ha caducado o ya se usó. Pide uno nuevo."); }
    if (session) await enter(session.user); else showPortada();
  })();
})();
