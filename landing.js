/* Página pública (sin login). Usa setView() y bindCommon() de app.js.
   El único movimiento: el sello cae sobre la afirmación y se subraya el veredicto.
   Si GSAP no carga o el usuario pide menos movimiento, todo se ve igual, quieto. */

const AFIRMACIONES = [
  {
    frase: "«Hay que comer cada 3 horas para acelerar el metabolismo»",
    veredicto: "falso", etiqueta: "Falso",
    porque: "La frecuencia de comidas, por sí sola, no cambia de forma relevante el gasto energético. Elige el patrón que puedas sostener.",
  },
  {
    frase: "«Los carbohidratos de la noche engordan»",
    veredicto: "falso", etiqueta: "Falso",
    porque: "Lo que pesa es el balance energético del día completo, no la hora a la que aparece el carbohidrato.",
  },
  {
    frase: "«Sin gluten es más sano»",
    veredicto: "depende", etiqueta: "Depende",
    porque: "Es imprescindible en celiaquía. Fuera de ella, no hay evidencia de beneficio, y muchos productos sin gluten son más pobres.",
  },
  {
    frase: "«Las legumbres aportan proteína y fibra»",
    veredicto: "respaldado", etiqueta: "Respaldado",
    porque: "Sí. Una ración de lentejas o garbanzos aporta proteína vegetal y mucha fibra. Es de las comprobaciones más sólidas de la nutrición.",
  },
];

const reducedMotion = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

function playStamp(root) {
  if (!window.gsap || reducedMotion()) return;
  const stamp = root.querySelector(".stamp");
  gsap.fromTo(stamp,
    { scale: 1.8, rotate: -14, opacity: 0 },
    { scale: 1, rotate: -4, opacity: 1, duration: 0.42, ease: "power3.in" });
}

function renderLanding() {
  let i = 0;

  const draw = (animate) => {
    const a = AFIRMACIONES[i];
    const card = $("#claim");
    card.innerHTML = `
      <p class="claim-text">${esc(a.frase)}</p>
      <span class="stamp v-${a.veredicto}">${esc(a.etiqueta)}</span>
      <p class="why">${esc(a.porque)}</p>`;
    if (animate) playStamp(card);
  };

  setView(`
    <div class="land">
      <header class="land-top">
        <span class="brand">informate.nutrición</span>
        <div class="row">
          <a class="link-quiet" href="#/login">Entrar</a>
          <button class="icon-btn" id="theme" aria-label="Cambiar entre modo claro y oscuro">${MOON}</button>
        </div>
      </header>

      <section class="hero">
        <h1>Nutrición con evidencia, sin mitos.</h1>
        <p class="hero-sub">Reviso lo que se dice de comida contra lo que se ha estudiado, y te explico el porqué.</p>

        <div class="claim" id="claim" aria-live="polite"></div>
        <button class="btn" id="next" type="button">Otra afirmación</button>
      </section>

      <section class="about">
        <img class="about-photo" src="assets/avatar.png" alt="Mateo, nutricionista">
        <div>
          <h2>Soy Mateo</h2>
          <p>Nutricionista y dietista. Me estoy formando en interpretar evidencia científica, y de eso va todo lo que hago: explicar de dónde sale cada recomendación y qué no está demostrado.</p>
        </div>
      </section>

      <section class="how">
        <h2>Cómo trabajo</h2>
        <ul>
          <li><strong>Explico el porqué.</strong> Nada de normas sin razón.</li>
          <li><strong>Digo lo que no sabemos.</strong> Si algo no está demostrado, lo digo.</li>
          <li><strong>No prometo resultados.</strong> Trabajo con tendencias y probabilidades.</li>
        </ul>
      </section>

      <section class="services">
        <h2>Lo que hago online</h2>
        <article>
          <h3>Planificación</h3>
          <p>Un plan semanal adaptado a tus gustos y horarios, con menús, lista de la compra y recetas.</p>
        </article>
        <article>
          <h3>Seguimiento</h3>
          <p>Revisiones periódicas, ajustes del plan y resolución de dudas entre medias.</p>
        </article>
        <p class="muted small">Precio bajo consulta. Escríbeme y lo vemos.</p>
        <a class="btn primary" href="https://www.instagram.com/informate.nutrición/" target="_blank" rel="noopener noreferrer">Escríbeme por Instagram</a>
      </section>

      <section class="sample">
        <h2>Así explico una etiqueta</h2>
        <p>Mira primero la lista de ingredientes: van de más a menos cantidad. Si el azúcar o la harina refinada están entre los tres primeros, el producto es básicamente eso.</p>
        <p class="muted small">La guía completa, con tablas y fuentes, está en el área de pacientes.</p>
      </section>

      <footer class="land-foot">
        <a href="https://www.instagram.com/informate.nutrición/" target="_blank" rel="noopener noreferrer">Instagram</a>
        <a href="#/login">Área de pacientes</a>
        <a href="legal.html">Aviso legal</a>
      </footer>
    </div>`);
  bindCommon();

  draw(false);
  $("#next").onclick = () => { i = (i + 1) % AFIRMACIONES.length; draw(true); };
  playStamp($("#claim"));
}
