/* Contenido inicial. Se crea una sola vez (botón "Crear contenido inicial" o modo demo) y después se edita desde la web.
   Tipos de documento: plan, compra, nota (planificación) y recurso (recursos).
   Tipos de bloque: h (subtítulo), p (párrafo), li (viñeta), check (casilla). */
(() => {
  const uid = () => (crypto.randomUUID ? crypto.randomUUID() : "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, c => { const r = Math.random() * 16 | 0; return (c === "x" ? r : (r & 3 | 8)).toString(16); }));
  const B = (t, text) => ({ id: uid(), t, text });
  const section = (area, title, pos, published, patient_id = null) => ({ id: uid(), area, patient_id, title, pos, published });
  const item = (s, pos, type, title, blocks) => ({ id: uid(), section_id: s.id, pos, type, title, blocks });

  /* Textos del plato de Harvard (recurso 3D). Se editan desde la web: Recursos → Editar contenido → el documento → bloque "Plato de Harvard (3D)".
     Los id son fijos porque cada uno corresponde a una zona del modelo 3D. */
  const plateZones = () => [
    { id: "verduras", name: "Verduras y frutas", share: "½ del plato", title: "Verduras y frutas: la mitad del plato",
      text: "Ocupan la mitad del plato porque aportan fibra, vitaminas y minerales con mucho volumen y pocas calorías. Cuanta más variedad de tipos y colores, mejor. Las patatas no cuentan aquí: se comportan más como un almidón.",
      examples: "Brócoli, tomate, zanahoria, espinacas, remolacha, manzana, naranja, frutos rojos.",
      tip: "Llena primero medio plato de verduras en la comida y en la cena. La fruta entera sacia más que el zumo." },
    { id: "proteina", name: "Proteína vegetal", share: "¼ del plato", title: "Proteína de origen vegetal",
      text: "Una cuarta parte del plato para tu fuente de proteína. Las legumbres y los derivados de la soja aportan proteína junto con fibra y hierro, y son una base muy sólida para comer bien.",
      examples: "Lentejas, garbanzos, alubias, tofu, tempeh, frutos secos.",
      tip: "No hace falta combinar cada alimento en la misma comida: lo importante es la variedad a lo largo del día." },
    { id: "cereales", name: "Cereales integrales", share: "¼ del plato", title: "Cereales integrales",
      text: "Aportan energía de liberación más lenta, fibra y micronutrientes. Elige versiones integrales o poco refinadas antes que las refinadas.",
      examples: "Arroz integral, pan integral, avena, quinoa, pasta integral.",
      tip: "Mira la lista de ingredientes: el primero debería ser harina integral, no «harina de trigo» a secas." },
    { id: "aceite", name: "Aceite de oliva", share: "Con moderación", title: "Grasas saludables: aceite de oliva virgen extra",
      text: "Es la grasa principal para cocinar y aliñar. Es una grasa de buena calidad, pero muy calórica: la cantidad también importa.",
      examples: "Aceite de oliva virgen extra, aguacate, frutos secos, semillas.",
      tip: "Como referencia orientativa, una cucharada sopera por ración para aliñar o cocinar. Ajústala a tu plan." },
    { id: "agua", name: "Agua", share: "Tu bebida", title: "Agua como bebida principal",
      text: "Es la mejor opción para acompañar las comidas. No hay una cifra mágica igual para todos: la sed y el color de la orina son buenas guías.",
      examples: "Agua, infusiones sin azúcar, café o té sin azucarar.",
      tip: "Evita los refrescos y los zumos como bebida habitual: el azúcar líquido sacia poco." }
  ];

  window.academiaSeed = {
    /* Planificación: la bienvenida es para todos y siempre va primero. */
    planificacion() {
      const s = section("planificacion", "Bienvenido a Infórmate Academia", 0, true);
      return { sections: [s], items: [item(s, 0, "nota", "Tu documento de bienvenida", [
        B("p", "Aquí encontrarás, semana a semana, tu planificación nutricional y tu lista de la compra."),
        B("p", "Cuando una semana esté lista aparecerá en esta página. Vuelve a entrar con tu cuenta cuando te avise y la tendrás aquí."),
        B("p", "Sustituye este texto por tu mensaje de bienvenida.")
      ])] };
    },
    /* Recursos: todo son recursos, en una sola lista. */
    recursos() {
      const s = section("recursos", "Recursos", 0, true);
      return { sections: [s], items: [
        this.harvard(s, 0),
        item(s, 1, "recurso", "Tu primer recurso (ejemplo)", [
          B("h", "Cómo usar este recurso"),
          B("p", "Edita este texto o bórralo y crea los tuyos con Editar contenido.")
        ])] };
    },
    /* Recurso interactivo en 3D: el bloque "plate" lleva los textos de cada zona. */
    harvard(s, pos) {
      return item(s, pos, "recurso", "El plato de Harvard", [
        B("p", "Una guía visual para repartir una comida saludable. Gira el plato, acércate y pulsa cada alimento para ver cómo aplicarlo en tu día a día."),
        { ...B("plate", ""), zones: plateZones() },
        B("h", "Una guía, no una norma"),
        B("p", "Es un punto de partida orientativo. Las cantidades y la elección de alimentos se ajustan a cada persona en su planificación.")
      ]);
    },
    plateZones,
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
