// Temas de la hoja → lección de la Senda que los explica (para los enlaces "Aprende más").
// Solo ids: no importa el contenido de las lecciones, así la hoja no carga el tutorial entero.
// Una prueba (pruebas/07-tutorial) comprueba que cada id existe.
export const TEMAS = {
  atributos: "hoja-1",
  competencia: "hoja-2",
  habilidades: "hoja-3",
  salvaciones: "hoja-4",
  ca: "hoja-5",
  vida: "hoja-5",
  velocidad: "combate-2",
  iniciativa: "combate-1",
  muerte: "combate-5",
  condiciones: "combate-6",
  conjuros: "magia-1",
  cdConjuros: "magia-2",
  descansos: "magia-4",
} as const;

export type Tema = keyof typeof TEMAS;

/** Dirección de la lección que explica un tema. */
export const aprende = (tema: Tema) => `/aprender/${TEMAS[tema]}`;
