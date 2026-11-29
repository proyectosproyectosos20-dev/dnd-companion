// Contenido de "La Senda del Aventurero". Solo reglas del SRD 5.1, con palabras propias.
// Por ahora cada capítulo tiene una lección provisional; el contenido real llega en T4–T6.
//
// Runas de los capítulos (futhark antiguo, sin repetir las de atributos ni razas):
// ᚷ encuentro · ᛈ azar · ᛖ compañero · ᚺ tormenta · ᛃ ciclo · ᛊ victoria
import { calculos } from "@/components/hoja/hoja";
import { texto as conSigno } from "@/lib/reglas";
import type { Capitulo, Leccion } from "./tipos";

// TEMPORAL (T3.3): una lección con un bloque de cada tipo para probarlos. Se quita en T3.4.
const PRUEBA_BLOQUES: Leccion = {
  id: "prueba-bloques",
  titulo: "Prueba de bloques",
  minutos: 2,
  bloques: [
    { tipo: "texto", texto: "Esta lección es temporal: sirve para ver cada tipo de bloque." },
    { tipo: "ejemplo", titulo: "Un foso", texto: "El DM dice: «Hay un foso de 3 metros». Tú dices: «Lo salto». El DM pide una prueba de Fuerza con dificultad 12." },
    { tipo: "regla", texto: "Si tu total iguala o supera la dificultad, lo consigues." },
    {
      tipo: "pruebalo", formula: "1d20+3", etiqueta: "Saltar el foso",
      explicar: (r) => r.total >= 12
        ? `Tu total es ${r.total}: iguala o supera 12. ¡Saltas el foso!`
        : `Tu total es ${r.total}: no llega a 12. Caes al barro, pero sales enseguida.`,
    },
    {
      tipo: "pruebalo", formula: "1d20+3", etiqueta: "Saltar con ventaja", modo: "ventaja",
      explicar: (r) => `Con ventaja tiras dos d20 y te quedas con el mayor. Total: ${r.total}.`,
    },
    {
      tipo: "pregunta", pregunta: "¿Qué dado decide casi todo en D&D?", opciones: ["El d6", "El d20", "El d100"], correcta: 1,
      porque: "Las pruebas, los ataques y las salvaciones se tiran con un d20 más tu bono.",
    },
    {
      tipo: "tuPersonaje",
      texto: (pj) => `${pj.name} suma ${conSigno(calculos(pj).mod("str"))} a sus pruebas de Fuerza: ese sería su bono para saltar el foso.`,
    },
    { tipo: "enApp", texto: "En tu hoja, toca la piedra de Fuerza y la app tira el d20 y suma el bono por ti.", href: "/personajes" },
  ],
};

/** Lección de relleno hasta que el capítulo tenga su contenido. */
const provisional = (id: string) => ({
  id: `${id}-1`,
  titulo: "Próximamente",
  minutos: 1,
  bloques: [{ tipo: "texto" as const, texto: "Pronto." }],
});

export const CAPITULOS: Capitulo[] = [
  { id: "mesa", titulo: "La mesa", runa: "ᚷ", descripcion: "Qué es D&D, quién es el DM y cómo se juega en grupo.", lecciones: [provisional("mesa"), PRUEBA_BLOQUES] },
  { id: "d20", titulo: "El d20", runa: "ᛈ", descripcion: "El dado de veinte caras decide si lo intentas y lo consigues.", lecciones: [provisional("d20")] },
  { id: "hoja", titulo: "Tu hoja", runa: "ᛖ", descripcion: "Atributos, habilidades y salvaciones: lo que tu personaje sabe hacer.", lecciones: [provisional("hoja")] },
  { id: "combate", titulo: "Combate", runa: "ᚺ", descripcion: "Iniciativa, turnos, ataques, daño y qué pasa al llegar a 0.", lecciones: [provisional("combate")] },
  { id: "magia", titulo: "Magia y descanso", runa: "ᛃ", descripcion: "Conjuros, espacios de conjuro y cómo recuperarte descansando.", lecciones: [provisional("magia")] },
  { id: "primer-combate", titulo: "Tu primer combate", runa: "ᛊ", descripcion: "Practica todo lo aprendido contra un goblin, turno a turno.", lecciones: [provisional("primer-combate")] },
];
