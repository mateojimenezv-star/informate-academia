/* Contenido inicial. Se crea una sola vez (botón "Crear contenido inicial" o modo demo) y después se edita desde la web.
   Tipos de documento: plan, compra, nota (planificación) y recurso (recursos).
   Tipos de bloque: h (subtítulo), p (párrafo), li (viñeta), check (casilla). */
(() => {
  const uid = () => (crypto.randomUUID ? crypto.randomUUID() : "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, c => { const r = Math.random() * 16 | 0; return (c === "x" ? r : (r & 3 | 8)).toString(16); }));
  const B = (t, text) => ({ id: uid(), t, text });
  const section = (area, title, pos, published, patient_id = null) => ({ id: uid(), area, patient_id, title, pos, published });
  const item = (s, pos, type, title, blocks) => ({ id: uid(), section_id: s.id, pos, type, title, blocks });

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
      return { sections: [s], items: [item(s, 0, "recurso", "Tu primer recurso (ejemplo)", [
        B("h", "Cómo usar este recurso"),
        B("p", "Edita este texto o bórralo y crea los tuyos con Editar contenido.")
      ])] };
    },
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
