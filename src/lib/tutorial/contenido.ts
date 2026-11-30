// Contenido de "La Senda del Aventurero". Solo reglas del SRD 5.1, con palabras propias.
// Cada capítulo vive en su archivo de capitulos/; aquí solo se reúnen en orden.
//
// Runas de los capítulos (futhark antiguo, sin repetir las de atributos ni razas):
// ᚷ encuentro · ᛈ azar · ᛖ compañero · ᚺ tormenta · ᛃ ciclo · ᛊ victoria
import type { Capitulo } from "./tipos";
import { LECCIONES_MESA } from "./capitulos/mesa";
import { LECCIONES_D20 } from "./capitulos/d20";
import { LECCIONES_HOJA } from "./capitulos/hoja";
import { LECCIONES_COMBATE } from "./capitulos/combate";
import { LECCIONES_MAGIA } from "./capitulos/magia";
import { LECCIONES_PRIMER_COMBATE } from "./capitulos/primerCombate";

export const CAPITULOS: Capitulo[] = [
  { id: "mesa", titulo: "La mesa", runa: "ᚷ", descripcion: "Qué es un juego de rol, quién es el DM y cómo se juega en grupo.", lecciones: LECCIONES_MESA },
  { id: "d20", titulo: "El d20", runa: "ᛈ", descripcion: "El dado de veinte caras decide si lo intentas y lo consigues.", lecciones: LECCIONES_D20 },
  { id: "hoja", titulo: "Tu hoja", runa: "ᛖ", descripcion: "Atributos, habilidades y salvaciones: lo que tu personaje sabe hacer.", lecciones: LECCIONES_HOJA },
  { id: "combate", titulo: "Combate", runa: "ᚺ", descripcion: "Iniciativa, turnos, ataques, daño y qué pasa al llegar a 0.", lecciones: LECCIONES_COMBATE },
  { id: "magia", titulo: "Magia y descanso", runa: "ᛃ", descripcion: "Conjuros, espacios de conjuro y cómo recuperarte descansando.", lecciones: LECCIONES_MAGIA },
  { id: "primer-combate", titulo: "Tu primer combate", runa: "ᛊ", descripcion: "Practica todo lo aprendido contra un orco, turno a turno.", lecciones: LECCIONES_PRIMER_COMBATE },
];
