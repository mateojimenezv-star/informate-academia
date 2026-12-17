/* Contenido inicial. Se crea una sola vez (botón "Crear contenido inicial" o modo demo) y después se edita desde la web.
   Tipos de documento: plan, compra, nota (planificación) y recurso (recursos).
   Tipos de bloque: h (subtítulo), p (párrafo), li (viñeta), check (casilla). */
/* Formato dentro del texto (lo inserta la barra del editor sobre la parte seleccionada):
   [b]negrita[/b] · [c=#rrggbb]color[/c] · [t=150]tamaño en %[/t] · [f=serif|redonda|normal]letra[/f].
   academiaRich.html(texto) escapa el texto y convierte solo esas marcas (valores validados); plain(texto) las quita. */
window.academiaRich = (() => {
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const FONTS = { serif: 'var(--font-display, Georgia), Georgia, serif', redonda: 'ui-rounded, "Arial Rounded MT Bold", "Segoe UI Variable Display", system-ui, sans-serif', normal: "var(--font)" };
  const RX = [
    [/\[a=(left|center|right|justify)\]([\s\S]*?)\[\/a\]/g, (m, v, a) => `<span style="display:block;text-align:${v}">${a}</span>`],
    [/\[b\]([\s\S]*?)\[\/b\]/g, (m, a) => `<strong>${a}</strong>`],
    [/\[c=(#[0-9a-fA-F]{6})\]([\s\S]*?)\[\/c\]/g, (m, c, a) => `<span style="color:${c}">${a}</span>`],
    [/\[t=(\d{2,3})\]([\s\S]*?)\[\/t\]/g, (m, k, a) => (+k >= 50 && +k <= 300 ? `<span style="font-size:${+k / 100}em;line-height:1.2">${a}</span>` : a)],
    [/\[f=(serif|redonda|normal)\]([\s\S]*?)\[\/f\]/g, (m, f, a) => `<span style='font-family:${FONTS[f]}'>${a}</span>`]
  ];
  const TAG = /\[(?:a=(?:left|center|right|justify)|\/a|b|\/b|\/c|\/t|\/f|c=#[0-9a-fA-F]{6}|t=\d{2,3}|f=(?:serif|redonda|normal))\]/g;
  function html(t) {
    let s = esc(t);
    for (let n = 0; n < 8; n++) { const p = s; RX.forEach(([r, f]) => { s = s.replace(r, f); }); if (s === p) break; }
    return s.replace(TAG, ""); /* marcas sueltas (sin pareja) no se muestran */
  }
  const plain = t => String(t ?? "").replace(TAG, "");
  /* párrafos: cada línea es un <p>; las marcas no cruzan líneas (la barra las cierra en cada una) */
  const paras = (t, cls) => String(t ?? "").split(/\n+/).filter(x => x.trim()).map(x => `<p class="${cls}">${html(x)}</p>`).join("");
  /* tamaño de letra de poco en poco (A− · 100 % · A+), el mismo control en las tres barras de formato */
  const size = {
    next(pct, dir) {   /* dir: -1 baja, 1 sube, 0 vuelve a 100 */
      if (!dir) return 100;
      const n = dir > 0 ? Math.floor(pct / 5) * 5 + 5 : Math.ceil(pct / 5) * 5 - 5;
      return Math.max(60, Math.min(200, n));
    },
    control: `<span class="sz" role="group" aria-label="Tamaño de letra"><button type="button" data-sz="-1" aria-label="Letra más pequeña" title="Letra un poco más pequeña">A−</button><button type="button" data-sz="0" title="Volver al tamaño normal">100 %</button><button type="button" data-sz="1" aria-label="Letra más grande" title="Letra un poco más grande">A+</button></span>`,
    show(bar, pct) { const v = bar?.querySelector('[data-sz="0"]'); if (v) v.textContent = pct + " %"; },
    /* tamaño del primer carácter de la selección, en los tramos leídos de la página */
    ofRuns(runs, a) { let pos = 0; for (const r of runs) { pos += r.text.length; if (a < pos) return +r.t || 100; } return 100; }
  };
  return { html, plain, paras, size, has: t => { TAG.lastIndex = 0; return TAG.test(String(t ?? "")); } };
})();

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

  /* Textos del apartado Nutri-Score (bloque «nutri»). Se editan desde la web: Recursos → Editar contenido → el documento → bloque «Guía del Nutri-Score».
     Los id son fijos: cada uno es una diapositiva con su visualización. */
  const nutriSlides = () => [
    { id: "objetivo", name: "1 · El objetivo", title: "¿Cuál era el objetivo?",
      text: "Nutri-Score nace en Francia en 2017 con el objetivo de combatir la obesidad y las enfermedades crónicas, como la diabetes o las enfermedades cardiovasculares." },
    { id: "como", name: "2 · Cómo lo hicieron", title: "¿Cómo lo hicieron?",
      text: "Se basaron en un criterio de puntuación. Los alimentos con más calorías, grasas saturadas, azúcares y sal puntúan de forma negativa.\nPuntúan de forma positiva los que aportan más fibra, proteína, frutas, verduras, legumbres y frutos secos.\nLa E es la nota más negativa y la A, la más positiva." },
    { id: "procesados", name: "3 · Solo en procesados", title: "¿Te has fijado dónde aparece?",
      text: "Si te has fijado, esta puntuación solo aparece en productos procesados. Nunca verás una fruta o una verdura fresca puntuadas, y muy rara vez un cereal integral.\nSe entiende que son productos que de por sí son más saludables en comparación con otros." },
    { id: "chocapic", name: "4 · El ejemplo de los cereales", title: "Y entonces, ¿qué pasa con estos cereales?",
      text: "Debido a esta premisa, algunos alimentos que a priori no deberíamos incluir como base de nuestra alimentación aparecen con muy buena nota.\nNutri-Score no funciona como algo rígido: nos ofrece una orientación acerca de cuán saludable es el producto que estamos comprando." },
    { id: "utiles", name: "5 · Cuándo son útiles", title: "¿Cuándo son realmente útiles?",
      text: "Como en la mayoría de cosas, todo aquello que nos haga pensar poco o no razonar tiende a que simplifiquemos mucho las cosas, lo que nos lleva a equivocarnos con mucha más frecuencia. Nutri-Score es una buena alternativa visual para mantenernos atentos acerca de si estoy incluyendo un producto alto en sal, grasas saturadas, kcal o azúcar.\nEs probable que si utilizamos únicamente Nutri-Score como criterio único para comprar un alimento, estemos fallando.",
      question: "¿Estoy haciendo una buena selección de alimentos?" },
    { id: "decide", name: "6 · Tú decides", title: "¿Cuál escogerías pensando en tu salud?",
      text: "Ninguno de estos alimentos lleva Nutri-Score. Sin embargo, en términos de salud, es mejor escoger uno en comparación con el otro." },
    { id: "criterio", name: "7 · Tener criterio", title: "Es muy importante tener criterio",
      text: "Como puedes ver, es posible que hayas escogido el yogur entero frente al yogur vegetal o la carne roja frente a las legumbres. Fuera del marco de ciertos alimentos procesados, donde no aparecen este tipo de puntuaciones, es vital tener ciertos criterios a la hora de tomar mejores decisiones de salud." }
  ];

  /* Textos del recurso «Toma de decisiones en salud» (bloque «decide»). Se editan desde la web: Recursos → Editar contenido → el documento → bloque «Guía de decisiones».
     Los id son fijos: cada uno es una diapositiva con su visualización. */
  const decideSlides = () => [
    { id: "relevancia", name: "1 · ¿Me afecta?", title: "¿Hasta qué punto esto es relevante para mí?",
      text: "En redes sociales la carne tiene muy buena prensa: muchas personas la consideran la mejor fuente de proteínas.\nSin embargo, la evidencia apunta justo en la dirección contraria. No solo la carne, sino sobre todo los derivados cárnicos (embutidos, salchichas, bacon), se asocian con mayor riesgo de cáncer colorrectal, de enfermedad cardiovascular y de otras enfermedades crónicas." },
    { id: "espana", v: 2, name: "2 · En España", title: "Es muy probable que te afecte",
      text: "Esto es solo un ejemplo de tantos otros. En España se consume, al año, unas 33 veces más carne que legumbres: una relación de 33 a 1.\nPequeñas decisiones repetidas cada día, comida tras comida, pesan mucho más de lo que parece.",
      note: "Por persona y año: 110 kg de carne y 3,36 kg de legumbres (legumbres: compras de los hogares, 2024, MAPA).", ratio: "33" },
    { id: "mes", v: 2, name: "3 · Un día frente a un mes", title: "Lo que comes de carne en un día es lo que comes de legumbres en un mes",
      text: "Unos 280 gramos de carne al día equivalen a unos 280 gramos de legumbres al mes.\nDicho de otro modo: la carne de un solo día es la misma cantidad que la de legumbres de todo un mes.",
      note: "Carne: unos 280 g al día. Legumbres: 3,36 kg al año ÷ 12 = 280 g al mes." },
    { id: "estudio", name: "4 · Lo que dice el estudio", title: "Cambiar la fuente de la proteína tiene efectos medibles",
      text: "En el estudio OMNIVEG, 14 hombres sanos pasaron de una dieta mediterránea tradicional, donde la proteína animal era cerca del 63 % del total, a una versión vegana con la misma cantidad de proteína y de grasa, pero toda de origen vegetal.\nTras solo cuatro semanas mejoraron el colesterol, la tensión arterial y un marcador de inflamación.",
      note: "Muestra pequeña y estudio corto: son resultados orientativos, no una promesa individual." },
    { id: "conclusion", v: 3, name: "5 · En definitiva", title: "En definitiva, sí: esta decisión influye en ti",
      text: "Todos estos marcadores mejoraron partiendo de una dieta mediterránea tradicional, en la que la proteína animal ronda el 60 % del total y la carne roja y procesada es escasa.\nLas autoridades sanitarias españolas recomiendan consumir hasta 375 g de carne a la semana (3 raciones de 125 g), al menos 280 g de legumbres (4 raciones de 70 g) y minimizar el consumo de carne.\nLa media española está lejos de eso: unos 110 kg de carne al año por persona, y apenas unos 3,36 kg de legumbres.\nEn definitiva, sí: la decisión que tomas cada día influye en tu salud.",
      note: "Consumo semanal = kilos al año ÷ 52. Carne: 110 kg ÷ 52 ≈ 2.115 g a la semana. Legumbres: 3,36 kg ÷ 52 ≈ 65 g a la semana (compras de los hogares, 2024, MAPA)." }
  ];

  /* Textos del recurso «Ultraprocesados» (bloque «ultra»). Se editan desde la web: Recursos → Editar contenido → el documento → bloque «Guía de ultraprocesados».
     Los id son fijos: cada uno es una diapositiva con su visualización (en ultraprocesados.js). Para añadir otra, añade aquí un objeto con un id nuevo:
     los documentos que ya existen la reciben solos, en el orden de esta lista.
     v = versión del contenido: si cambia, los documentos ya creados pasan a usar estos textos en esa diapositiva (app.js, ultraOf). */
  const ultraSlides = () => [
    { id: "que", v: 2, name: "1 · Qué es", title: "¿Qué es un ultraprocesado?",
      text: "Es una formulación industrial: se fabrica con sustancias extraídas de los alimentos y con aditivos, y lleva poco o ningún alimento entero." },
    { id: "nova", v: 2, name: "2 · La clasificación NOVA", title: "La clasificación NOVA",
      text: "NOVA ordena los alimentos según cuánto se han transformado: desde los que están sin procesar o mínimamente procesados hasta los ultraprocesados.\nNo mira sus nutrientes: no te dice cuántas calorías, azúcar, grasa o sal tienen.",
      note: "NOVA mira cuánto se ha transformado el alimento, no sus nutrientes." },
    { id: "bombo", v: 3, name: "3 · Por qué tanto bombo", title: "¿Por qué tanto bombo?",
      text: "«Evita los ultraprocesados» es una premisa general. Responde a una necesidad real: mejorar la salud de la población.\nUn consumo alto de ultraprocesados se asocia con más obesidad, diabetes tipo 2, enfermedad cardiovascular, cáncer y mayor mortalidad. Es muy probable que, al reducirlos, la salud general mejore." },
    { id: "elige", v: 3, name: "4 · Quien los elige", title: "Quien los elige suele decidir peor",
      text: "Las personas que eligen ultraprocesados de forma general están tomando peores decisiones de salud en general.\nPero esto no se cumple en la mayoría de las ocasiones." },
    { id: "cabida", v: 4, name: "5 · ¿Debería tenerles miedo?", title: "¿Debería tenerles miedo?",
      text: "No hay que ser tan alarmista. Tanto procesados como ultraprocesados pueden tener cabida diaria en nuestra alimentación.\nProcesado no es lo mismo que ultraprocesado. Y dentro de los ultraprocesados tampoco son iguales: un refresco o la bollería no son lo mismo que una bebida de soja o un hummus." },
    { id: "aliado", v: 3, name: "6 · En un plato equilibrado", title: "¿Qué lugar tienen en un plato equilibrado?",
      text: "Muchas veces, los procesados y algunos ultraprocesados nos ahorran tiempo. Bien elegidos, tienen cabida en una alimentación saludable.\nToma como guía el plato de Harvard: la mitad, verduras y frutas; un cuarto, cereales integrales; y otro cuarto, proteína saludable. Con aceite de oliva y agua.",
      note: "Prepara una cena con verdura congelada, legumbres cocidas o tofu y un cereal integral. Si usas pan envasado, lee antes su etiqueta." }
  ];

  /* Textos del recurso «¿Cuánta gente muere en España por lo que come?» (bloque «gbd»). Se editan desde la web: Recursos → Editar contenido → el documento → bloque «Guía de la carga de la dieta».
     No son diapositivas que se pasan: es un recorrido con scroll. Los id son fijos: cada uno es una sección con su gráfico (gbd.js, que también guarda las cifras).
     v = versión del contenido: si cambia, los documentos ya creados pasan a usar estos textos en esa sección (app.js, gbdOf).
     Estudio: López-Gil JF, López-Moreno M, et al. Int J Food Sci Nutr. 2026;77(7-8):659-674. doi:10.1080/09637486.2026.2763604 (GBD 2023). */
  const gbdSlides = () => [
    { id: "porque", v: 1, name: "1 · Por qué insisto", title: "Por qué insisto tanto en comer más vegetales",
      text: "En los recursos anteriores has visto cómo leer una etiqueta, qué mide el Nutri-Score, cuánto pesan las decisiones de cada día y qué lugar ocupan los ultraprocesados.\nEste recurso te ayuda a entender por qué todo eso importa: mira lo que le pasa a toda una población.\nY explica por qué insisto en incorporar una mayor proporción de vegetales (verduras, frutas y cereales integrales) en tu alimentación." },
    { id: "cifra", v: 2, name: "2 · La cifra", title: "Unas 37.000 muertes en un solo año",
      text: "En 2023, el estudio atribuye a la dieta 36.954 muertes de adultos en España. Son casi 1 de cada 10 de las muertes de adultos por enfermedades no transmisibles (el 9,4 %).\nLa mayoría fueron por enfermedad cardiovascular: unas 20.460.",
      note: "Estimaciones del Global Burden of Disease 2023 para adultos de 25 años o más." },
    { id: "metodo", v: 1, name: "3 · Qué midieron", title: "15 factores, 33 años",
      text: "El estudio analizó 15 factores de la alimentación entre 1990 y 2023. Estimó cuántas muertes se relacionan con ellos y cuántos años de vida con buena salud se pierden: 800.138 solo en 2023. Son cálculos para toda la población. No dicen qué te va a pasar a ti.",
      note: "Esos años se llaman AVAD: suman los que se pierden por morir antes de tiempo y los que se viven con una enfermedad o una discapacidad." },
    { id: "ranking", v: 2, name: "4 · Lo que más pesa", title: "Lo que más pesa es lo que falta",
      text: "Estos son los cinco factores con más muertes atribuidas. El primero no es algo que comamos de más, sino de menos.",
      note: "AVAD: años de vida con buena salud que se pierden. Los factores se solapan, así que no se suman entre sí." },
    { id: "falta", v: 2, name: "5 · Lo que falta", title: "¿Qué falta en tu cocina?",
      text: "De media, comemos menos fruta, verdura, fibra y frutos secos del mínimo que el estudio toma como referencia. Y de cereales integrales y legumbres, casi nada.",
      note: "Media por persona y día en 2023, adultos de ambos sexos, ajustada por edad." },
    { id: "sexos", v: 1, name: "6 · Quién come qué", title: "No todos comemos igual",
      text: "Los hombres cargan con más muertes y más años perdidos por la dieta que las mujeres. Estas son las diferencias en el plato.",
      note: "Consumo medio por persona y día en 2023. En cada tarjeta, las barras de un mismo alimento comparten escala." },
    { id: "tendencia", v: 2, name: "7 · ¿Mejor o peor?", title: "Menos riesgo, pero no menos muertes",
      text: "Para una misma edad, el riesgo de morir por causas ligadas a la dieta ha bajado a la mitad desde 1990. Aun así, el total de muertes no baja: somos más y, sobre todo, más mayores.",
      note: "El aumento del 9 % es incierto: el margen va de −6,1 % a +43,2 %. La bajada del riesgo se frena a partir de 2013. El tramo «menos riesgo a cada edad» está calculado por diferencia con las otras cifras." },
    { id: "final", v: 2, name: "8 · En definitiva", title: "Empieza por llenar medio plato",
      text: "Más verduras, frutas, legumbres y cereales integrales. Menos carne roja y procesada, sal y bebidas azucaradas.",
      note: "El reparto es el del plato de Harvard, no sale de este estudio. Son datos de población: lo que te conviene a ti lo concretamos en tu planificación." }
  ];

  /* Textos del recurso «¿Cuánta proteína necesitamos?» (bloque «prote»). Se editan desde la web: Recursos → Editar contenido → el documento → bloque «Guía de la proteína».
     Los id son fijos: cada uno es una diapositiva con su visualización (proteina.js, que también guarda las cifras y sus fuentes).
     v = versión del contenido: si cambia, los documentos ya creados pasan a usar estos textos en esa diapositiva (app.js, proteOf).
     Estudio central: Rand WM, Pellett PL, Young VR. Am J Clin Nutr. 2003;77(1):109-127. doi:10.1093/ajcn/77.1.109 */
  const proteSlides = () => [
    { id: "balance", v: 1, name: "1 · El balance de nitrógeno", title: "Tu cuerpo lleva una cuenta de proteína",
      text: "Funciona como una cuenta del banco. Lo que entra es la proteína que comes. Lo que sale es la que pierdes cada día por la orina, las heces, la piel y el sudor.\nComo la proteína es la principal fuente de nitrógeno del cuerpo, basta con medir el nitrógeno que entra y el que sale. A esa resta se le llama balance de nitrógeno." },
    { id: "punto", v: 1, name: "2 · Buscar el equilibrio", title: "La cifra está donde entra lo mismo que sale",
      text: "Para saber cuánta proteína necesitas, se da a cada persona varias cantidades distintas, unos días cada una, y se mide su balance.\nCon poca proteína el balance es negativo; con mucha, positivo. El punto donde cruza el cero es su necesidad.",
      note: "El balance de nitrógeno mide el saldo de proteína de todo el cuerpo: lo que se fabrica menos lo que se pierde." },
    { id: "rand", v: 1, name: "3 · El metaanálisis de Rand", title: "Rand y colaboradores (2003): la base de la recomendación actual",
      text: "Este equipo reunió los estudios de balance de nitrógeno en personas adultas y sanas, y solo se quedó con los que estaban bien hechos.\nCon los datos de cada persona calcularon en qué punto el nitrógeno que entra iguala al que sale. Es la base de las recomendaciones de la OMS y de Estados Unidos." },
    { id: "ruido", v: 1, name: "4 · Error o diferencia real", title: "Mucha de la «variabilidad» era error de medida",
      text: "Muchos estudios anteriores no dejaban tiempo para que el cuerpo se adaptara, medían en condiciones poco controladas o usaban unidades distintas. Todo eso añade ruido.\nRand separó ese error de las diferencias reales entre personas. Resultado: las personas nos parecemos más de lo que se creía." },
    { id: "cifra", v: 1, name: "5 · De 0,66 a 0,83", title: "De la necesidad media a la recomendación",
      text: "La necesidad media es de 0,66 g de proteína por kilo de peso y día. Pero con la media solo cubres a la mitad de las personas.\nPor eso se suma un margen: dos veces la variación entre personas (12,5 % cada una). Así sale 0,83 g por kilo, que cubre a unas 97 o 98 de cada 100 personas adultas y sanas.",
      note: "Supone proteína de buena calidad y una dieta que cubre la energía y el resto de nutrientes. En la práctica se redondea a 0,8 g por kilo." },
    { id: "energia", v: 1, name: "6 · La energía manda", title: "Sin energía suficiente, la proteína se quema",
      text: "Si comes menos calorías de las que gastas, el cuerpo usa parte de los aminoácidos como combustible en lugar de para construir.\nEn cambio, con energía suficiente, sobre todo con hidratos de carbono, la proteína se ahorra. Por eso un estudio sin energía controlada da cifras de proteína más altas de lo necesario." },
    { id: "deporte", v: 1, name: "7 · ¿Y si entreno?", title: "¿Y si hago deporte?",
      text: "La Sociedad Internacional de Nutrición Deportiva (ISSN) propone entre 1,4 y 2,0 g por kilo para quien entrena.\nMi postura: esas cifras se apoyan en estudios que no respetan el periodo de adaptación. Cuando se deja adaptarse al cuerpo y la energía es suficiente, no hay una razón sólida para pasar de la recomendación oficial, también si entrenas fuerza o resistencia.",
      note: "Es un tema con debate abierto. Si entrenas, lo ajustamos en tu planificación." },
    { id: "falacia", v: 1, name: "8 · La trampa lógica", title: "Más síntesis no es más músculo",
      text: "Para ganar músculo hace falta fabricar proteína muscular. Pero de ahí no se sigue que cuanta más proteína fabriques después de comer, más músculo vayas a ganar.\nEs un error de lógica muy común. Mira el ejemplo." },
    { id: "final", v: 1, name: "9 · En definitiva", title: "Con 0,8 g por kilo cubres tus necesidades",
      text: "Si eres una persona adulta y sana, comes la energía que gastas y tu proteína es variada, unos 0,8 g por kilo al día cubren tus necesidades, entrenes o no.\nMás importante que sumar gramos de proteína es comer suficiente y bien." }
  ];

  /* Textos del recurso «¿Azúcar, edulcorantes o miel?» (bloque «azucar»). Se editan desde la web: Recursos → Editar contenido → el documento → bloque «Guía del azúcar».
     Los id son fijos: cada uno es una diapositiva con su visualización (azucar.js, que también guarda las cifras y sus fuentes).
     v = versión del contenido: si cambia, los documentos ya creados pasan a usar estos textos en esa diapositiva (app.js, azucarOf). */
  const azucarSlides = () => [
    { id: "riesgo", v: 1, name: "1 · El riesgo del azúcar", title: "El azúcar pesa más cuando se bebe",
      text: "Tomar mucho azúcar se asocia a más riesgo de obesidad, diabetes tipo 2 y enfermedad cardiovascular.\nDonde más se nota es en los refrescos y otras bebidas azucaradas: se toman rápido, sacian poco y suman mucho azúcar sin darte cuenta." },
    { id: "edulcorantes", v: 1, name: "2 · ¿Edulcorantes?", title: "¿Entonces, mejor edulcorantes?",
      text: "Sí. Si comparamos un edulcorante sin calorías con el azúcar, a largo plazo el edulcorante es la opción más saludable.\nPero ojo con el objetivo: no se trata solo de cambiar un dulce por otro." },
    { id: "transicion", v: 1, name: "3 · Un puente", title: "El edulcorante es un puente, no el destino",
      text: "El objetivo no es solo reducir el azúcar que usas para endulzar, sino dejar de necesitar los dos.\nPiensa en el edulcorante como una transición: primero sustituyes el azúcar y después vas bajando el dulzor poco a poco.",
      note: "La OMS recomienda reducir el dulzor de la dieta en general, no solo cambiar el azúcar por edulcorantes." },
    { id: "miel", v: 1, name: "4 · Miel o azúcar", title: "¿Qué es mejor para endulzar, la miel o el azúcar?",
      text: "Es una comparación que se hace muchísimo. Mucha gente piensa que la miel, por ser natural, ya es más sana.\nEs verdad que tiene un poco menos de azúcar por gramo, porque lleva agua. Pero sigue siendo azúcar: para la OMS, la miel cuenta como azúcar libre, igual que el de mesa." },
    { id: "halo", v: 1, name: "5 · El efecto halo", title: "«Como es sana, le echo un poco más»",
      text: "Aquí hay algo de conducta muy curioso: el efecto halo. Si pensamos que un alimento es saludable, nos permitimos comer más.\nCon la miel pasa lo mismo. Como parece más sana, le añadimos una cucharadita más. Al final, el azúcar que tomamos acaba siendo muy parecido." },
    { id: "naturales", v: 1, name: "6 · Siropes, coco y panela", title: "¿Y el sirope de agave, el azúcar de coco o la panela?",
      text: "Siropes vegetales, azúcar de coco, panela o azúcar moreno: la conclusión es la misma que con la miel. Son otra forma de endulzar, pero no son sanos por ser naturales.\nY si endulzan algo menos, solemos echar más para conseguir el mismo dulzor. Llegamos al mismo punto." },
    { id: "final", v: 1, name: "7 · En definitiva", title: "Endulzar menos, no endulzar distinto",
      text: "Miel, panela, siropes o azúcar moreno: todos son azúcar y están en el mismo escalón.\nEl edulcorante sí es mejor que el azúcar, como paso intermedio. La meta es que tu paladar necesite cada vez menos dulzor." }
  ];

  /* Textos del recurso «¿Refresco cero o azucarado?» (bloque «refresco»). Se editan desde la web: Recursos → Editar contenido → el documento → bloque «Guía del refresco».
     Los id son fijos: cada uno es una diapositiva con su visualización (refresco.js, que también guarda las cifras y sus fuentes). */
  const refrescoSlides = () => [
    { id: "azucar", v: 1, name: "1 · El azúcar de la lata", title: "¿Cuánto azúcar llevas en la mano?",
      text: "Un refresco de cola normal lleva unos 35 g de azúcar por lata. La versión cero, nada.\nMueve el deslizador y compáralo con lo que la OMS considera razonable para todo el día." },
    { id: "cambio", v: 1, name: "2 · ¿Mejor el cero?", title: "¿Entonces es mejor el refresco cero?",
      text: "Podríamos decir que sí: el cero no aporta ni azúcar ni calorías.\nEn ensayos con personas, cambiar el azucarado por el cero se asocia a algo menos de peso y de grasa corporal.",
      note: "Que sea mejor que el azucarado no quiere decir que sea una bebida saludable." },
    { id: "seguro", v: 1, name: "3 · ¿Son seguros?", title: "¿Y los edulcorantes son seguros?",
      text: "A dosis de consumo normal, los edulcorantes autorizados se consideran seguros.\nLas cantidades que muestran daño en el laboratorio no son las que se toman con un refresco. Entre unas y otras hay un margen enorme." },
    { id: "latas", v: 1, name: "4 · ¿Cuántas latas?", title: "¿Cuántas latas harían falta?",
      text: "Pon tu peso y mira cuántas latas tendrías que beber cada día, toda la vida, para llegar al límite seguro del aspartamo, uno de los edulcorantes más usados." },
    { id: "agua", v: 1, name: "5 · ¿Como el agua?", title: "¿Es tan saludable como el agua?",
      text: "Obviamente, no. Nada va a superar al agua.\nEl refresco cero queda en medio: mejor que el azucarado, peor que el agua." },
    { id: "final", v: 1, name: "6 · En definitiva", title: "Un buen paso, no la meta",
      text: "Para alguien que toma varios refrescos azucarados al día, pasarse al cero puede ser una decisión inteligente.\nY desde ahí, el siguiente paso es el agua." }
  ];

  /* Textos del recurso «¿Nos interesa un alimento por tener muchos nutrientes?» (bloque «matriz»). Se editan desde la web: Recursos → Editar contenido → el documento → bloque «Guía del reduccionismo».
     Los id son fijos: cada uno es una diapositiva con su visualización (matriz.js, que también guarda las cifras y sus fuentes). */
  const matrizSlides = () => [
    { id: "pregunta", v: 1, name: "1 · La pregunta", title: "¿Nos interesa un alimento por tener muchos nutrientes?",
      text: "Después de los bloques anteriores, creo que ya tienes el poder suficiente para contestar tú mism@ a esta pregunta.\nPero si no lo tienes claro, antes de que respondas, vamos a verlo con un ejemplo." },
    { id: "guano", v: 1, name: "2 · Un ejemplo", title: "¿Comerías heces de murciélago?",
      text: "Si solo miramos el potasio y el fósforo, las heces de murciélago (el guano) ganan al plátano con muchísima holgura.\nNadie lo consideraría un alimento. Y eso demuestra que la cifra de un nutriente, por sí sola, no dice nada.",
      note: "El guano es un fertilizante, no un alimento: no lo pruebes. Sus cifras son un cálculo aproximado y varían mucho de un producto a otro." },
    { id: "reduccion", v: 1, name: "3 · Reduccionismo", title: "Esto, en nutrición, se llama reduccionismo",
      text: "Y si ya conocías la respuesta, siento haber puesto un ejemplo tan gráfico.\nReduccionismo es reducir un alimento únicamente a sus nutrientes. Y las cosas no son tan así." },
    { id: "matriz", v: 1, name: "4 · La matriz", title: "Comemos alimentos, no nutrientes sueltos",
      text: "Cuando comes un alimento no ingieres solo unos nutrientes aislados: ingieres la matriz completa del alimento. Cómo están unidos, dónde están guardados y todo lo que los acompaña.\nEste argumento lo habrás visto infinidad de veces en redes sociales." },
    { id: "final", v: 1, name: "5 · En definitiva", title: "Cambia la pregunta",
      text: "Muchas veces nos preguntamos qué alimento tiene más nutrientes, en vez de preguntarnos qué alimentos nos harán vivir más, vivir mejor y a un coste razonable.\nQue un alimento tenga muchos nutrientes no implica, por sí solo, que nos dé más salud." }
  ];

  /* Textos del recurso «¿Nos interesa un alimento por ser natural?» (bloque «natural»). Se editan desde la web: Recursos → Editar contenido → el documento → bloque «Guía de lo natural».
     Los id son fijos: cada uno es una diapositiva con su visualización (natural.js, que también guarda las fuentes). */
  const naturalSlides = () => [
    { id: "pregunta", v: 2, name: "1 · La pregunta", title: "¿Nos interesa un alimento por ser natural?",
      text: "Es probable que hayas escuchado que un alimento es mejor cuanto más natural es.\nSé que, llegados a este punto, ya sabrías responder. Pero de nuevo vamos a llevar el caso al extremo." },
    { id: "cianuro", v: 1, name: "2 · Un ejemplo", title: "El cianuro también es natural",
      text: "Algunas plantas y semillas lo producen. Más natural, imposible.\nSin embargo, de momento no me he encontrado a nadie que recomiende cianuro." },
    { id: "salud", v: 1, name: "3 · Lo que importa", title: "Natural no es una recomendación de salud",
      text: "Hacer recomendaciones de salud según lo natural que es algo es irresponsable.\nA mí lo que me interesa es si ese alimento se relaciona con mayores beneficios para mi salud." },
    { id: "falacia", v: 1, name: "4 · En definitiva", title: "Esto se conoce como falacia naturalista",
      text: "Basar tu alimentación en alimentos naturales únicamente por el mero hecho de que sean naturales no implica mejorar tus resultados de salud." }
  ];

  /* Textos del recurso «¿Cuánta desinformación sobre nutrición hay en redes?» (bloque «influ»). Se editan desde la web: Recursos → Editar contenido → el documento → bloque «Guía de los influencers».
     Los id son fijos: cada uno es una diapositiva con su visualización (influencers.js, que guarda también las cifras y las fuentes). */
  const influSlides = () => [
    { id: "contexto", v: 3, name: "1 · El contexto", title: "5.700 millones de personas utilizan redes sociales",
      text: "Para generar un contexto: el 69 % de la población mundial utiliza redes sociales, y en ellas se hacen a diario aseveraciones, afirmaciones y recomendaciones acerca de nutrición.\nEl problema es que la desinformación corre más rápido y llega a más gente que la información correcta. Eso genera confusión y hace perder la confianza en la ciencia." },
    { id: "pregunta", v: 3, name: "2 · La pregunta", title: "¿Cuánta desinformación sobre nutrición hay en redes sociales?",
      text: "Es la pregunta que se hizo este estudio, publicado en 2026 en JMIR Formative Research. Para responderla, analizó las afirmaciones y recomendaciones sobre nutrición que publicaron en Instagram y TikTok los 100 influencers de nutrición con más seguidores.\nCada publicación se valoró con criterios basados en la evidencia. En las siguientes diapositivas verás qué significa eso, a quién estudiaron y qué encontraron." },
    { id: "evidencia", v: 3, name: "3 · Qué es evidencia", title: "¿Qué es la nutrición basada en la evidencia?",
      text: "La nutrición basada en la evidencia es la que usa la evidencia científica para fundamentar sus afirmaciones y recomendaciones.\nEn este estudio, una afirmación o recomendación se consideró basada en la evidencia si era consistente con la evidencia disponible, teniendo en cuenta la calidad y la aplicabilidad de esa evidencia, así como sus fortalezas y limitaciones. No bastaba con un estudio suelto." },
    { id: "objetivo", v: 3, name: "4 · El objetivo", title: "El objetivo del estudio",
      text: "Este estudio tuvo como objetivo cuantificar la prevalencia de contenido nutricional clasificado de baja calidad, indicativo de desinformación según criterios basados en evidencia, publicado durante 12 meses por macro y mega influencers en Instagram y TikTok.\nAdemás, con un análisis temático, estudió cómo se contaba esa desinformación." },
    { id: "quienes", v: 3, name: "5 · Quiénes", title: "¿Cuántos influencers y a quiénes se consideró así?",
      text: "Se analizaron 100 influencers. El estudio consideraba influencer a quien crea contenido, reúne a un público y puede cambiar lo que piensa o hace.\nMacro influencers: de 100.000 a 1 millón de seguidores. Mega influencers: más de 1 millón. Todos publicaban sobre nutrición a menudo." },
    { id: "titulos", v: 3, name: "6 · Sus títulos", title: "¿Cuánta gente tenía titulación y cuánta no?",
      text: "Solo 24 de cada 100 influencers tenían una titulación en nutrición que se pudiera comprobar, y de ellos solo 9 eran dietistas con la credencial verificada.\nDel resto, unos usaban títulos de nutrición no reconocidos, otros habían estudiado otra carrera y 34 no tenían ninguna titulación universitaria conocida." },
    { id: "apodos", v: 3, name: "7 · Cómo se presentaban", title: "Bajo qué seudónimos y títulos los encontraron",
      text: "Estos son los seudónimos y otros títulos que fue común encontrar en sus perfiles. 23 de los 100 usaban títulos de nutrición que no se podían comprobar o que no eran una acreditación profesional, y 29 se presentaban como expertos en «medicina funcional».\nEn países como Australia, Reino Unido o EE. UU., llamarse «nutricionista» no garantiza tener titulación en nutrición." },
    { id: "criterios", v: 3, name: "8 · Cómo lo midieron", title: "Los criterios para identificar la desinformación",
      text: "Cada publicación se valoró con tres criterios basados en evidencia, de 1 a 5 puntos cada uno. Dos dietistas puntuaron por separado las 1.000 publicaciones y, si no se ponían de acuerdo, decidía una tercera persona.\nAntes, diez profesionales probaron el sistema con 20 publicaciones y coincidieron bastante." },
    { id: "hallazgos", v: 3, name: "9 · Lo que encontraron", title: "Principales hallazgos: casi 8 de cada 10 publicaciones eran desinformación",
      text: "De las 1.000 publicaciones analizadas, 785 tenían contenido nutricional clasificado de baja calidad, indicativo de desinformación. Solo 168 fueron de alta calidad.\nNo representa todo internet: son las afirmaciones y recomendaciones de los influencers con más alcance, que es justo lo que más gente ve." },
    { id: "temas", v: 3, name: "10 · Cinco temas", title: "Los cinco temas principales del análisis temático",
      text: "El análisis temático se hizo sobre las 785 publicaciones de baja calidad, para estudiar las características de sus afirmaciones y recomendaciones.\nDe él salieron cinco temas principales. Toca cada uno." },
    { id: "conclusion", v: 3, name: "11 · En definitiva", title: "La conclusión de los autores y la nuestra",
      text: "Los autores concluyeron que buena parte de la desinformación la difunden influencers sin titulación, fuera de cualquier control profesional, que mezclan educación, opinión y publicidad. Piden más regulación, que las redes asuman su parte, más educación mediática y más profesionales cualificados en redes.\nNuestra conclusión: antes de creerte una aseveración sobre nutrición, hazle estas cuatro preguntas." }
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
        ]), this.etiquetado(s, 1), this.nutriscore(s, 2), this.decisiones(s, 3), this.ultraprocesados(s, 4), this.gbd(s, 5), this.proteina(s, 6), this.azucar(s, 7), this.refresco(s, 8), this.matriz(s, 9), this.natural(s, 10), this.influ(s, 11)] };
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
    /* Apartado Nutri-Score: subtítulo, introducción y el bloque "nutri" con las 5 diapositivas. */
    nutriscore(s, pos) {
      return item(s, pos, "recurso", "Nutri-Score", [
        B("h", "¿Debería fijarme en él?"),
        B("p", "Muchas veces habrás escuchado que el Nutri-Score no vale para nada. Y es que sus puntuaciones carecen de sentido alguno. ¿Qué tan cierto es esto?"),
        { ...B("nutri", ""), slides: nutriSlides() }
      ]);
    },
    nutriSlides,
    /* Toma de decisiones en salud: subtítulo, introducción y el bloque "decide" con 5 diapositivas. */
    decisiones(s, pos) {
      return item(s, pos, "recurso", "Toma de decisiones en salud", [
        B("h", "¿Cuánto pesan nuestras decisiones?"),
        B("p", "Algunas decisiones parecen pequeñas, pero se repiten cada día. Veamos hasta qué punto importan."),
        { ...B("decide", ""), slides: decideSlides() }
      ]);
    },
    decideSlides,
    /* Ultraprocesados: subtítulo y el bloque "ultra" con sus diapositivas. */
    ultraprocesados(s, pos) {
      return item(s, pos, "recurso", "Ultraprocesados", [
        B("h", "¿Debo evitarlos?"),
        { ...B("ultra", ""), slides: ultraSlides() }
      ]);
    },
    ultraSlides,
    /* ¿Cuánta gente muere en España por lo que come?: subtítulo y el bloque «gbd» con sus diapositivas. */
    gbd(s, pos) {
      return item(s, pos, "recurso", "¿Cuánta gente muere en España por lo que come?", [
        B("h", "Lo que dice el Global Burden of Disease 2023"),
        { ...B("gbd", ""), slides: gbdSlides() }
      ]);
    },
    gbdSlides,
    /* ¿Cuánta proteína necesitamos?: subtítulo y el bloque «prote» con sus diapositivas. */
    proteina(s, pos) {
      return item(s, pos, "recurso", "¿Cuánta proteína necesitamos?", [
        B("h", "Lo que dice el balance de nitrógeno"),
        { ...B("prote", ""), slides: proteSlides() }
      ]);
    },
    proteSlides,
    /* ¿Azúcar, edulcorantes o miel?: subtítulo y el bloque «azucar» con sus diapositivas. */
    azucar(s, pos) {
      return item(s, pos, "recurso", "¿Azúcar, edulcorantes o miel?", [
        B("h", "Qué es mejor para endulzar"),
        { ...B("azucar", ""), slides: azucarSlides() }
      ]);
    },
    azucarSlides,
    /* ¿Refresco cero o azucarado?: subtítulo y el bloque «refresco» con sus diapositivas. */
    refresco(s, pos) {
      return item(s, pos, "recurso", "¿Refresco cero o azucarado?", [
        B("h", "Mejor que el azucarado, peor que el agua"),
        { ...B("refresco", ""), slides: refrescoSlides() }
      ]);
    },
    refrescoSlides,
    /* ¿Nos interesa un alimento por tener muchos nutrientes?: subtítulo y el bloque «matriz» con sus diapositivas. */
    matriz(s, pos) {
      return item(s, pos, "recurso", "¿Nos interesa un alimento por tener muchos nutrientes?", [
        B("h", "El reduccionismo nutricional"),
        { ...B("matriz", ""), slides: matrizSlides() }
      ]);
    },
    matrizSlides,
    /* ¿Nos interesa un alimento por ser natural? */
    natural(s, pos) {
      return item(s, pos, "recurso", "¿Nos interesa un alimento por ser natural?", [
        B("h", "Natural no es sinónimo de sano"),
        { ...B("natural", ""), slides: naturalSlides() }
      ]);
    },
    naturalSlides,
    /* ¿Cuánta desinformación sobre nutrición hay en redes? */
    influ(s, pos) {
      return item(s, pos, "recurso", "¿Cuánta desinformación sobre nutrición hay en redes?", [
        B("h", "Lo que publican los grandes influencers de nutrición"),
        { ...B("influ", ""), slides: influSlides() }
      ]);
    },
    influSlides,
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
