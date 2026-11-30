// Capítulo 3 "Tu hoja": atributos, competencia, habilidades, salvaciones, vida, CA y velocidad.
// Reglas revisadas contra el SRD 5.1 (CC BY 4.0), con texto propio y sencillo.
// Los bloques "tuPersonaje" usan calculos() de la hoja, así que respetan los ajustes manuales.
import { calculos } from "@/components/hoja/hoja";
import { ATRIBUTOS, HABILIDADES, texto as conSigno } from "@/lib/reglas";
import type { Leccion } from "../tipos";

const habilidad = (clave: string) => HABILIDADES.find((h) => h.clave === clave)!;
const nombreAtributo = (clave: string) => ATRIBUTOS.find((a) => a.clave === clave)?.nombre ?? clave;

export const LECCIONES_HOJA: Leccion[] = [
  {
    id: "hoja-1",
    titulo: "Los seis atributos",
    minutos: 4,
    bloques: [
      { tipo: "texto", texto: "Tu personaje se describe con seis atributos (también llamados características). En Dicehall cada uno tiene su runa:" },
      { tipo: "texto", texto: "ᚢ  Fuerza: músculo, empujar y golpear.\nᚱ  Destreza: agilidad, puntería y reflejos.\nᛁ  Constitución: aguante y salud.\nᚨ  Inteligencia: memoria y razonamiento.\nᛞ  Sabiduría: intuición y atención.\nᚠ  Carisma: personalidad y don de gentes." },
      { tipo: "texto", texto: "Cada atributo tiene una puntuación, suele estar entre 8 y 17 al empezar (10 es lo típico de una persona cualquiera). De la puntuación sale el modificador, que es lo que de verdad usas: lo sumas al d20." },
      { tipo: "regla", texto: "Modificador = (puntuación − 10) ÷ 2, redondeando hacia abajo. Un 10 da +0, un 14 da +2, un 8 da −1 y un 20 da +5." },
      {
        tipo: "pregunta", pregunta: "Tu Destreza es 15. ¿Qué modificador sumas?",
        opciones: ["+15", "+2", "+3"],
        correcta: 1,
        porque: "15 − 10 = 5, y la mitad de 5 es 2,5: se redondea hacia abajo, +2. Para llegar a +3 necesitarías un 16.",
      },
      {
        tipo: "tuPersonaje",
        texto: (pj) => {
          const c = calculos(pj);
          const lista = ATRIBUTOS.map((a) => `${a.nombre} ${pj.abilities[a.clave] ?? 10} (${conSigno(c.mod(a.clave))})`).join(", ");
          const mejor = [...ATRIBUTOS].sort((x, y) => (pj.abilities[y.clave] ?? 10) - (pj.abilities[x.clave] ?? 10))[0];
          return `${pj.name}: ${lista}. Su punto fuerte es ${mejor.nombre}.`;
        },
      },
      { tipo: "enApp", texto: "En la pestaña Principal, las seis piedras son tus atributos: el número grande es el modificador y el pequeño, la puntuación. Mantén pulsado 0,5 s cualquier piedra y la app te explica qué es.", href: "/como-jugar#hoja" },
    ],
  },
  {
    id: "hoja-2",
    titulo: "El bono de competencia",
    minutos: 4,
    bloques: [
      { tipo: "texto", texto: "Tu personaje tiene cosas en las que está entrenado: ciertas armas, algunas habilidades, un par de salvaciones. En todo eso sumas un extra llamado bono de competencia." },
      { tipo: "regla", texto: "Si eres competente en lo que tiras, sumas tu bono de competencia además del modificador. Nunca se suma dos veces en la misma tirada." },
      { tipo: "texto", texto: "El bono crece con el nivel, no con los atributos: +2 en los niveles 1 a 4, +3 del 5 al 8, +4 del 9 al 12, +5 del 13 al 16 y +6 del 17 al 20." },
      {
        tipo: "ejemplo", titulo: "Trepar con oficio",
        texto: "Bruno tiene Fuerza +3 y es competente en Atletismo. Para trepar un acantilado tira 1d20 + 3 (Fuerza) + 2 (competencia). Lía, sin esa competencia, solo suma su Fuerza.",
      },
      {
        tipo: "pruebalo", formula: "1d20+5", etiqueta: "Atletismo de Bruno",
        explicar: (r) => `El dado marcó ${r.nat ?? r.total - 5}; sumas +3 de Fuerza y +2 de competencia: total ${r.total}. ${r.total >= 15 ? "¡Llegas arriba del acantilado (CD 15)!" : "Resbalas a mitad de camino (CD 15)."}`,
      },
      {
        tipo: "pregunta", pregunta: "Tu personaje sube a nivel 5. ¿Cuál es ahora su bono de competencia?",
        opciones: ["+2", "+3", "+5"],
        correcta: 1,
        porque: "Del nivel 5 al 8 el bono es +3. Por eso subir de nivel mejora a la vez todo aquello en lo que eres competente.",
      },
      {
        tipo: "tuPersonaje",
        texto: (pj) => `${pj.name} es de nivel ${pj.level}, así que su bono de competencia es ${conSigno(calculos(pj).prof)}.`,
      },
      { tipo: "enApp", texto: "En la pestaña Principal, abre «Más datos» y verás tu «Bono de competencia». La app ya lo suma solo en todo lo que tengas marcado con el rombo ◆.", href: "/como-jugar#hoja" },
    ],
  },
  {
    id: "hoja-3",
    titulo: "Las habilidades",
    minutos: 4,
    bloques: [
      { tipo: "texto", texto: "Las habilidades son formas concretas de usar un atributo. Hay 18: por ejemplo, Sigilo y Acrobacias van con Destreza; Percepción y Medicina, con Sabiduría; Persuasión y Engaño, con Carisma." },
      { tipo: "regla", texto: "Una prueba de habilidad es una prueba de característica: d20 + modificador del atributo, y + competencia si dominas esa habilidad." },
      { tipo: "texto", texto: "El DM la pide según lo que intentes: «Tira Sigilo» para cruzar el patio sin que te oigan; «Tira Perspicacia» para notar si el mercader miente; «Tira Percepción» para ver la trampa antes de pisarla." },
      {
        tipo: "pruebalo", formula: "1d20+3", etiqueta: "Percepción",
        explicar: (r) => r.total >= 13
          ? `Total ${r.total}: ves una baldosa un poco levantada… ¡es una trampa! La esquivas (CD 13).`
          : `Total ${r.total}: no ves nada raro (CD 13). Clic. Uy.`,
      },
      {
        tipo: "pregunta", pregunta: "Quieres que el guardia crea que eres un mensajero del rey (y no lo eres). ¿Qué habilidad pedirá el DM?",
        opciones: ["Persuasión", "Engaño", "Intimidación"],
        correcta: 1,
        porque: "Si lo que dices es mentira, es Engaño. Persuasión es convencer con la verdad, e Intimidación, con amenazas.",
      },
      {
        tipo: "tuPersonaje",
        texto: (pj) => {
          const c = calculos(pj);
          const sigilo = habilidad("sigilo"), perc = habilidad("percepcion");
          const domina = pj.proficiencies.skills.map((k) => HABILIDADES.find((h) => h.clave === k)?.nombre).filter(Boolean);
          return `${pj.name} tiene Sigilo ${conSigno(c.habilidad(sigilo))} y Percepción ${conSigno(c.habilidad(perc))}. ${domina.length ? `Domina: ${domina.join(", ")}.` : "Todavía no domina ninguna habilidad."}`;
        },
      },
      { tipo: "enApp", texto: "En la tarjeta «Lo que se te da bien» tienes las habilidades que dominas, listas para tocar. Las demás están dentro de cada atributo. Mantén pulsada cualquiera y te dice para qué sirve.", href: "/como-jugar#hoja" },
    ],
  },
  {
    id: "hoja-4",
    titulo: "Las tiradas de salvación",
    minutos: 3,
    bloques: [
      { tipo: "texto", texto: "Una prueba es algo que tú intentas. Una salvación es lo contrario: algo malo te pasa y tiras para resistirlo. Un veneno, una explosión de fuego, un hechizo que quiere dormirte…" },
      { tipo: "regla", texto: "Salvación = d20 + modificador del atributo (+ competencia si eres competente en esa salvación). Si iguala o supera la CD del efecto, lo resistes o te afecta menos." },
      { tipo: "texto", texto: "Cada atributo tiene su salvación: Destreza para apartarte de una explosión, Constitución para aguantar un veneno, Sabiduría para que no te controlen la mente. Cada clase es competente en dos." },
      {
        tipo: "pruebalo", formula: "1d20+2", etiqueta: "Salvación de Destreza",
        explicar: (r) => r.total >= 13
          ? `Total ${r.total}: te lanzas al suelo a tiempo y el chorro de fuego apenas te roza (CD 13).`
          : `Total ${r.total}: el fuego te alcanza de lleno (CD 13). ¡Huele a pelo chamuscado!`,
      },
      {
        tipo: "pregunta", pregunta: "¿Cuándo tiras una salvación?",
        opciones: ["Cuando quieres hacer algo difícil", "Cuando algo te ataca o te afecta y quieres resistirlo", "Al empezar cada turno"],
        correcta: 1,
        porque: "Las salvaciones son defensivas: las pide el DM cuando un peligro o un efecto te alcanza.",
      },
      {
        tipo: "tuPersonaje",
        texto: (pj) => {
          const c = calculos(pj);
          const comp = pj.proficiencies.saves.map(nombreAtributo);
          return `${pj.name} es competente en las salvaciones de ${comp.length ? comp.join(" y ") : "ninguna"}. Su salvación de Destreza es ${conSigno(c.salvacion("dex"))} y la de Sabiduría, ${conSigno(c.salvacion("wis"))}.`;
        },
      },
      { tipo: "enApp", texto: "Las salvaciones están dentro de cada atributo (pestaña Principal): toca «Salvación» para tirarla. Las que dominas aparecen también en «Lo que se te da bien».", href: "/como-jugar#hoja" },
    ],
  },
  {
    id: "hoja-5",
    titulo: "Vida, armadura y velocidad",
    minutos: 4,
    bloques: [
      { tipo: "texto", texto: "Tres números te mantienen con vida en una aventura:" },
      { tipo: "texto", texto: "Puntos de golpe (PG): tu vida. Bajan con el daño y suben al curarte o descansar. A nivel 1 empiezas con el máximo de tu dado de golpe más tu modificador de Constitución. Si llegan a 0, caes inconsciente (lo verás en Combate)." },
      { tipo: "texto", texto: "Clase de Armadura (CA): lo difícil que es darte. Sin armadura es 10 + tu Destreza; una armadura o un escudo la suben." },
      { tipo: "regla", texto: "Un ataque contra ti acierta si su total iguala o supera tu CA." },
      { tipo: "texto", texto: "Velocidad: cuánto te mueves en tu turno. La mayoría, 9 metros; enanos, medianos y gnomos, 7,5 metros." },
      {
        tipo: "pregunta", pregunta: "Tu CA es 14 y un orco saca un total de 14 al atacarte. ¿Qué pasa?",
        opciones: ["Falla: tenía que superar 14", "Te da: igualar tu CA basta", "Se repite el ataque"],
        correcta: 1,
        porque: "Como en las pruebas, igualar el número objetivo ya es un éxito para quien tira.",
      },
      {
        tipo: "tuPersonaje",
        texto: (pj) => `${pj.name} tiene ${pj.hp_current} de ${pj.hp_max} puntos de golpe, CA ${pj.armor_class} y se mueve ${Number(pj.speed_m).toLocaleString("es")} m por turno.`,
      },
      { tipo: "enApp", texto: "La vida está en el centro del anillo de piedras: tócala para ir a Combate, donde recibes daño o te curas. Debajo están los cuadros «Defensa» (tu CA) y «Velocidad»: tócalos para ver su explicación.", href: "/como-jugar#hoja" },
    ],
  },
];
