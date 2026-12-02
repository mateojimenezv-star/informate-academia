/* Contenido inicial. Se crea una sola vez (botón "Crear contenido inicial" o modo demo) y después se edita desde la web.
   Tipos de documento: plan, compra, nota (planificación) y recurso (recursos).
   Tipos de bloque: h (subtítulo), p (párrafo), li (viñeta), check (casilla). */
(() => {
  const uid = () => (crypto.randomUUID ? crypto.randomUUID() : "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, c => { const r = Math.random() * 16 | 0; return (c === "x" ? r : (r & 3 | 8)).toString(16); }));
  const B = (t, text) => ({ id: uid(), t, text });
  const section = (area, title, pos, published, patient_id = null) => ({ id: uid(), area, patient_id, title, pos, published });
  const item = (s, pos, type, title, blocks) => ({ id: uid(), section_id: s.id, pos, type, title, blocks });

  /* Textos del plato de Harvard (recurso 3D). Se editan desde la web: Planificación nutricional → Editar contenido → el documento → bloque "Plato de Harvard (3D)".
     Los id son fijos porque cada uno corresponde a una zona del modelo 3D. */
  const plateZones = () => [
    { id: "verduras", name: "Verduras y frutas", share: "½ del plato", title: "La mitad del plato: color y frescura",
      text: "Vegetales (la porción principal): cuanta más variedad y color, mucho mejor.\nFrutas: anímate a consumir muchas frutas enteras y frescas.",
      examples: "",
      tip: "Prioriza siempre un arcoíris de colores para asegurar una nutrición rica y completa." },
    { id: "cereales", name: "Hidratos de carbono", share: "¼ del plato", title: "Hidratos de carbono",
      text: "Granos integrales: elige siempre granos integrales o enteros. Disfruta de alimentos como la avena, el arroz integral, la quinoa o el trigo integral.",
      examples: "",
      tip: "Limita los granos refinados, como el pan blanco o el arroz blanco." },
    { id: "proteina", name: "Proteína saludable", share: "¼ del plato", title: "Proteína saludable",
      text: "Prioriza proteínas vegetales, como las legumbres o el tofu y los frutos secos.",
      examples: "",
      tip: "Limita el consumo de carnes rojas, carnes procesadas y queso, o derivados lácteos." },
    { id: "aceite", name: "Aceites", share: "Acompañamiento", title: "Acompañamiento de las comidas",
      text: "Usa aceites vegetales saludables como oliva, canola, soja, maíz, girasol u otros.",
      examples: "",
      tip: "" },
    { id: "agua", name: "Bebidas", share: "Agua, café o té", title: "Bebidas",
      text: "El agua es la bebida principal. El café o el té también son otras alternativas.",
      examples: "",
      tip: "Limita el uso de azúcar en estas." }
  ];

  /* Textos de la guía del etiquetado (bloque «label»). Se editan desde la web: Recursos → Editar contenido → el documento → bloque «Guía del etiquetado».
     Los id son fijos: cada uno es una diapositiva con su imagen. */
  const labelSlides = () => [
    { id: "portada", name: "1 · Portada", title: "¿Sabrías leer la etiqueta nutricional de estos cereales?", text: "" },
    { id: "ingredientes", name: "2 · Lista de ingredientes", title: "La lista de ingredientes",
      text: "Primero deberemos leer la lista de ingredientes. En ella nos aparecerán, en orden de mayor a menor cantidad, los ingredientes que componen el producto." },
    { id: "valores", name: "3 · Valor nutricional", title: "El valor nutricional",
      text: "Nos saldrán generalmente dos o tres valores: uno por cada 100 gramos, otro por cada ración y otro que es el porcentaje de ingesta de referencia diaria (% IR)." },
    { id: "pregunta", name: "4 · La pregunta", title: "¿Y esto de qué me sirve?",
      text: "Es relevante, no tanto en términos de salud sino de educación nutricional, conocer cómo leer apropiadamente la etiqueta de los alimentos.\nSin embargo, esto no se traduce necesariamente en tomar mejores decisiones en salud, cosa que veremos más adelante." }
  ];

  window.academiaSeed = {
    /* Planificación: la bienvenida es para todos y siempre va primero. */
    planificacion() {
      const s = section("planificacion", "Bienvenido a Infórmate Academia", 0, true);
      const h = section("planificacion", "El plato de Harvard", 1, true);
      return { sections: [s, h], items: [item(s, 0, "nota", "Tu documento de bienvenida", [
        B("p", "Aquí encontrarás, semana a semana, tu planificación nutricional y tu lista de la compra."),
        B("p", "Cuando una semana esté lista aparecerá en esta página. Vuelve a entrar con tu cuenta cuando te avise y la tendrás aquí."),
        B("p", "Sustituye este texto por tu mensaje de bienvenida.")
      ]), this.harvard(h, 0)] };
    },
    /* Recursos: todo son recursos, en una sola lista. */
    recursos() {
      const s = section("recursos", "Recursos", 0, true);
      return { sections: [s], items: [
        item(s, 0, "recurso", "Tu primer recurso (ejemplo)", [
          B("h", "Cómo usar este recurso"),
          B("p", "Edita este texto o bórralo y crea los tuyos con Editar contenido.")
        ]), this.etiquetado(s, 1)] };
    },
    /* Recurso interactivo en 3D: el bloque "plate" lleva los textos de cada zona. */
    harvard(s, pos) {
      return item(s, pos, "recurso", "El plato de Harvard", [
        B("p", "Una guía visual para repartir una comida saludable. Gira el plato, acércate y pulsa cada alimento para ver cómo aplicarlo en tu día a día."),
        { ...B("plate", "El plato para comer saludable"), zones: plateZones() },
        B("h", "Una guía, no una norma"),
        B("p", "Es un punto de partida orientativo. Las cantidades y la elección de alimentos se ajustan a cada persona en su planificación.")
      ]);
    },
    plateZones,
    /* Guía interactiva del etiquetado nutricional: el bloque "label" lleva los textos de cada diapositiva. */
    etiquetado(s, pos) {
      return item(s, pos, "recurso", "Cómo leer la etiqueta nutricional", [{ ...B("label", ""), slides: labelSlides() }]);
    },
    labelSlides,
    /* Una semana nueva para un paciente: plan + lista de compra, en borrador. */
    week(n, patient_id) {
      const s = section("planificacion", "Semana " + n, 0, false, patient_id);
      return { sections: [s], items: [
        item(s, 0, "plan", "Plan de la semana " + n, [B("p", "Escribe aquí el plan de esta semana."), B("h", "Lunes"), B("li", "Desayuno: "), B("li", "Comida: "), B("li", "Cena: ")]),
        item(s, 1, "compra", "Lista de compra · semana " + n, [B("h", "Frutas y verduras"), { ...B("check", "Añade aquí lo que necesites") }])
      ] };
    },
    /* Solo para el modo demostración. */
    demo() {
      const p = this.planificacion(), r = this.recursos();
      const w1 = this.week(1, "demo-paciente"); w1.sections[0].published = true;
      const w2 = this.week(2, "demo-paciente"); w2.sections[0].pos = 1;
      return { sections: [...p.sections, ...r.sections, ...w1.sections, ...w2.sections], items: [...p.items, ...r.items, ...w1.items, ...w2.items] };
    },
    uid, block: B, section, item
  };
})();
