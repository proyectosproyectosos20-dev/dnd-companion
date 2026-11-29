// Capítulo 2 "El d20": los dados, la prueba de característica y la ventaja/desventaja.
// Reglas revisadas contra el SRD 5.1 (CC BY 4.0), con texto propio y sencillo.
import { calculos } from "@/components/hoja/hoja";
import type { Resultado } from "@/lib/dados";
import { texto as conSigno } from "@/lib/reglas";
import type { Leccion } from "../tipos";

/** Saca los dos d20 de una tirada con ventaja o desventaja ("d20 (7 y 19, cuenta 19)"). */
function dosDados(r: Resultado) {
  const m = r.detalle.match(/\((\d+) y (\d+), cuenta (\d+)\)/);
  return m ? { a: Number(m[1]), b: Number(m[2]), cuenta: Number(m[3]) } : null;
}

/** Qué dificultades supera un total: fácil 10, media 15, difícil 20. */
function contraCd(total: number) {
  const cds: [string, number][] = [["fácil (10)", 10], ["media (15)", 15], ["difícil (20)", 20]];
  const superadas = cds.filter(([, cd]) => total >= cd).map(([n]) => n);
  const no = cds.filter(([, cd]) => total < cd).map(([n]) => n);
  if (superadas.length === 0) return `Total ${total}: no llega ni a la fácil. Esta vez, nada.`;
  if (no.length === 0) return `Total ${total}: ¡superas incluso la difícil (20)!`;
  return `Total ${total}: consigues la ${superadas.join(" y la ")}, pero no la ${no.join(" ni la ")}.`;
}

export const LECCIONES_D20: Leccion[] = [
  {
    id: "d20-1",
    titulo: "Los dados",
    minutos: 3,
    bloques: [
      { tipo: "texto", texto: "En este juego usarás siete tipos de dados. Se nombran con una «d» y su número de caras: d4, d6, d8, d10, d12, d20 y d100." },
      { tipo: "texto", texto: "El d4 parece una pirámide (lo tira, por ejemplo, una daga al hacer daño). El d6 es el cubo de siempre. El d20 es el protagonista: decide si consigues lo que intentas. Y el d100 se tira con dos d10: uno marca las decenas y otro las unidades." },
      { tipo: "regla", texto: "«2d6» son dos dados de 6 caras sumados. «1d8+2» es un d8 al que le sumas 2." },
      {
        tipo: "pruebalo", formula: "2d6", etiqueta: "Dos dados de seis",
        explicar: (r) => {
          const caras = r.detalle.match(/\(([^)]*)\)/)?.[1].replace(", ", " y ") ?? "";
          return `Salieron ${caras}: en total ${r.total}. Con dos d6 lo más fácil es sacar 7 y lo más raro, 2 o 12.`;
        },
      },
      {
        tipo: "pruebalo", formula: "1d100", etiqueta: "Un d100",
        explicar: (r) => `Salió ${r.total} de 100. Se usa poco: por ejemplo, para tablas de sorpresas del DM.`,
      },
      {
        tipo: "pregunta", pregunta: "¿Qué significa «3d8+1»?",
        opciones: ["Un d8 multiplicado por 3, más 1", "Tres d8 sumados, más 1", "Un d3 y un d8, más 1"],
        correcta: 1,
        porque: "El primer número es cuántos dados tiras; el de después de la «d», cuántas caras tienen. Lo de detrás del + se suma al final.",
      },
      { tipo: "enApp", texto: "En la pantalla Dados (o en «Jugar rápido», sin cuenta) tienes todos los dados y puedes escribir fórmulas como 2d6+3.", href: "/rapido" },
    ],
  },
  {
    id: "d20-2",
    titulo: "La prueba de característica",
    minutos: 4,
    bloques: [
      { tipo: "texto", texto: "Cuando intentas algo difícil, el DM te pide una prueba de característica: de Fuerza para empujar una roca, de Destreza para caminar por una cornisa, de Carisma para convencer a un guardia…" },
      { tipo: "regla", texto: "Tiras 1d20 y sumas el modificador de esa característica. Si el total iguala o supera la CD (Clase de Dificultad), lo consigues." },
      { tipo: "texto", texto: "El DM elige la CD según lo difícil que sea: fácil 10, media 15 y difícil 20. Para cosas muy sencillas puede ser 5, y 25 o 30 para hazañas casi imposibles. Muchas veces no te la dice: solo te cuenta qué pasa." },
      {
        tipo: "ejemplo", titulo: "El muro del castillo",
        texto: "Tú: «Trepo por la hiedra hasta la ventana». DM: «Prueba de Fuerza». Sacas 11 en el d20 y sumas +3: total 14. La CD era 15… te quedas a un palmo de la ventana.",
      },
      { tipo: "pruebalo", formula: "1d20+3", etiqueta: "Prueba con +3", explicar: (r) => contraCd(r.total) },
      {
        tipo: "tuPersonaje",
        texto: (pj) => {
          const c = calculos(pj);
          return `${pj.name} sumaría ${conSigno(c.mod("str"))} en una prueba de Fuerza, ${conSigno(c.mod("dex"))} en una de Destreza y ${conSigno(c.mod("cha"))} en una de Carisma.`;
        },
      },
      { tipo: "enApp", texto: "En tu hoja, cada piedra es una característica: al tocarla, la app tira el d20 y suma su modificador. Luego el DM te dice si llegaste.", href: "/como-jugar#tirar" },
    ],
  },
  {
    id: "d20-3",
    titulo: "Ventaja y desventaja",
    minutos: 4,
    bloques: [
      { tipo: "texto", texto: "A veces la situación te ayuda: atacas a alguien que no te ha visto. Otras te complica: intentas leer un mapa casi a oscuras. Para eso están la ventaja y la desventaja." },
      { tipo: "regla", texto: "Con ventaja tiras dos d20 y te quedas con el mayor. Con desventaja, con el menor. Después sumas tu modificador como siempre." },
      { tipo: "texto", texto: "No se acumulan: aunque tengas tres motivos de ventaja, solo tiras dos dados. Y si tienes ventaja y desventaja a la vez, se anulan y tiras un solo d20, aunque una tenga más motivos que la otra." },
      {
        tipo: "ejemplo", titulo: "Emboscada",
        texto: "Bruno espera escondido tras una roca y el bandido no lo ha visto: el DM le da ventaja al atacar. Pero si Bruno estuviera envenenado, tendría desventaja… y las dos se anularían.",
      },
      {
        tipo: "pruebalo", formula: "1d20+3", etiqueta: "Con ventaja", modo: "ventaja",
        explicar: (r) => {
          const d = dosDados(r);
          return d ? `Salieron ${d.a} y ${d.b}: con ventaja cuenta el ${d.cuenta}. Más 3, total ${r.total}.` : `Total ${r.total}.`;
        },
      },
      {
        tipo: "pruebalo", formula: "1d20+3", etiqueta: "Con desventaja", modo: "desventaja",
        explicar: (r) => {
          const d = dosDados(r);
          return d ? `Salieron ${d.a} y ${d.b}: con desventaja cuenta el ${d.cuenta}. Más 3, total ${r.total}.` : `Total ${r.total}.`;
        },
      },
      {
        tipo: "pregunta", pregunta: "Tienes dos motivos de ventaja y uno de desventaja. ¿Qué tiras?",
        opciones: ["Tres d20 y te quedas con el mayor", "Dos d20 y te quedas con el mayor", "Un solo d20: se anulan"],
        correcta: 2,
        porque: "Si hay al menos una ventaja y una desventaja, se cancelan sin contar cuántas hay de cada una.",
      },
      { tipo: "enApp", texto: "En la barra de abajo de tu hoja, el botón «Normal» cambia a Ventaja (▲) o Desventaja (▼). Elígelo antes de tirar.", href: "/como-jugar#tirar" },
    ],
  },
];
