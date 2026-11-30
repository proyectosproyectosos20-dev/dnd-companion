// Capítulo 5 "Magia y descanso": trucos y espacios, CD y ataque de conjuro, concentración,
// descansos y subir de nivel. Reglas revisadas contra el SRD 5.1 (CC BY 4.0).
import { calculos, type Pj } from "@/components/hoja/hoja";
import { espacios } from "@/lib/conjuros";
import { ATRIBUTOS, XP_POR_NIVEL, clase, conjuros, modificador, texto as conSigno } from "@/lib/reglas";
import type { Leccion } from "../tipos";

/** Datos de magia del personaje (respetando los ajustes manuales de la hoja). */
function magiaDe(pj: Pj) {
  const c = clase(pj.class);
  const m = c ? conjuros(c, pj.abilities as never, pj.level) : null;
  if (!c || !m) return { c, m: null };
  const calc = calculos(pj);
  return {
    c,
    m: { ...m, cd: calc.valor("cd_conjuros", m.cd), ataque: calc.valor("ataque_conjuros", m.ataque) },
    atributo: ATRIBUTOS.find((a) => a.clave === m.atributo)?.nombre ?? m.atributo,
  };
}

export const LECCIONES_MAGIA: Leccion[] = [
  {
    id: "magia-1",
    titulo: "Trucos y conjuros",
    minutos: 5,
    bloques: [
      { tipo: "texto", texto: "Magos, clérigos, bardos y otras clases lanzan conjuros. Los hay de dos tipos:" },
      { tipo: "texto", texto: "**Trucos:** magia sencilla que puedes usar todas las veces que quieras, sin gastar nada. Como Descarga de fuego o Luz.\n**Conjuros de nivel 1 a 9:** más poderosos. Cada vez que lanzas uno gastas un espacio de conjuro." },
      { tipo: "regla", texto: "Para lanzar un conjuro gastas un espacio de su nivel o de uno mayor. Los espacios gastados se recuperan con un descanso largo." },
      { tipo: "texto", texto: "Piensa en los espacios como cargas de energía mágica. Un mago de nivel 1 tiene 2 espacios de nivel 1: dos conjuros fuertes al día, y trucos sin límite. Al subir de nivel ganas más espacios, y de niveles más altos. El brujo es especial: tiene pocos espacios, pero los recupera también con un descanso corto." },
      {
        tipo: "pruebalo", formula: "1d10", etiqueta: "Descarga de fuego (truco)",
        explicar: (r) => `${r.total} de daño de fuego. Y como es un truco, puedes volver a lanzarlo en tu próximo turno sin gastar nada.`,
      },
      {
        tipo: "pregunta", pregunta: "Tu maga de nivel 1 gasta su último espacio de conjuro en Proyectil mágico. ¿Qué puede lanzar hasta que descanse?",
        opciones: ["Otro conjuro de nivel 1", "Solo trucos", "Nada"],
        correcta: 1,
        porque: "Sin espacios no hay conjuros de nivel 1 o más, pero los trucos no gastan nada: esos siguen disponibles.",
      },
      {
        tipo: "tuPersonaje",
        texto: (pj) => {
          const c = clase(pj.class);
          if (!c?.conjuros) return `${pj.name} es ${pj.class.toLowerCase()}: su clase no lanza conjuros. ¡Lo suyo es el acero (o la astucia)!`;
          const esp = c ? espacios(c, pj.level) : {};
          const lista = Object.entries(esp).filter(([, n]) => n > 0).map(([nv, n]) => `${n} de nivel ${nv}`);
          return lista.length
            ? `${pj.name} tiene estos espacios de conjuro: ${lista.join(", ")}.`
            : `${pj.name} empezará a lanzar conjuros a nivel ${c.conjuros.desdeNivel}.`;
        },
      },
      { tipo: "enApp", texto: "En la pestaña Conjuros tienes tus espacios: toca uno para marcarlo como gastado. Tus conjuros están en «Mis conjuros», con su botón para tirar.", href: "/como-jugar#hoja" },
    ],
  },
  {
    id: "magia-2",
    titulo: "CD y ataque de conjuro",
    minutos: 4,
    bloques: [
      { tipo: "texto", texto: "Algunos conjuros piden al objetivo una salvación (como Manos ardientes: Destreza para esquivar las llamas). Otros necesitan que aciertes con una tirada de ataque, como Descarga de fuego." },
      { tipo: "regla", texto: "CD de tus conjuros = 8 + bono de competencia + modificador de tu atributo de lanzamiento. Ataque de conjuro = bono de competencia + ese mismo modificador." },
      { tipo: "texto", texto: "Cada clase usa su atributo: Inteligencia el mago; Sabiduría el clérigo, el druida y el explorador; Carisma el bardo, el brujo, el hechicero y el paladín." },
      {
        tipo: "pregunta", pregunta: "Una clériga de nivel 1 tiene Sabiduría 16 (+3). ¿Cuál es la CD de sus conjuros?",
        opciones: ["11", "13", "16"],
        correcta: 1,
        porque: "8 + 2 (competencia a nivel 1) + 3 (Sabiduría) = 13. Los enemigos tendrán que sacar 13 o más para resistir.",
      },
      {
        tipo: "pruebalo", formula: "1d20+5", etiqueta: "Ataque de conjuro (CA 13)",
        explicar: (r) => r.nat === 20 ? "¡20 natural! Un ataque de conjuro también puede ser crítico: doble de dados de daño."
          : r.total >= 13 ? `Total ${r.total}: la descarga alcanza al bandido (CA 13).`
          : `Total ${r.total}: la descarga pasa rozando y chamusca la pared (CA 13).`,
      },
      {
        tipo: "tuPersonaje",
        texto: (pj) => {
          const d = magiaDe(pj);
          return d.m
            ? `${pj.name} lanza con ${d.atributo}: la CD de sus conjuros es ${d.m.cd} y su ataque de conjuro, ${conSigno(d.m.ataque)}.`
            : `${pj.name} no lanza conjuros (todavía), así que no tiene CD de conjuros.`;
        },
      },
      { tipo: "enApp", texto: "La pestaña Conjuros calcula tu CD y tu ataque de conjuro. Si el DM te da un objeto que los cambia, mantén pulsado el número para ajustarlo a mano.", href: "/como-jugar#hoja" },
    ],
  },
  {
    id: "magia-3",
    titulo: "La concentración",
    minutos: 4,
    bloques: [
      { tipo: "texto", texto: "Algunos conjuros duran un rato, pero solo mientras te concentras en ellos: una barrera, un enemigo hechizado, una luz que sigue a alguien…" },
      { tipo: "regla", texto: "Solo puedes concentrarte en un conjuro a la vez. Si lanzas otro de concentración, el primero termina." },
      { tipo: "texto", texto: "Si recibes daño mientras te concentras, haces una salvación de Constitución. La CD es 10 o la mitad del daño que recibes, la que sea mayor. Si fallas, el conjuro se acaba. También se acaba si caes inconsciente." },
      {
        tipo: "pruebalo", formula: "1d20+2", etiqueta: "Mantener la concentración",
        explicar: (r) => r.total >= 10
          ? `Total ${r.total}: el golpe duele (8 de daño, CD 10), pero tu conjuro sigue brillando.`
          : `Total ${r.total}: el golpe (8 de daño, CD 10) te desconcentra y el conjuro se apaga.`,
      },
      {
        tipo: "pregunta", pregunta: "Te concentras en un conjuro y un ogro te hace 24 de daño. ¿Qué CD tiene tu salvación?",
        opciones: ["10", "12", "24"],
        correcta: 1,
        porque: "La mitad de 24 es 12, que es mayor que 10. Con poco daño, la CD es siempre 10.",
      },
      {
        tipo: "tuPersonaje",
        texto: (pj) => `${pj.name} suma ${conSigno(calculos(pj).salvacion("con"))} a sus salvaciones de Constitución para no perder la concentración.`,
      },
      { tipo: "enApp", texto: "Cuando te hagan daño concentrado, abre Constitución en la pestaña Principal y toca «Salvación».", href: "/como-jugar#hoja" },
    ],
  },
  {
    id: "magia-4",
    titulo: "Descansar",
    minutos: 4,
    bloques: [
      { tipo: "texto", texto: "Después de una pelea dura, toca descansar. Hay dos tipos:" },
      { tipo: "texto", texto: "**Descanso corto** (al menos 1 hora): puedes gastar dados de golpe. Por cada uno, lo tiras, sumas tu Constitución y recuperas esos puntos de golpe. Tienes tantos dados de golpe como tu nivel.\n**Descanso largo** (al menos 8 horas, durmiendo casi todo): recuperas toda la vida, tus espacios de conjuro y dados de golpe gastados: hasta la mitad de los que tienes en total (como mínimo, 1)." },
      { tipo: "regla", texto: "Solo puedes hacer un descanso largo cada 24 horas, y necesitas tener al menos 1 punto de golpe al empezarlo." },
      {
        tipo: "pruebalo", formula: "1d10+2", etiqueta: "Gastar un dado de golpe (d10)",
        explicar: (r) => `Recuperas ${r.total} puntos de golpe: el d10 de un guerrero más +2 de Constitución. Un vendaje, algo de pan y como nuevo… casi.`,
      },
      {
        tipo: "pregunta", pregunta: "¿Qué te da un descanso largo que no te da uno corto?",
        opciones: ["Tirar dados de golpe", "Recuperar toda la vida y los espacios de conjuro", "Subir de nivel"],
        correcta: 1,
        porque: "En el corto te curas gastando dados de golpe; el largo te deja con la vida al máximo y la magia recargada.",
      },
      {
        tipo: "tuPersonaje",
        texto: (pj) => {
          const c = clase(pj.class);
          const usados = Number((pj.details as { dados_golpe_usados?: number } | null)?.dados_golpe_usados ?? 0);
          const dado = c?.dadoGolpe ?? 8;
          return `${pj.name} tiene ${Math.max(0, pj.level - usados)} de ${pj.level} dados de golpe (d${dado}). Cada uno cura 1d${dado} ${conSigno(modificador(pj.abilities.con ?? 10))}.`;
        },
      },
      { tipo: "enApp", texto: "En la pestaña Combate, la tarjeta Descansos tiene los botones «Descanso corto» (para gastar dados de golpe) y «Descanso largo» (lo recupera todo por ti).", href: "/como-jugar#combate" },
    ],
  },
  {
    id: "magia-5",
    titulo: "Subir de nivel",
    minutos: 4,
    bloques: [
      { tipo: "texto", texto: "Con cada aventura tu personaje mejora. El DM decide cuándo suben de nivel, de una de estas dos formas:" },
      { tipo: "texto", texto: "**Por experiencia (XP):** el DM reparte puntos al vencer peligros o cumplir misiones. Con 300 XP llegas a nivel 2, con 900 a nivel 3 y con 2700 a nivel 4.\n**Por hitos:** el DM los sube de nivel al completar partes importantes de la historia, sin contar puntos." },
      { tipo: "regla", texto: "Al subir de nivel ganas puntos de golpe (tiras tu dado de golpe o tomas el promedio, más tu Constitución) y novedades de tu clase. En los niveles 5, 9, 13 y 17 sube también tu bono de competencia." },
      {
        tipo: "pregunta", pregunta: "Tu personaje de nivel 1 tiene 250 XP y el DM le da 100 más. ¿Qué pasa?",
        opciones: ["Nada, le faltan puntos", "Sube a nivel 2", "Sube a nivel 3"],
        correcta: 1,
        porque: "250 + 100 = 350, que pasa de 300: nivel 2. Para el 3 harían falta 900.",
      },
      {
        tipo: "pruebalo", formula: "1d8+1", etiqueta: "Vida al subir (d8)",
        explicar: (r) => `Ganas ${r.total} puntos de golpe máximos (d8 + 1 de Constitución). Si prefieres no arriesgar, el promedio de un d8 es 5: con Constitución, 6.`,
      },
      {
        tipo: "tuPersonaje",
        texto: (pj) => pj.level >= 20
          ? `${pj.name} ya está en el nivel 20, ¡el máximo!`
          : `${pj.name} es de nivel ${pj.level}. Por experiencia, el nivel ${pj.level + 1} llega con ${XP_POR_NIVEL[pj.level].toLocaleString("es")} XP.`,
      },
      { tipo: "enApp", texto: "Solo el DM sube niveles, desde su panel de la sala. Cuando lo haga, tu hoja abrirá sola una guía paso a paso: vida nueva, bono de competencia y novedades de tu clase.", href: "/como-jugar#sala" },
    ],
  },
];
