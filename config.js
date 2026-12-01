// Configuración pública. SOLO la anon key (nunca la service_role).
// La anon key es pública por diseño: la seguridad la ponen las reglas RLS de la base de datos.
window.APP_CONFIG = {
  APP_NAME: "Infórmate Academia",
  SUPABASE_URL: "https://hktcxqotyljvnlngngki.supabase.co",
  SUPABASE_ANON_KEY: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImhrdGN4cW90eWxqdm5sbmduZ2tpIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTYxMjYzMjAsImV4cCI6MjExMTcwMjMyMH0.m4Ap27SQXrg_5Mtn8kacAlqs6ELFrtkqNs1Kd1HzO-c",

  // ---- Textos personales: edítalos aquí sin tocar el resto del código ----
  WELCOME: "Comer bien se aprende. Aquí tienes lo que necesitas para hacerlo paso a paso.",
  LEDE: "Tu plan semanal, tus recetas y tus guías, siempre a mano y también sin conexión.",
  NUTRI_NAME: "Mateo",
  NUTRI_BIO: "Nutricionista y dietista. Te explico el porqué de cada recomendación, con evidencia y sin promesas milagro.",
  INSTAGRAM: "@informate.nutrición",
};
