/* =====================================================================
   CONTENIDO DE LA EXPO
   ---------------------------------------------------------------------
   Aquí vive TODO el texto de la página. Para cambiar la info no tienes
   que tocar el diseño ni la lógica: solo edita este archivo.

   Reglas para no romper nada:
   - Cada texto va entre comillas "así".
   - Después de cada elemento de una lista va una coma ,
   - Si un texto necesita comillas adentro, usa comillas tipográficas “ ”
   - Guarda (Ctrl+S) y recarga el navegador para ver el cambio.
   ===================================================================== */

const CONTENIDO = {

  /* ---------- Datos generales ---------- */
  proyecto: {
    titulo: "Biología celular y bioquímica",
    equipo: "Equipo 5",
    // Aparecen en la portada. Agrega o quita nombres.
    integrantes: ["Carol Balderas", "Luis Reyes", "Nashla Pozos", "Juan Pablo", "Gerardo", "Leonardo Huerta"  ],
    fecha: "Diciembre 2026"
  },

  /* ---------- Bingo de palabras ---------- */
  bingo: {
    cantidad: 10,          // cuántas palabras escribe cada quien
    minutos: 3,            // tiempo para escribir la lista (timer del expositor)
    premios: 3,            // los primeros 3 en completar ganan
    // Palabras que NO se valen (demasiado obvias). También bloquea su plural.
    prohibidas: ["célula", "biología", "bioquímica", "ADN", "vida", "energía", "ciencia"],
    instrucciones: [
      "Tienes 3 minutos para escribir y sellar tu lista.",
      "Escribe 10 palabras que creas que mencionaremos durante la exposición.",
      "Las palabras marcadas en rojo no son válidas por ser demasiado obvias.",
      "Al sellar tu lista ya no podrás modificarla y se desbloqueará la exposición.",
      "Tacha cada palabra en el momento en que la escuches.",
      "Los primeros 3 en completar su lista ganan un premio, siempre que expliquen una de sus palabras."
    ]
  },

  /* ---------- Modelo 3D / realidad aumentada (opcional) ----------
     Cuando tengas el modelo de la célula exportado en .glb, ponlo en la
     carpeta "modelos" y escribe aquí su nombre, por ejemplo "modelos/celula.glb".
     Si lo dejas vacío "", la sección no aparece. */
  modelo3d: {
    archivo: "",
    texto: "Gira la célula con el dedo. En celulares compatibles toca el botón de AR para verla sobre tu mesa."
  },

  /* ---------- Estaciones ----------
     tipo de secciones disponibles:
       "texto"    → un párrafo       { tipo, titulo, texto }
       "lista"    → viñetas          { tipo, titulo, items: [{ t, d }] }
       "tarjetas" → se abren al tocar{ tipo, titulo, items: [{ t, d }] }
       "linea"    → línea del tiempo { tipo, titulo, items: [{ a, t, d, nota }] }
     "expone": nombre de quien presenta esa estación.
     "notas":  solo se ven en modo expositor (tecla N). Son tu acordeón.

     OPCIONES DE DISEÑO (en cualquier estación):
     fondo:     imagen de fondo para proyector/compu → "img/fondos/e02.jpg"
     fondoCel:  versión vertical para celular        → "img/fondos/e02-cel.jpg"
                (si la dejas vacía, el cel usa "fondo")
     elementos: tus PNG con fondo transparente. "clase" es el nombre con el que
                los acomodas en css/mi-diseno.css:
                [{ src: "img/elementos/mitocondria.png", clase: "mito-grande" }]
     En títulos e intros:
       \n          → salto de línea
       *palabra*   → la palabra recibe la clase "resaltado" (la estilizas tú) */
  estaciones: [

    /* ===== PORTADA ===== */
    {
      id: "portada",
      num: "",
      nav: "Inicio",                 // texto del botón en la barra de abajo
      titulo: "Biología\ncelular y\n*bioquímica*",
      intro: "Exposición final 3er parcial · Pensamiento social católico",
      interactivo: "portada",
      boton: "Comenzar",
      fondo: "img/fondos/textura-magenta.jpg", fondoCel: "", elementos: [{ src: "img/elementos/celula.webp", clase: "celula-portada" }],
      // true = solo se ve tu fondo y el botón (por si diseñas la portada
      // completa como imagen en Photoshop/Illustrator, con todo y texto)
      ocultarTexto: false,
      notas: "Proyectar mientras la gente llega. Al empezar, presiona → para ir al bingo."
    },

    /* ===== 00 · ENTRADA (bingo) ===== */
    {
      id: "entrada",
      num: "00",
      fondo: "img/fondos/textura-magenta.jpg", fondoCel: "", elementos: [],
      titulo: "Actividad de inicio:\n*BINGO*",
      intro: "Escribe las palabras que creas que mencionaremos durante la exposición. Si las escuchas todas, ganas.",
      interactivo: "entrada",
      notas: "Proyecta esta pantalla con el QR. Da 3 minutos con el timer. Cuando todos sellen, pasa a la estación 01."
    },

    /* ===== 01 ===== */
    {
      id: "e01",
      num: "01",
      fondo: "img/fondos/textura-ciruela.jpg", fondoCel: "", elementos: [],
      titulo: "¿Qué es la biología celular y la bioquímica?",
      expone: "Luis Reyes",
      intro: "",
      dato: { cifra: "2 ciencias", texto: "Que trabajan juntas para explicar cómo funciona la vida." },
      secciones: [
        { tipo: "lista", titulo: "Definición", items: [
          { t: "Biología celular", d: "Es la rama de la biología que estudia las células y se encarga de conocer su estructura, sus funciones, cómo se reproducen y cómo se relacionan entre sí." },
          { t: "Bioquímica", d: "Es la ciencia que estudia las sustancias químicas que forman parte de los seres vivos y las reacciones que ocurren dentro de ellos. Ayuda a comprender cómo el cuerpo obtiene energía de los alimentos, cómo produce proteínas y cómo funcionan diferentes procesos necesarios para mantener la vida." }
        ]},
        { tipo: "tarjetas", titulo: "Teoría celular", items: [
          { t: "Todo está hecho de células", d: "Todos los seres vivos están formados por células." },
          { t: "La unidad básica", d: "La célula es la unidad básica de estructura y función." },
          { t: "Toda célula viene de otra", d: "Toda célula proviene de otra célula." }
        ]}
      ],
      interactivo: "dividida",
      dividida: {
        titulo: "La misma célula, dos miradas",
        ayuda: "Arrastra la línea de lado a lado",
        // Tus ilustraciones (mismo tamaño y mismo encuadre). Vacías = dibujo temporal.
        izquierda: {
          etiqueta: "Biología celular",
          imagen: "img/dividida/celula-estructura.jpg",
          texto: "La estructura: qué partes tiene la célula y qué hace cada una."
        },
        derecha: {
          etiqueta: "Bioquímica",
          imagen: "img/dividida/celula-moleculas.jpg",
          texto: "La química: de qué moléculas está hecha y qué reacciones la mantienen viva."
        }
      },
      notas: "Arrastrar la línea despacio en el proyector: primero mostrar la estructura, luego revelar que por dentro todo son moléculas."
    },

    /* ===== 02 ===== */
    {
      id: "e02",
      num: "02",
      fondo: "img/fondos/textura-violeta.jpg", fondoCel: "", elementos: [],
      titulo: "La célula y sus partes",
      expone: "Carol Balderas",
      intro: "Todo lo que está vivo, desde una bacteria hasta tú mismo, empieza en un solo lugar: la célula.",
      dato: { cifra: "37 billones", texto: "Es la estimación de células en un cuerpo humano adulto.", fuente: "Bianconi et al., 2013" },
      secciones: [
        { tipo: "texto", titulo: "Definición", texto: "La célula es la unidad básica de la vida: la estructura más pequeña capaz de realizar por sí misma las funciones vitales, como nutrirse, crecer, relacionarse con su entorno y reproducirse. Está rodeada por una membrana que la separa del exterior, en su interior contiene el citoplasma y guarda su información genética en el ADN. Algunos seres vivos están formados por una sola célula, como las bacterias; otros, como las plantas y los animales, por millones o billones de ellas." },
        { tipo: "tarjetas", titulo: "Dos grandes tipos", items: [
          { t: "Procariota", d: "Célula sencilla y sin núcleo; su ADN está libre en el citoplasma. Fueron las primeras formas de vida en la Tierra. Ejemplo: las bacterias." },
          { t: "Eucariota", d: "Célula más compleja, con un núcleo que protege el ADN y organelos con funciones específicas. Ejemplo: animales, plantas y hongos." }
        ]},
        { tipo: "lista", titulo: "Cada parte tiene una tarea", items: [
          { t: "Protección", d: "La membrana, y en las plantas también la pared celular." },
          { t: "Control", d: "El núcleo, que guarda el ADN y dirige a la célula." },
          { t: "Producción", d: "Ribosomas, retículo endoplásmico y aparato de Golgi fabrican, transforman y envían sustancias." },
          { t: "Energía", d: "Las mitocondrias, y en las plantas también los cloroplastos." },
          { t: "Limpieza", d: "Los lisosomas digieren los desechos." }
        ]},
        { tipo: "texto", titulo: "Solo en la célula vegetal", texto: "Pared celular, que le da rigidez; cloroplastos, que hacen la fotosíntesis; y una vacuola grande, que almacena agua." }
      ],
      interactivo: "celula",
      celula: {
        tipos: {
          animal: {
            nombre: "Eucariota animal",
            texto: "Como las que forman tu cuerpo: tiene núcleo y organelos. Toca un punto para acercarte.",
            imagen: "img/elementos/celula-animal.webp",
            puntos: {
              membrana:    [85.4, 50.9],
              citoplasma:  [71.4, 20.9],
              nucleo:      [49.3, 55.5],
              nucleolo:    [56.4, 44.5],
              mitocondria: [73.2, 32.3],
              re:          [33.6, 51.8],
              ribosomas:   [32.5, 45.9],
              golgi:       [70.0, 75.5],
              lisosomas:   [21.8, 66.4]
            }
          },
          vegetal: {
            nombre: "Eucariota vegetal",
            texto: "Célula eucariota con pared celular, cloroplastos y una vacuola grande. Toca un punto para acercarte.",
            imagen: "img/elementos/celula-vegetal.webp",
            puntos: {
              pared:       [79.3, 47.3],
              membrana:    [42.9, 12.5],
              citoplasma:  [76.4, 36.4],
              nucleo:      [33.6, 25.5],
              nucleolo:    [42.9, 28.6],
              re:          [40.0, 49.1],
              ribosomas:   [56.4, 30.0],
              mitocondria: [68.6, 36.4],
              cloroplasto: [64.3, 21.8],
              vacuola:     [59.3, 54.5],
              golgi:       [36.4, 63.6]
            }
          },
          procariota: {
            nombre: "Procariota",
            texto: "Célula sin núcleo: su ADN está libre en el citoplasma. Ejemplo: las bacterias. Toca un punto para acercarte.",
            imagen: "img/elementos/celula-procariota.webp",
            puntos: {
              pared:      [54.3, 61.1],
              membrana:   [22.3, 29.1],
              citoplasma: [50.0, 49.1],
              nucleoide:  [46.4, 35.5],
              ribosomas:  [40.4, 42.0],
              pili:       [36.1, 7.3],
              flagelo:    [80.7, 69.1]
            }
          }
        },
        organelos: {
          membrana:    { nombre: "Membrana plasmática", texto: "Capa flexible que rodea a la célula y controla qué sustancias entran y salen." },
          citoplasma:  { nombre: "Citoplasma", texto: "Medio gelatinoso, formado principalmente por agua, donde se encuentran los organelos y ocurren muchas de las reacciones de la célula." },
          nucleo:      { nombre: "Núcleo", texto: "Guarda el ADN, es decir, las instrucciones de la célula, y dirige todas sus actividades." },
          nucleolo:    { nombre: "Nucléolo", texto: "Zona dentro del núcleo donde se forman los ribosomas." },
          mitocondria: { nombre: "Mitocondria", texto: "Produce la energía de la célula (ATP) a partir de glucosa y oxígeno, mediante la respiración celular." },
          ribosomas:   { nombre: "Ribosomas", texto: "Pequeñas estructuras que fabrican proteínas. Pueden estar libres en el citoplasma o unidos al retículo endoplásmico." },
          re:          { nombre: "Retículo endoplásmico", texto: "Red de membranas conectada al núcleo. El rugoso tiene ribosomas y participa en la fabricación de proteínas; el liso produce lípidos." },
          golgi:       { nombre: "Aparato de Golgi", texto: "Recibe sustancias del retículo, las modifica y las empaca en vesículas para enviarlas a donde se necesitan." },
          lisosomas:   { nombre: "Lisosomas", texto: "Contienen enzimas que digieren desechos y partes viejas de la célula." },
          pared:       { nombre: "Pared celular", texto: "Capa externa y rígida que protege a la célula y le da forma." },
          cloroplasto: { nombre: "Cloroplastos", texto: "Realizan la fotosíntesis: transforman la luz del sol en energía química (glucosa)." },
          vacuola:     { nombre: "Vacuola", texto: "En la célula vegetal es muy grande; almacena agua y ayuda a mantener la forma de la célula." },
          nucleoide:   { nombre: "ADN libre (nucleoide)", texto: "En las células procariotas no hay núcleo: el ADN se encuentra libre en una zona del citoplasma." },
          pili:        { nombre: "Pili", texto: "Filamentos cortos en la superficie que le ayudan a adherirse a otras células o superficies." },
          flagelo:     { nombre: "Flagelo", texto: "Estructura larga en forma de látigo que le permite moverse." }
        }
      },
      notas: "Pedir que toquen la mitocondria en su cel. Cambiar a vegetal y preguntar qué cambió."
    },

    /* ===== 03 ===== */
    {
      id: "e03",
      num: "03",
      fondo: "img/fondos/textura-teal.jpg", fondoCel: "", elementos: [],
      titulo: "¿De qué están hechos los seres vivos?",
      expone: "Nashla Pozos",
      intro: "Detrás de cada ser vivo hay moléculas invisibles que hacen posible todo lo que somos.",
      dato: { cifra: "≈ 60 %", texto: "del cuerpo de un adulto es agua; al nacer, es cerca del 70 %." },
      secciones: [
        { tipo: "texto", titulo: "Bioelementos", texto: "Casi toda la materia viva está formada por seis elementos químicos, conocidos como CHONPS. Al combinarse, forman todas las moléculas de los seres vivos." },
        { tipo: "tarjetas", titulo: "Los seis principales (CHONPS)", items: [
          { t: "C · Carbono", d: "Es la base de todas las moléculas orgánicas: forma sus cadenas y estructuras." },
          { t: "H · Hidrógeno", d: "Está presente en casi todas las moléculas de la vida, incluida el agua." },
          { t: "O · Oxígeno", d: "Forma parte del agua y de las biomoléculas, y es necesario para obtener energía." },
          { t: "N · Nitrógeno", d: "Forma parte de las proteínas y de los ácidos nucleicos." },
          { t: "P · Fósforo", d: "Forma parte del ADN, del ARN, del ATP y de los huesos." },
          { t: "S · Azufre", d: "Forma parte de algunas proteínas y ayuda a darles su forma." }
        ]},
        { tipo: "texto", titulo: "Biomoléculas inorgánicas", texto: "Son moléculas que no están formadas por cadenas de carbono y que también existen fuera de los seres vivos, por ejemplo en el agua de los ríos o en las rocas. Aun así, son indispensables para la vida. Las principales son el agua y las sales minerales." },
        { tipo: "tarjetas", titulo: "", items: [
          { t: "Agua", d: "Es el medio donde ocurren las reacciones de la célula; disuelve y transporta sustancias y ayuda a regular la temperatura." },
          { t: "Sales minerales", d: "Como el calcio, que forma huesos y dientes, o el sodio y el potasio, que permiten que funcionen los nervios y los músculos." }
        ]},
        { tipo: "texto", titulo: "Biomoléculas orgánicas", texto: "Son moléculas formadas principalmente por carbono, y solo los seres vivos las fabrican. Se dividen en cuatro grandes grupos: carbohidratos, lípidos, proteínas y ácidos nucleicos. Cada uno cumple una función distinta para mantener la vida." }
      ],
      interactivo: "biomoleculas",
      biomoleculas: {
        titulo: "Las 4 biomoléculas, de cerca",
        ayuda: "Toca una tarjeta para girarla",
        items: [
          { dibujo: "carbohidrato", imagen: "img/elementos/mol-carbohidrato.webp", nombre: "Carbohidratos",
            que: "Son la fuente principal de energía de la célula.",
            donde: "En la sangre como glucosa; guardados en el hígado y los músculos como glucógeno." },
          { dibujo: "lipido", imagen: "img/elementos/mol-lipido.webp", nombre: "Lípidos",
            que: "Guardan energía a largo plazo y forman la membrana de todas las células.",
            donde: "En la grasa corporal y en la membrana de cada célula." },
          { dibujo: "proteina", imagen: "img/elementos/mol-proteina.webp", nombre: "Proteínas",
            que: "Forman estructuras, transportan sustancias y funcionan como enzimas.",
            donde: "En los músculos (actina y miosina), en el cabello, la piel y las uñas (queratina) y en los huesos (colágeno)." },
          { dibujo: "nucleico", imagen: "img/elementos/mol-nucleico.webp", nombre: "Ácidos nucleicos",
            que: "Guardan y transmiten la información genética: las instrucciones de cómo eres.",
            donde: "El ADN está en el núcleo de casi todas tus células." }
        ]
      },
      notas: "Revelar las barras una por una. Preguntar antes: ¿qué porcentaje creen que es agua?"
    },

    /* ===== 04 ===== */
    {
      id: "e04",
      num: "04",
      fondo: "img/fondos/textura-lima.jpg", fondoCel: "", elementos: [],
      titulo: "¿Cómo funcionan las células?",
      expone: "Juan Pablo",
      intro: "Las células intercambian materia y energía con su entorno para mantenerse vivas.",
      dato: { cifra: "ATP", texto: "La principal molécula que transfiere energía para realizar el trabajo celular." },
      secciones: [
        { tipo: "lista", titulo: "Para mantenerse vivas, las células…", items: [
          { t: "Se alimentan", d: "Incorporan nutrientes y eliminan desechos." },
          { t: "Construyen", d: "Fabrican sustancias y reparan estructuras." },
          { t: "Reaccionan", d: "Responden a estímulos del entorno." },
          { t: "Se equilibran", d: "Mantienen su equilibrio interno (homeostasis)." }
        ]},
        { tipo: "texto", titulo: "Metabolismo celular", texto: "Todas estas funciones dependen del metabolismo: el conjunto de reacciones químicas de la célula. Tiene dos caminos, y las enzimas aceleran ambos." },
        { tipo: "tarjetas", titulo: "", items: [
          { t: "Anabolismo", d: "Construye moléculas complejas a partir de moléculas simples. Requiere energía. Ejemplo: formación de proteínas." },
          { t: "Catabolismo", d: "Descompone moléculas complejas en otras más simples y libera energía. Ejemplo: degradación de glucosa." }
        ]},
        { tipo: "texto", titulo: "ATP: energía celular", texto: "El trifosfato de adenosina (ATP) es la principal molécula que transfiere energía para realizar el trabajo celular. Permite la contracción muscular, el transporte de sustancias, la síntesis de moléculas y la reparación de tejidos." }
      ],
      interactivo: "funcionamiento",
      funcionamiento: {
        titulo: "La energía en acción",
        imagenes: {
          glucosa: "img/elementos/glucosa.webp",
          mitad: "img/elementos/glucosa-mitad.webp",
          mitocondria: "img/elementos/mitocondria.webp",
          atp: "img/elementos/atp.webp",
          co2: "img/elementos/co2.webp",
          o2: "img/elementos/o2.webp",
          h2o: "img/elementos/h2o.webp",
          proteina: "img/elementos/mol-proteina.webp"
        },
        metabolismo: {
          pie: "Las enzimas aceleran las reacciones del metabolismo.",
          anabolismo: {
            nombre: "Anabolismo", nota: "Moléculas simples → molécula compleja",
            instruccion: "Arrastra las tres moléculas al círculo para construir una proteína",
            listo: "¡Listo! Se formó una proteína y se gastó ATP",
            texto: "Construye moléculas complejas a partir de moléculas simples. Requiere energía: por eso el ATP se gasta.",
            ejemplo: "formación de proteínas."
          },
          catabolismo: {
            nombre: "Catabolismo", nota: "Molécula compleja → moléculas simples",
            instruccion: "Jala la glucosa hacia cualquier lado para romperla",
            listo: "¡Listo! La glucosa se rompió y liberó ATP",
            texto: "Descompone moléculas complejas en otras más simples y libera energía: por eso aparece ATP.",
            ejemplo: "degradación de glucosa."
          }
        },
        respiracion: {
          instrucciones: [
            "Arrastra la glucosa al círculo del citoplasma",
            "Arrastra las dos mitades adentro de la mitocondria",
            "Arrastra el oxígeno a la membrana interna de la mitocondria",
            "Mira cómo se produce la mayor parte del ATP",
            "Así termina el viaje de la glucosa"
          ],
          inicio: { titulo: "Respiración celular", lugar: "Empieza con una molécula de glucosa", texto: "Es el proceso que aprovecha la energía de los nutrientes para producir ATP. Arrastra cada molécula a su lugar para armar el proceso." },
          pasos: [
            { titulo: "1. Glucólisis", lugar: "En el citoplasma", texto: "La glucosa se divide y se obtiene una pequeña cantidad de ATP." },
            { titulo: "2. Ciclo de Krebs", lugar: "Dentro de la mitocondria", texto: "Se procesan los derivados de la glucosa, se libera CO₂ y se transfieren electrones." },
            { titulo: "3. Cadena de transporte de electrones", lugar: "En la membrana interna de la mitocondria", texto: "Se usa oxígeno y se genera la mayor parte del ATP." }
          ],
          final: { titulo: "Resultado", ecuacion: "Glucosa + oxígeno → ATP + agua + dióxido de carbono", texto: "Así la célula transforma los nutrientes en la energía que necesita para vivir." }
        }
      },
      notas: "Momento wow: voltear la ecuación en el proyector y dejar que noten que es el espejo de la otra."
    },

    /* ===== 05 ===== */
    {
      id: "e05",
      num: "05",
      fondo: "img/fondos/textura-magenta.jpg", fondoCel: "", elementos: [],
      titulo: "El ADN y el origen de la vida",
      expone: "Gerardo",
      intro: "El ADN guarda la información genética de los seres vivos y la pasa de una generación a otra.",
      dato: { cifra: "4 bases", texto: "Adenina (A), citosina (C), guanina (G) y timina (T): con ellas el ADN guarda toda su información." },
      secciones: [
        { tipo: "texto", titulo: "¿Qué es el ADN?", texto: "El ADN (ácido desoxirribonucleico) está formado por nucleótidos, y cada uno tiene tres partes: un grupo fosfato, un azúcar llamado desoxirribosa y una de cuatro bases nitrogenadas: adenina (A), citosina (C), guanina (G) y timina (T)." },
        { tipo: "tarjetas", titulo: "", items: [
          { t: "Doble hélice", d: "Su forma es una doble hélice: dos cadenas que se enrollan una alrededor de la otra." },
          { t: "A con T · C con G", d: "Las bases se emparejan siempre igual: A con T y C con G." },
          { t: "Herencia", d: "Gracias a esta estructura, el ADN puede guardar la información genética y pasarla de una generación a otra." }
        ]},
        { tipo: "linea", titulo: "El experimento de Miller-Urey (1953)", items: [
          { a: "Paso 1", t: "Simular la Tierra primitiva", d: "Stanley Miller simuló en el laboratorio la atmósfera de la Tierra primitiva (metano, amoníaco, hidrógeno y agua) y le aplicó descargas eléctricas, como si fueran rayos." },
          { a: "Paso 2", t: "Aparecen aminoácidos", d: "Así obtuvo aminoácidos, que son las piezas con las que se forman las proteínas." },
          { a: "Resultado", t: "Lo que demostró", d: "Que las moléculas de la vida pueden formarse a partir de sustancias químicas simples." }
        ]},
        { tipo: "linea", titulo: "La hipótesis del «Mundo de ARN»", items: [
          { a: "Antes", t: "Un ARN que se copiaba", nota: "Hipótesis", d: "Antes de que existieran el ADN y las proteínas, pudo haber un ARN capaz de copiarse a sí mismo." },
          { a: "¿Por qué?", t: "Hacía dos trabajos", d: "El ARN puede guardar información (como el ADN) y también acelerar reacciones químicas (como las enzimas)." },
          { a: "Hoy", t: "Una pregunta abierta", d: "Es una de las hipótesis con más apoyo, pero todavía no está comprobada. El origen de la vida sigue siendo una pregunta abierta para la ciencia." }
        ]}
      ],
      interactivo: "vida",
      vida: {
        titulo: "Así empieza todo",
        imagenes: {
          baseA: "img/elementos/base-a.webp", baseT: "img/elementos/base-t.webp",
          baseC: "img/elementos/base-c.webp", baseG: "img/elementos/base-g.webp",
          helice: "img/elementos/adn-helice.webp", matraz: "img/elementos/matraz.webp",
          metano: "img/elementos/metano.webp", amoniaco: "img/elementos/amoniaco.webp",
          hidrogeno: "img/elementos/hidrogeno.webp", agua: "img/elementos/h2o.webp",
          aminoacido: "img/elementos/aminoacido.webp"
        },
        adn: {
          cadena: "ACTG",
          bandeja: "CATG",
          ayuda: "Arrastra cada pieza al hueco de su pareja",
          ayudaListo: "¡Lista! Así se forma la doble hélice",
          pie: "Las bases se emparejan siempre igual.",
          inicio: { titulo: "Arma la escalera del ADN", texto: "Las bases se emparejan siempre igual: A con T y C con G. Arrastra cada pieza a su pareja; el hueco correcto se ilumina." },
          listo: { titulo: "Doble hélice", texto: "Su forma es una doble hélice: dos cadenas que se enrollan una alrededor de la otra. Gracias a esta estructura, el ADN puede guardar la información genética y pasarla de una generación a otra." }
        },
        origen: {
          pie: "Experimento de Miller-Urey (1953)",
          gases: [
            { nombre: "Metano", img: "metano" },
            { nombre: "Amoníaco", img: "amoniaco" },
            { nombre: "Hidrógeno", img: "hidrogeno" },
            { nombre: "Agua", img: "agua" }
          ],
          ayuda: "Arrastra los 4 gases al matraz",
          ayudas: ["Arrastra los 4 gases al matraz", "Toca el matraz para lanzar los rayos", "¡Aparecieron aminoácidos!"],
          etapas: [
            { titulo: "Arma la Tierra primitiva", texto: "Stanley Miller simuló en el laboratorio la atmósfera de la Tierra primitiva. Mete al matraz lo que usó: metano, amoníaco, hidrógeno y agua." },
            { titulo: "Ahora, los rayos", texto: "A esa atmósfera le aplicó descargas eléctricas, como si fueran rayos. Toca el matraz para hacerlo tú." },
            { titulo: "Aparecen aminoácidos", texto: "Así obtuvo aminoácidos, que son las piezas con las que se forman las proteínas. Con esto demostró que las moléculas de la vida pueden formarse a partir de sustancias químicas simples." }
          ]
        }
      },
      notas: "Retar al salón: ¿quién completa la cadena primero? En el proyector la completo yo en vivo."
    },

    /* ===== 06 ===== */
    {
      id: "e06",
      num: "06",
      fondo: "img/fondos/textura-ciruela.jpg", fondoCel: "", elementos: [],
      titulo: "La relación entre la ciencia y la religión",
      expone: "Leonardo Huerta",
      intro: "Dos formas de buscar respuestas sobre el mundo y la vida.",
      dato: { cifra: "¿Cómo? · ¿Para qué?", texto: "La ciencia busca cómo funciona el mundo; la religión, para qué existe y qué sentido tiene la vida." },
      secciones: [
        { tipo: "tarjetas", titulo: "Dos formas de buscar respuestas", items: [
          { t: "Ciencia", d: "Explica cómo funciona el mundo natural con experimentos y evidencia. Observa, propone hipótesis y las pone a prueba; por eso sus respuestas pueden cambiar cuando aparecen nuevos datos." },
          { t: "Religión", d: "Busca el sentido de la vida, los valores y la relación con lo divino a través de la fe. Responde preguntas como ¿para qué existimos? o ¿cómo debemos vivir?, que no se pueden medir en un laboratorio." }
        ]},
        { tipo: "lista", titulo: "¿Cómo se relacionan? Los 4 modelos de Ian Barbour", items: [
          { t: "Conflicto", d: "Compiten por explicar lo mismo." },
          { t: "Independencia", d: "Cada una tiene su propio campo. Stephen J. Gould lo llamó «magisterios que no se superponen»." },
          { t: "Diálogo", d: "Conversan sobre las grandes preguntas." },
          { t: "Integración", d: "Se complementan en una sola visión." }
        ]},
        { tipo: "linea", titulo: "Científicos entre la fe y la ciencia", items: [
          { a: "Astronomía", t: "Galileo Galilei", d: "En 1633 fue condenado por decir que la Tierra gira alrededor del Sol. En 1992, la Iglesia reconoció el error." },
          { a: "Genética", t: "Gregor Mendel", d: "Monje agustino que, cruzando plantas de chícharo, descubrió las leyes de la herencia: es el padre de la genética." },
          { a: "Cosmología", t: "Georges Lemaître", d: "Sacerdote y físico. Propuso que el universo se expande: la idea que dio origen a la teoría del Big Bang." }
        ]},
        { tipo: "texto", titulo: "Hoy", texto: "La bioética une a ambas en temas como las células madre, la clonación y la edición genética (CRISPR). No siempre han estado en guerra: hoy se busca el respeto y el diálogo entre ambas." }
      ],
      interactivo: "fe",
      fe: {
        titulo: "Ciencia y fe",
        imagenes: {
          ciencia: "img/elementos/esfera-ciencia.webp", religion: "img/elementos/esfera-religion.webp",
          telescopio: "img/elementos/telescopio.webp", chicharos: "img/elementos/chicharos.webp", universo: "img/elementos/universo.webp"
        },
        modelos: {
          ayuda: "Acerca o aleja las esferas, o toca un modelo",
          pie: "Los 4 modelos de Ian Barbour",
          preguntas: ["¿Cómo funciona?", "¿Para qué existe?"],
          union: "Una sola visión",
          inicio: { titulo: "¿Cómo se relacionan?", texto: "El filósofo Ian Barbour propuso cuatro formas de entender la relación entre la ciencia y la religión. Arrastra las esferas: según qué tan cerca estén, verás cada modelo." },
          lista: [
            { id: "conflicto", nombre: "Conflicto", frase: "Compiten por explicar lo mismo.", texto: "Ciencia y religión chocan porque dan respuestas distintas a la misma pregunta, y solo una puede tener la razón." },
            { id: "independencia", nombre: "Independencia", frase: "Cada una tiene su propio campo.", texto: "No chocan porque responden preguntas distintas. Stephen J. Gould lo llamó «magisterios que no se superponen»." },
            { id: "dialogo", nombre: "Diálogo", frase: "Conversan sobre las grandes preguntas.", texto: "Se escuchan y se hacen preguntas: la ciencia sobre cómo funciona el mundo y la religión sobre para qué existe." },
            { id: "integracion", nombre: "Integración", frase: "Se complementan en una sola visión.", texto: "Buscan unir lo que dice la ciencia y lo que dice la fe para entender el mundo de forma completa." }
          ]
        },
        cientificos: {
          ayuda: "Toca cada tarjeta para conocer su historia",
          pie: "No siempre han estado en guerra.",
          lista: [
            { img: "telescopio", area: "Astronomía", nombre: "Galileo Galilei", texto: "En 1633 fue condenado por decir que la Tierra gira alrededor del Sol. En 1992, la Iglesia reconoció el error." },
            { img: "chicharos", area: "Genética", nombre: "Gregor Mendel", texto: "Monje agustino que, cruzando plantas de chícharo, descubrió las leyes de la herencia: es el padre de la genética." },
            { img: "universo", area: "Cosmología", nombre: "Georges Lemaître", texto: "Sacerdote y físico. Propuso que el universo se expande: la idea que dio origen a la teoría del Big Bang." }
          ]
        }
      },
      notas: "Mantenerlo neutral: presentamos los modelos, no decimos cuál es el correcto."
    },

    /* ===== 07 · CIERRE ===== */
    {
      id: "cierre",
      num: "07",
      fondo: "img/fondos/textura-violeta.jpg", fondoCel: "", elementos: [],
      titulo: "Para cerrar",
      intro: "",
      secciones: [
        { tipo: "texto", titulo: "Conclusión", texto: "Toda la vida, desde una bacteria hasta nosotros, comparte la misma base: células hechas de moléculas que obtienen energía, guardan su información en el ADN y la pasan a la siguiente generación. La ciencia nos ayuda a entender cómo funciona todo esto, y la fe nos invita a preguntarnos para qué. Entender cómo funciona la vida no está peleado con preguntarse por su sentido." }
      ],
      interactivo: "cierre",
      reto: {
        titulo: "Reto final",
        tituloPodio: "Podio en vivo",
        premios: 3,
        // Canal privado para recibir resultados (no lo compartas). Si quieres empezar de cero, cambia el final.
        canal: "expo-equipo5-bioquimica-r7k2q9",
        pideNombre: "Una pregunta por estación. Los primeros 3 en sacar 5 de 5 ganan premio.",
        textoPerfecto: "Si quedaste entre los primeros 3, el equipo te va a llamar. Si no hay internet, enséñales esta pantalla.",
        textoNoPerfecto: "¡Bien jugado! Gracias por participar.",
        preguntas: [
          { est: "02", p: "¿Cuál es la unidad básica de todos los seres vivos?", o: ["Átomo", "Célula", "Órgano", "Tejido"], r: 1 },
          { est: "03", p: "¿Qué compuesto forma más de la mitad de tu cuerpo?", o: ["Grasa", "Azúcar", "Agua", "Proteína"], r: 2 },
          { est: "04", p: "¿Dónde se produce la mayor parte del ATP?", o: ["Mitocondria", "Núcleo", "Vacuola", "Pared celular"], r: 0 },
          { est: "05", p: "En el ADN, ¿con qué base se empareja la A?", o: ["C", "G", "A", "T"], r: 3 },
          { est: "06", p: "¿Qué modelo de Barbour dice que ciencia y religión «conversan sobre las grandes preguntas»?", o: ["Conflicto", "Independencia", "Diálogo", "Integración"], r: 2 }
        ]
      },
      notas: "Leer la conclusión. Luego: que contesten el reto en su cel mientras el podio se llena solo. Al final, llamar a los 3 del podio y revisar a los ganadores del bingo."
    }
  ],

  /* ---------- Fuentes (formato APA) ---------- */
  fuentes: [
    "Alberts, B., et al. (2022). Molecular biology of the cell (7.ª ed.). W. W. Norton.",
    "Barbour, I. G. (1997). Religion and science. HarperSanFrancisco.",
    "Bianconi, E., et al. (2013). An estimation of the number of cells in the human body. Annals of Human Biology, 40(6), 463–471.",
    "Miller, S. L. (1953). A production of amino acids under possible primitive earth conditions. Science, 117, 528–529.",
    "Nelson, D. L., Cox, M. M., & Hoskins, A. A. (2021). Lehninger principles of biochemistry (8.ª ed.). Macmillan.",
    "Watson, J. D., & Crick, F. H. C. (1953). Molecular structure of nucleic acids. Nature, 171, 737–738."
  ],
};
