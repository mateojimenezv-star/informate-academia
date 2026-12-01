// Service worker: cachea solo la "carcasa" de la app (HTML, CSS, JS, imágenes).
// Los datos de pacientes y ficheros NUNCA se guardan aquí; van por la caché
// "offline-docs" que gestiona app.js y que se borra al cerrar sesión.
const SHELL_CACHE = "shell-v5";
const SHELL = [
  "./",
  "index.html",
  "legal.html",
  "styles.css",
  "app.js",
  "contenido.js",
  "secciones.js",
  "landing.js",
  "config.js",
  "manifest.json",
  "icon.svg",
  "assets/avatar.png",
];
const KEEP = [SHELL_CACHE, "offline-docs"];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(SHELL_CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => !KEEP.includes(k)).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== self.location.origin) return;
  // Con conexión: siempre la versión más reciente (así los cambios de diseño llegan
  // enseguida). Sin conexión: la copia guardada de la carcasa.
  e.respondWith(
    fetch(e.request, { cache: "no-cache" })
      .then((res) => {
        const copy = res.clone();
        if (res.ok) caches.open(SHELL_CACHE).then((c) => c.put(e.request, copy));
        return res;
      })
      .catch(() => caches.match(e.request, { ignoreSearch: true }))
  );
});
