// Tipos del tutorial "La Senda del Aventurero" (fase T de docs/PLAN_TUTORIAL.md).
// Una Senda tiene capítulos; cada capítulo, lecciones; cada lección, bloques que se leen en orden.
import type { Modo, Resultado } from "@/lib/dados";
import type { Pj } from "@/components/hoja/hoja";

export type Bloque =
  /** Párrafo normal. */
  | { tipo: "texto"; texto: string }
  /** Una escena de juego que ilustra la regla. */
  | { tipo: "ejemplo"; titulo: string; texto: string }
  /** La regla en una frase, destacada. */
  | { tipo: "regla"; texto: string }
  /** El jugador tira dados de verdad; explicar() cuenta qué significa su resultado. */
  | { tipo: "pruebalo"; formula: string; etiqueta: string; modo?: Modo; explicar: (r: Resultado) => string }
  /** Pregunta de opción múltiple; `correcta` es el índice en `opciones`. */
  | { tipo: "pregunta"; pregunta: string; opciones: string[]; correcta: number; porque: string }
  /** Cómo se hace eso mismo en Dicehall, con enlace opcional a la pantalla. */
  | { tipo: "enApp"; texto: string; href?: string }
  /** Texto que usa los números del personaje del jugador (solo si tiene una hoja). */
  | { tipo: "tuPersonaje"; texto: (pj: Pj) => string }
  /** Combate de práctica contra un goblin (components/tutorial/Encuentro.tsx). */
  | { tipo: "encuentro" };

export type Leccion = {
  /** Único en toda la Senda, por ejemplo "mesa-1". Se usa para guardar el progreso. */
  id: string;
  titulo: string;
  /** Minutos aproximados de lectura. */
  minutos: number;
  bloques: Bloque[];
};

export type Capitulo = {
  id: string;
  titulo: string;
  /** Runa futhark del capítulo (distinta de las de atributos y razas). */
  runa: string;
  /** Una línea que explica de qué trata. */
  descripcion: string;
  lecciones: Leccion[];
};
