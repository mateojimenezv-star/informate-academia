/* Contenido de ejemplo. Todo se edita desde la web (botón "Editar contenido").
   Tipos de documento: plan, compra, guia, receta, nota.
   Tipos de bloque: h (subtítulo), p (párrafo), li (viñeta), check (casilla). */
window.SEED = {
  version: 1,
  areas: {
    recursos: {
      title: "Recursos",
      intro: "Guías, recetas y material de apoyo para entender por qué comes como comes, con evidencia y sin promesas milagro.",
      tag: "Biblioteca",
      sections: [
        { id: "r-s1", title: "Empieza aquí", items: [
          { id: "r-1", type: "nota", title: "Cómo usar esta plataforma", done: true, blocks: [
            { t: "p", text: "Aquí tienes tu material ordenado en dos sitios: Recursos (guías y recetas para consultar cuando quieras) y Planificación nutricional (tu plan semana a semana y tu lista de la compra)." },
            { t: "li", text: "Marca cada documento como completado cuando lo hayas leído." },
            { t: "li", text: "Las casillas de las listas de la compra se guardan en tu dispositivo." },
            { t: "li", text: "Si algo no te encaja, apúntalo y lo ajustamos en el siguiente seguimiento." }
          ]}
        ]},
        { id: "r-s2", title: "Guías", items: [
          { id: "r-2", type: "guia", title: "Leer una etiqueta sin perderte", done: false, blocks: [
            { t: "h", text: "Tres sitios donde mirar primero" },
            { t: "li", text: "La lista de ingredientes: van de mayor a menor cantidad." },
            { t: "li", text: "La tabla nutricional por 100 g, para comparar productos entre sí." },
            { t: "li", text: "La porción real: a veces lo que te comes no es la ración que marca el envase." },
            { t: "p", text: "Un reclamo en el frente del envase (\"natural\", \"fit\", \"sin azúcares añadidos\") no sustituye a leer lo anterior." }
          ]},
          { id: "r-3", type: "guia", title: "Cómo detectar una falacia en nutrición", done: false, blocks: [
            { t: "h", text: "Señales de que conviene dudar" },
            { t: "li", text: "Promete un resultado rápido o garantizado." },
            { t: "li", text: "Usa un testimonio personal como si fuera una prueba." },
            { t: "li", text: "\"Natural\" se presenta como sinónimo de sano o de seguro." },
            { t: "li", text: "Un estudio en células o ratones se vende como si valiera para personas." },
            { t: "p", text: "Ante una afirmación, pregúntate: ¿quién lo dice?, ¿qué evidencia hay?, ¿en qué población se probó?" }
          ]}
        ]},
        { id: "r-s3", title: "Recetas", items: [
          { id: "r-4", type: "receta", title: "Bol de avena y fruta (ejemplo)", done: false, blocks: [
            { t: "h", text: "Ingredientes" },
            { t: "li", text: "Copos de avena, leche o bebida vegetal, una fruta de temporada." },
            { t: "h", text: "Preparación" },
            { t: "p", text: "Calienta la avena con la leche unos minutos, añade la fruta troceada y listo. Sustituye este texto por tu receta." }
          ]}
        ]}
      ]
    },

    planificacion: {
      title: "Planificación nutricional",
      intro: "Tu plan semana a semana y tu lista de la compra, siempre a mano. Los ejemplos de esta página los sustituyes por el plan real.",
      tag: "Plan personalizado",
      sections: [
        { id: "p-s1", title: "Semana 1", items: [
          { id: "p-1", type: "plan", title: "Plan de la semana 1", done: false, blocks: [
            { t: "p", text: "Ejemplo de estructura. Cambia comidas, cantidades y notas a tu gusto." },
            { t: "h", text: "Lunes" },
            { t: "li", text: "Desayuno: " },
            { t: "li", text: "Comida: " },
            { t: "li", text: "Cena: " },
            { t: "h", text: "Martes" },
            { t: "li", text: "Desayuno: " },
            { t: "li", text: "Comida: " },
            { t: "li", text: "Cena: " }
          ]},
          { id: "p-2", type: "compra", title: "Lista de compra · semana 1", done: false, blocks: [
            { t: "h", text: "Frutas y verduras" },
            { t: "check", text: "Fruta de temporada", done: false },
            { t: "check", text: "Verdura para dos comidas", done: false },
            { t: "h", text: "Despensa" },
            { t: "check", text: "Legumbres cocidas", done: false },
            { t: "check", text: "Copos de avena", done: false },
            { t: "h", text: "Proteína" },
            { t: "check", text: "Huevos", done: false }
          ]}
        ]},
        { id: "p-s2", title: "Semana 2", items: [
          { id: "p-3", type: "plan", title: "Plan de la semana 2", done: false, blocks: [
            { t: "p", text: "Escribe aquí el plan de la segunda semana." }
          ]},
          { id: "p-4", type: "compra", title: "Lista de compra · semana 2", done: false, blocks: [
            { t: "check", text: "Añade aquí lo que necesites", done: false }
          ]}
        ]},
        { id: "p-s3", title: "Seguimiento", items: [
          { id: "p-5", type: "nota", title: "Check-in semanal", done: false, blocks: [
            { t: "li", text: "¿Qué te ha resultado fácil esta semana?" },
            { t: "li", text: "¿Qué te ha costado o no te ha encajado?" },
            { t: "li", text: "¿Qué quieres ajustar para la siguiente?" }
          ]}
        ]}
      ]
    }
  }
};
