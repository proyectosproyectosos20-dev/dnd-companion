// Reglas de D&D 5e para Dicehall.
// Todo el contenido viene del SRD 5.1 (Creative Commons BY 4.0, Wizards of the Coast).
// Nombres en español; las claves internas (str, dex…) coinciden con la base de datos.

// ===================================================================
// Atributos y habilidades
// ===================================================================

export type ClaveAtributo = "str" | "dex" | "con" | "int" | "wis" | "cha";

export const ATRIBUTOS: { clave: ClaveAtributo; nombre: string; corto: string; runa: string; descripcion: string }[] = [
  { clave: "str", nombre: "Fuerza", corto: "FUE", runa: "ᚢ", descripcion: "Golpear fuerte, cargar peso, trepar y empujar." },
  { clave: "dex", nombre: "Destreza", corto: "DES", runa: "ᚱ", descripcion: "Agilidad, puntería, reflejos y moverse en silencio." },
  { clave: "con", nombre: "Constitución", corto: "CON", runa: "ᛁ", descripcion: "Aguante y salud: da más puntos de golpe." },
  { clave: "int", nombre: "Inteligencia", corto: "INT", runa: "ᚨ", descripcion: "Memoria, estudio y razonamiento." },
  { clave: "wis", nombre: "Sabiduría", corto: "SAB", runa: "ᛞ", descripcion: "Intuición, percepción y fuerza de voluntad." },
  { clave: "cha", nombre: "Carisma", corto: "CAR", runa: "ᚠ", descripcion: "Personalidad, convencer, engañar e inspirar." },
];

export type ClaveHabilidad =
  | "acrobacias" | "atletismo" | "arcano" | "engano" | "historia" | "interpretacion"
  | "intimidacion" | "investigacion" | "juego_manos" | "medicina" | "naturaleza" | "percepcion"
  | "perspicacia" | "persuasion" | "religion" | "sigilo" | "supervivencia" | "trato_animales";

export const HABILIDADES: { clave: ClaveHabilidad; nombre: string; attr: ClaveAtributo; descripcion: string }[] = [
  { clave: "acrobacias", nombre: "Acrobacias", attr: "dex", descripcion: "Mantener el equilibrio, dar volteretas y caer bien." },
  { clave: "atletismo", nombre: "Atletismo", attr: "str", descripcion: "Trepar, saltar, nadar y forcejear." },
  { clave: "arcano", nombre: "C. Arcano", attr: "int", descripcion: "Saber sobre magia, conjuros y objetos mágicos." },
  { clave: "engano", nombre: "Engaño", attr: "cha", descripcion: "Mentir de forma convincente y disfrazar intenciones." },
  { clave: "historia", nombre: "Historia", attr: "int", descripcion: "Recordar hechos del pasado, reinos y leyendas." },
  { clave: "interpretacion", nombre: "Interpretación", attr: "cha", descripcion: "Actuar, cantar, tocar música o contar historias." },
  { clave: "intimidacion", nombre: "Intimidación", attr: "cha", descripcion: "Asustar o presionar a otros para que obedezcan." },
  { clave: "investigacion", nombre: "Investigación", attr: "int", descripcion: "Buscar pistas y deducir a partir de ellas." },
  { clave: "juego_manos", nombre: "Juego de Manos", attr: "dex", descripcion: "Robar bolsillos, hacer trucos de manos y esconder objetos." },
  { clave: "medicina", nombre: "Medicina", attr: "wis", descripcion: "Estabilizar heridos y reconocer enfermedades." },
  { clave: "naturaleza", nombre: "Naturaleza", attr: "int", descripcion: "Saber sobre plantas, animales, clima y terreno." },
  { clave: "percepcion", nombre: "Percepción", attr: "wis", descripcion: "Notar cosas: oír, ver u oler lo que pasa alrededor." },
  { clave: "perspicacia", nombre: "Perspicacia", attr: "wis", descripcion: "Darte cuenta de si alguien miente o qué siente." },
  { clave: "persuasion", nombre: "Persuasión", attr: "cha", descripcion: "Convencer con amabilidad y buenos argumentos." },
  { clave: "religion", nombre: "Religión", attr: "int", descripcion: "Saber sobre dioses, ritos y criaturas sagradas." },
  { clave: "sigilo", nombre: "Sigilo", attr: "dex", descripcion: "Esconderte y moverte sin que te vean ni oigan." },
  { clave: "supervivencia", nombre: "Supervivencia", attr: "wis", descripcion: "Rastrear, orientarte, cazar y evitar peligros naturales." },
  { clave: "trato_animales", nombre: "T. con Animales", attr: "wis", descripcion: "Calmar, entrenar y montar animales." },
];

const TODAS_LAS_HABILIDADES = HABILIDADES.map((h) => h.clave);

export type Atributos = Record<ClaveAtributo, number>;

export const modificador = (puntos: number) => Math.floor((puntos - 10) / 2);
export const bonoCompetencia = (nivel: number) => 2 + Math.floor((nivel - 1) / 4);
export const texto = (n: number) => (n >= 0 ? `+${n}` : `${n}`);

// ===================================================================
// Razas y subrazas
// ===================================================================

export type Rasgo = { nombre: string; descripcion: string };

export type Subraza = {
  clave: string;
  nombre: string;
  bonos: Partial<Atributos>;
  rasgos: Rasgo[];
  /** Puntos de golpe extra por nivel (Dureza enana). */
  vidaPorNivel?: number;
};

export type Raza = {
  clave: string;
  nombre: string;
  /** Otros nombres con los que puede estar guardada (versiones anteriores de la app). */
  alias?: string[];
  /** Frase corta para principiantes. */
  resumen: string;
  bonos: Partial<Atributos>;
  /** Puntos +1 que el jugador reparte a su elección (Semielfo: 2, no en Carisma). */
  bonosElegibles?: { cantidad: number; excepto: ClaveAtributo[] };
  velocidadM: number;
  tamano: "Mediano" | "Pequeño";
  idiomas: string;
  /** Competencias en habilidades que da la raza. */
  habilidades?: ClaveHabilidad[];
  /** Habilidades extra que el jugador elige (Semielfo: 2 cualesquiera). */
  habilidadesElegibles?: number;
  rasgos: Rasgo[];
  subrazas: Subraza[];
};

const VISION_OSCURIDAD: Rasgo = { nombre: "Visión en la oscuridad", descripcion: "Ves en penumbra hasta 18 m como si hubiera luz, y en la oscuridad como en penumbra (sin colores)." };

export const RAZAS: Raza[] = [
  {
    clave: "enano", nombre: "Enano",
    resumen: "Resistente y tenaz, nacido entre la piedra y las forjas.",
    bonos: { con: 2 }, velocidadM: 7.5, tamano: "Mediano", idiomas: "Común y enano",
    rasgos: [
      { nombre: "Velocidad constante", descripcion: "Tu velocidad no baja por llevar armadura pesada." },
      VISION_OSCURIDAD,
      { nombre: "Resistencia enana", descripcion: "Ventaja en salvaciones contra veneno y resistencia al daño de veneno." },
      { nombre: "Entrenamiento de combate enano", descripcion: "Competencia con hacha de batalla, hacha de mano, martillo ligero y martillo de guerra." },
      { nombre: "Competencia con herramientas", descripcion: "Eliges herramientas de herrero, de cervecero o de albañil." },
      { nombre: "Afinidad con la piedra", descripcion: "En pruebas de Historia sobre trabajos en piedra sumas el doble de tu competencia." },
    ],
    subrazas: [{
      clave: "enano_colinas", nombre: "Enano de las colinas", bonos: { wis: 1 }, vidaPorNivel: 1,
      rasgos: [{ nombre: "Dureza enana", descripcion: "+1 punto de golpe máximo, y otro más cada vez que subes de nivel." }],
    }],
  },
  {
    clave: "elfo", nombre: "Elfo",
    resumen: "Ágil y de sentidos finos, ligado a la magia antigua.",
    bonos: { dex: 2 }, velocidadM: 9, tamano: "Mediano", idiomas: "Común y élfico",
    habilidades: ["percepcion"],
    rasgos: [
      VISION_OSCURIDAD,
      { nombre: "Sentidos agudos", descripcion: "Competencia en Percepción." },
      { nombre: "Linaje feérico", descripcion: "Ventaja contra ser hechizado y la magia no puede dormirte." },
      { nombre: "Trance", descripcion: "En vez de dormir, meditas 4 horas y obtienes el mismo descanso que con 8 de sueño." },
    ],
    subrazas: [{
      clave: "alto_elfo", nombre: "Alto elfo", bonos: { int: 1 },
      rasgos: [
        { nombre: "Entrenamiento élfico con armas", descripcion: "Competencia con espada larga, espada corta, arco corto y arco largo." },
        { nombre: "Truco", descripcion: "Conoces un truco de la lista de mago; lo lanzas con Inteligencia." },
        { nombre: "Idioma adicional", descripcion: "Hablas, lees y escribes un idioma más a tu elección." },
      ],
    }],
  },
  {
    clave: "mediano", nombre: "Mediano",
    resumen: "Pequeño, valiente y con una suerte asombrosa.",
    bonos: { dex: 2 }, velocidadM: 7.5, tamano: "Pequeño", idiomas: "Común y mediano",
    rasgos: [
      { nombre: "Afortunado", descripcion: "Si sacas 1 en un d20 de ataque, prueba o salvación, vuelves a tirar y usas el nuevo resultado." },
      { nombre: "Valiente", descripcion: "Ventaja en salvaciones contra estar asustado." },
      { nombre: "Agilidad de mediano", descripcion: "Puedes moverte a través del espacio de criaturas más grandes que tú." },
    ],
    subrazas: [{
      clave: "piesligeros", nombre: "Piesligeros", bonos: { cha: 1 },
      rasgos: [{ nombre: "Sigiloso por naturaleza", descripcion: "Puedes intentar esconderte detrás de una criatura al menos un tamaño más grande que tú." }],
    }],
  },
  {
    clave: "humano", nombre: "Humano",
    resumen: "Versátil y ambicioso: un poco mejor en todo.",
    bonos: { str: 1, dex: 1, con: 1, int: 1, wis: 1, cha: 1 }, velocidadM: 9, tamano: "Mediano",
    idiomas: "Común y uno más a tu elección",
    rasgos: [{ nombre: "Versátil", descripcion: "+1 a todos tus atributos." }],
    subrazas: [],
  },
  {
    clave: "draconido", nombre: "Dracónido", alias: ["Draconato"],
    resumen: "Orgulloso descendiente de dragones, con aliento elemental.",
    bonos: { str: 2, cha: 1 }, velocidadM: 9, tamano: "Mediano", idiomas: "Común y dracónico",
    rasgos: [
      { nombre: "Ascendencia dracónica", descripcion: "Eliges un tipo de dragón; define el daño de tu aliento y tu resistencia." },
      { nombre: "Arma de aliento", descripcion: "Con una acción exhalas energía (2d6 de daño, sube con el nivel). Se recupera con un descanso." },
      { nombre: "Resistencia al daño", descripcion: "Resistencia al tipo de daño de tu ascendencia." },
    ],
    subrazas: [],
  },
  {
    clave: "gnomo", nombre: "Gnomo",
    resumen: "Curioso e ingenioso, con una mente difícil de engañar.",
    bonos: { int: 2 }, velocidadM: 7.5, tamano: "Pequeño", idiomas: "Común y gnomo",
    rasgos: [
      VISION_OSCURIDAD,
      { nombre: "Astucia gnoma", descripcion: "Ventaja en salvaciones de Inteligencia, Sabiduría y Carisma contra la magia." },
    ],
    subrazas: [{
      clave: "gnomo_rocas", nombre: "Gnomo de las rocas", bonos: { con: 1 },
      rasgos: [
        { nombre: "Saber del artífice", descripcion: "En pruebas de Historia sobre objetos mágicos, alquímicos o tecnológicos sumas el doble de tu competencia." },
        { nombre: "Manitas", descripcion: "Competencia con herramientas de artesano (manitas); puedes construir pequeños aparatos mecánicos." },
      ],
    }],
  },
  {
    clave: "semielfo", nombre: "Semielfo",
    resumen: "Entre dos mundos: carismático y adaptable.",
    bonos: { cha: 2 }, bonosElegibles: { cantidad: 2, excepto: ["cha"] },
    velocidadM: 9, tamano: "Mediano", idiomas: "Común, élfico y uno más a tu elección",
    habilidadesElegibles: 2,
    rasgos: [
      VISION_OSCURIDAD,
      { nombre: "Linaje feérico", descripcion: "Ventaja contra ser hechizado y la magia no puede dormirte." },
      { nombre: "Versatilidad con habilidades", descripcion: "Competencia en dos habilidades a tu elección." },
    ],
    subrazas: [],
  },
  {
    clave: "semiorco", nombre: "Semiorco",
    resumen: "Fuerte e intimidante, difícil de derribar.",
    bonos: { str: 2, con: 1 }, velocidadM: 9, tamano: "Mediano", idiomas: "Común y orco",
    habilidades: ["intimidacion"],
    rasgos: [
      VISION_OSCURIDAD,
      { nombre: "Amenazador", descripcion: "Competencia en Intimidación." },
      { nombre: "Aguante incansable", descripcion: "Una vez por descanso largo, si llegas a 0 puntos de golpe sin morir, te quedas en 1." },
      { nombre: "Ataques salvajes", descripcion: "En un crítico cuerpo a cuerpo, tiras un dado de daño del arma más." },
    ],
    subrazas: [],
  },
  {
    clave: "tiflin", nombre: "Tiflin", alias: ["Tiefling"],
    resumen: "Marcado por un linaje infernal, astuto y carismático.",
    bonos: { int: 1, cha: 2 }, velocidadM: 9, tamano: "Mediano", idiomas: "Común e infernal",
    rasgos: [
      VISION_OSCURIDAD,
      { nombre: "Resistencia infernal", descripcion: "Resistencia al daño de fuego." },
      { nombre: "Legado infernal", descripcion: "Conoces el truco taumaturgia; con más nivel ganas reprensión infernal y oscuridad. Usas Carisma." },
    ],
    subrazas: [],
  },
];

export const raza = (clave: string) =>
  RAZAS.find((r) => r.clave === clave || r.nombre === clave || r.alias?.includes(clave));

// ===================================================================
// Clases
// ===================================================================

export type Lanzamiento = {
  atributo: ClaveAtributo;
  /** completo: bardo, clérigo…; medio: paladín y explorador; pacto: brujo. */
  tipo: "completo" | "medio" | "pacto";
  desdeNivel: number;
};

export type Clase = {
  clave: string;
  nombre: string;
  resumen: string;
  dadoGolpe: number;
  salvaciones: [ClaveAtributo, ClaveAtributo];
  /** Cuántas habilidades elige y de qué lista. */
  habilidades: { cantidad: number; opciones: ClaveHabilidad[] };
  armaduras: string;
  armas: string;
  conjuros: Lanzamiento | null;
  /** Atributos más importantes, para recomendar al repartir puntos. */
  principales: ClaveAtributo[];
};

export const CLASES: Clase[] = [
  {
    clave: "barbaro", nombre: "Bárbaro", resumen: "Guerrero salvaje que entra en furia y aguanta muchísimo daño.",
    dadoGolpe: 12, salvaciones: ["str", "con"],
    habilidades: { cantidad: 2, opciones: ["trato_animales", "atletismo", "intimidacion", "naturaleza", "percepcion", "supervivencia"] },
    armaduras: "Ligeras, intermedias y escudos", armas: "Sencillas y marciales",
    conjuros: null, principales: ["str", "con"],
  },
  {
    clave: "bardo", nombre: "Bardo", resumen: "Artista mágico que inspira a sus aliados y sabe un poco de todo.",
    dadoGolpe: 8, salvaciones: ["dex", "cha"],
    habilidades: { cantidad: 3, opciones: TODAS_LAS_HABILIDADES },
    armaduras: "Ligeras", armas: "Sencillas, ballesta de mano, espada larga, estoque y espada corta",
    conjuros: { atributo: "cha", tipo: "completo", desdeNivel: 1 }, principales: ["cha", "dex"],
  },
  {
    clave: "clerigo", nombre: "Clérigo", resumen: "Sacerdote con poder divino para curar, proteger y castigar.",
    dadoGolpe: 8, salvaciones: ["wis", "cha"],
    habilidades: { cantidad: 2, opciones: ["historia", "perspicacia", "medicina", "persuasion", "religion"] },
    armaduras: "Ligeras, intermedias y escudos", armas: "Sencillas",
    conjuros: { atributo: "wis", tipo: "completo", desdeNivel: 1 }, principales: ["wis", "con"],
  },
  {
    clave: "druida", nombre: "Druida", resumen: "Guardián de la naturaleza que lanza conjuros y se transforma en animales.",
    dadoGolpe: 8, salvaciones: ["int", "wis"],
    habilidades: { cantidad: 2, opciones: ["arcano", "trato_animales", "perspicacia", "medicina", "naturaleza", "percepcion", "religion", "supervivencia"] },
    armaduras: "Ligeras, intermedias y escudos (no de metal)",
    armas: "Bastón, cimitarra, clava, daga, dardo, hoz, honda, jabalina, lanza y maza",
    conjuros: { atributo: "wis", tipo: "completo", desdeNivel: 1 }, principales: ["wis", "con"],
  },
  {
    clave: "guerrero", nombre: "Guerrero", resumen: "Maestro de las armas y armaduras; sencillo y muy sólido.",
    dadoGolpe: 10, salvaciones: ["str", "con"],
    habilidades: { cantidad: 2, opciones: ["acrobacias", "trato_animales", "atletismo", "historia", "perspicacia", "intimidacion", "percepcion", "supervivencia"] },
    armaduras: "Todas y escudos", armas: "Sencillas y marciales",
    conjuros: null, principales: ["str", "con"],
  },
  {
    clave: "monje", nombre: "Monje", resumen: "Luchador sin armadura que usa su energía interior (ki) y golpes rápidos.",
    dadoGolpe: 8, salvaciones: ["str", "dex"],
    habilidades: { cantidad: 2, opciones: ["acrobacias", "atletismo", "historia", "perspicacia", "religion", "sigilo"] },
    armaduras: "Ninguna", armas: "Sencillas y espada corta",
    conjuros: null, principales: ["dex", "wis"],
  },
  {
    clave: "paladin", nombre: "Paladín", resumen: "Caballero sagrado que protege, cura y golpea con poder divino.",
    dadoGolpe: 10, salvaciones: ["wis", "cha"],
    habilidades: { cantidad: 2, opciones: ["atletismo", "perspicacia", "intimidacion", "medicina", "persuasion", "religion"] },
    armaduras: "Todas y escudos", armas: "Sencillas y marciales",
    conjuros: { atributo: "cha", tipo: "medio", desdeNivel: 2 }, principales: ["str", "cha"],
  },
  {
    clave: "explorador", nombre: "Explorador", resumen: "Cazador y rastreador experto en la vida salvaje.",
    dadoGolpe: 10, salvaciones: ["str", "dex"],
    habilidades: { cantidad: 3, opciones: ["trato_animales", "atletismo", "perspicacia", "investigacion", "naturaleza", "percepcion", "sigilo", "supervivencia"] },
    armaduras: "Ligeras, intermedias y escudos", armas: "Sencillas y marciales",
    conjuros: { atributo: "wis", tipo: "medio", desdeNivel: 2 }, principales: ["dex", "wis"],
  },
  {
    clave: "picaro", nombre: "Pícaro", resumen: "Sigiloso y habilidoso; ataca por sorpresa y abre cualquier cerradura.",
    dadoGolpe: 8, salvaciones: ["dex", "int"],
    habilidades: { cantidad: 4, opciones: ["acrobacias", "atletismo", "engano", "perspicacia", "intimidacion", "investigacion", "percepcion", "interpretacion", "persuasion", "juego_manos", "sigilo"] },
    armaduras: "Ligeras", armas: "Sencillas, ballesta de mano, espada larga, estoque y espada corta",
    conjuros: null, principales: ["dex", "int"],
  },
  {
    clave: "hechicero", nombre: "Hechicero", resumen: "Lleva la magia en la sangre y puede moldear sus conjuros.",
    dadoGolpe: 6, salvaciones: ["con", "cha"],
    habilidades: { cantidad: 2, opciones: ["arcano", "engano", "perspicacia", "intimidacion", "persuasion", "religion"] },
    armaduras: "Ninguna", armas: "Daga, dardo, honda, bastón y ballesta ligera",
    conjuros: { atributo: "cha", tipo: "completo", desdeNivel: 1 }, principales: ["cha", "con"],
  },
  {
    clave: "brujo", nombre: "Brujo", resumen: "Obtiene su magia de un pacto con un ser poderoso.",
    dadoGolpe: 8, salvaciones: ["wis", "cha"],
    habilidades: { cantidad: 2, opciones: ["arcano", "engano", "historia", "intimidacion", "investigacion", "naturaleza", "religion"] },
    armaduras: "Ligeras", armas: "Sencillas",
    conjuros: { atributo: "cha", tipo: "pacto", desdeNivel: 1 }, principales: ["cha", "con"],
  },
  {
    clave: "mago", nombre: "Mago", resumen: "Estudioso de la magia arcana con el libro de conjuros más grande.",
    dadoGolpe: 6, salvaciones: ["int", "wis"],
    habilidades: { cantidad: 2, opciones: ["arcano", "historia", "perspicacia", "investigacion", "medicina", "religion"] },
    armaduras: "Ninguna", armas: "Daga, dardo, honda, bastón y ballesta ligera",
    conjuros: { atributo: "int", tipo: "completo", desdeNivel: 1 }, principales: ["int", "con"],
  },
];

export const clase = (clave: string) => CLASES.find((c) => c.clave === clave || c.nombre === clave);

// ===================================================================
// Trasfondos (el SRD 5.1 solo incluye el Acólito)
// ===================================================================

export type Trasfondo = {
  clave: string;
  nombre: string;
  resumen: string;
  habilidades: ClaveHabilidad[];
  idiomas: string;
  equipo: string;
  rasgo: Rasgo;
};

export const TRASFONDOS: Trasfondo[] = [
  {
    clave: "acolito", nombre: "Acólito",
    resumen: "Serviste en un templo, al cuidado de los ritos de tu fe.",
    habilidades: ["perspicacia", "religion"],
    idiomas: "Dos a tu elección",
    equipo: "Símbolo sagrado, libro de oraciones, 5 varillas de incienso, vestiduras, ropa común y una bolsa con 15 po",
    rasgo: { nombre: "Refugio de los fieles", descripcion: "Los templos de tu fe te dan cobijo y cuidados gratis a ti y a tus compañeros." },
  },
];

export const ALINEAMIENTOS = [
  "Legal bueno", "Neutral bueno", "Caótico bueno",
  "Legal neutral", "Neutral", "Caótico neutral",
  "Legal malvado", "Neutral malvado", "Caótico malvado",
];

// ===================================================================
// Monedas (1 po = 10 pp = 100 pc; 1 pe = 5 pp; 1 ppt = 10 po)
// ===================================================================

export const MONEDAS = [
  { clave: "ppt", nombre: "Platino", corto: "ppt", valorPo: 10, color: "#e6e6ee" },
  { clave: "po", nombre: "Oro", corto: "po", valorPo: 1, color: "#e4c26a" },
  { clave: "pe", nombre: "Electro", corto: "pe", valorPo: 0.5, color: "#cfd89a" },
  { clave: "pp", nombre: "Plata", corto: "pp", valorPo: 0.1, color: "#c8ccd8" },
  { clave: "pc", nombre: "Cobre", corto: "pc", valorPo: 0.01, color: "#d08a5a" },
] as const;

export type Monedas = Record<(typeof MONEDAS)[number]["clave"], number>;

// ===================================================================
// Experiencia y niveles
// ===================================================================

/** XP mínima para cada nivel: XP_POR_NIVEL[n - 1] es lo que hace falta para el nivel n. */
export const XP_POR_NIVEL = [
  0, 300, 900, 2700, 6500, 14000, 23000, 34000, 48000, 64000,
  85000, 100000, 120000, 140000, 165000, 195000, 225000, 265000, 305000, 355000,
];

export function nivelPorXp(xp: number) {
  let nivel = 1;
  while (nivel < 20 && xp >= XP_POR_NIVEL[nivel]) nivel++;
  return nivel;
}

/** XP que falta para el siguiente nivel (null si ya es nivel 20). */
export function xpParaSubir(nivel: number, xp: number) {
  return nivel >= 20 ? null : Math.max(0, XP_POR_NIVEL[nivel] - xp);
}

// ===================================================================
// Puntuaciones de atributo al crear personaje
// ===================================================================

export const MATRIZ_ESTANDAR = [15, 14, 13, 12, 10, 8];

/** Compra por puntos: 27 puntos, cada atributo entre 8 y 15 antes de bonos raciales. */
export const COMPRA_PUNTOS = { total: 27, minimo: 8, maximo: 15, coste: { 8: 0, 9: 1, 10: 2, 11: 3, 12: 4, 13: 5, 14: 7, 15: 9 } as Record<number, number> };

export const costePuntos = (a: Atributos) =>
  ATRIBUTOS.reduce((suma, { clave }) => suma + (COMPRA_PUNTOS.coste[a[clave]] ?? Infinity), 0);

/** Suma los bonos de raza, subraza y los +1 elegidos (cada elegido suma 1). */
export function atributosFinales(base: Atributos, r?: Raza, sub?: Subraza, elegidos: ClaveAtributo[] = []) {
  const final = { ...base };
  for (const bonos of [r?.bonos, sub?.bonos]) {
    for (const [k, v] of Object.entries(bonos ?? {})) final[k as ClaveAtributo] += v ?? 0;
  }
  for (const k of elegidos) final[k] += 1;
  return final;
}

/** Puntos de golpe a nivel 1: el máximo del dado de golpe + modificador de Constitución (+ extras raciales). */
export function vidaInicial(c: Clase, constitucion: number, sub?: Subraza) {
  return Math.max(1, c.dadoGolpe + modificador(constitucion) + (sub?.vidaPorNivel ?? 0));
}

/** Promedio que se suma al subir de nivel si no se tira el dado (redondeado hacia arriba). */
export const vidaPromedioPorNivel = (c: Clase) => c.dadoGolpe / 2 + 1;

/** CD de salvación y bono de ataque de los conjuros de una clase. */
export function conjuros(c: Clase, a: Atributos, nivel: number) {
  if (!c.conjuros || nivel < c.conjuros.desdeNivel) return null;
  const mod = modificador(a[c.conjuros.atributo]);
  return { cd: 8 + bonoCompetencia(nivel) + mod, ataque: bonoCompetencia(nivel) + mod, atributo: c.conjuros.atributo };
}
