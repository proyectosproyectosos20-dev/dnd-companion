// Capítulo 4 "Combate": iniciativa, el turno y las acciones (T5.2). T5.3 añade ataques,
// daño, caer a 0 y condiciones. Reglas revisadas contra el SRD 5.1 (CC BY 4.0).
import { calculos } from "@/components/hoja/hoja";
import { texto as conSigno } from "@/lib/reglas";
import type { Leccion } from "../tipos";

export const LECCIONES_COMBATE: Leccion[] = [
  {
    id: "combate-1",
    titulo: "Iniciativa y turnos",
    minutos: 4,
    bloques: [
      { tipo: "texto", texto: "Cuando empieza una pelea, la partida cambia de ritmo: ya no habla quien quiere, sino que cada uno actúa en su turno. Para saber el orden, todos tiran iniciativa." },
      { tipo: "regla", texto: "Iniciativa = d20 + tu modificador de Destreza. Se actúa de mayor a menor total, y ese orden se mantiene toda la pelea." },
      { tipo: "texto", texto: "El DM tira por los monstruos (a veces una sola vez por todo un grupo igual). Si hay empate entre jugadores, decidís vosotros quién va antes; si es con un monstruo, decide el DM. Cuando todos han actuado, termina la ronda (unos 6 segundos de acción) y empieza otra, en el mismo orden." },
      {
        tipo: "pruebalo", formula: "1d20+2", etiqueta: "Iniciativa",
        explicar: (r) => r.total > 12 ? `Total ${r.total}. El goblin sacó 12: ¡actúas tú primero!`
          : r.total === 12 ? `Total 12, igual que el goblin: empate. Con un monstruo, el DM decide quién va antes.`
          : `Total ${r.total}. El goblin sacó 12: él actúa antes que tú. ¡Prepárate!`,
      },
      {
        tipo: "pregunta", pregunta: "Lía saca 17 de iniciativa, el orco 11 y Bruno 8. ¿Quién actúa segundo?",
        opciones: ["Bruno", "El orco", "Lía"],
        correcta: 1,
        porque: "Se ordena de mayor a menor: Lía (17), el orco (11) y Bruno (8). Y al terminar la ronda se vuelve a empezar por Lía.",
      },
      {
        tipo: "tuPersonaje",
        texto: (pj) => {
          const ini = calculos(pj).iniciativa;
          return `${pj.name} suma ${conSigno(ini)} a su iniciativa. ${ini >= 2 ? "Con esa Destreza, sueles actuar de los primeros." : ini <= 0 ? "No es de los más rápidos: le toca confiar en el dado." : "Ni muy rápido ni muy lento: el dado decidirá."}`;
        },
      },
      { tipo: "enApp", texto: "En una sala, cuando el DM diga «¡tirad iniciativa!», toca el botón de Iniciativa: el orden se forma solo, todos lo ven y la app te avisa (y vibra) cuando es tu turno. En tu hoja, el cuadro «Iniciativa» también la tira.", href: "/como-jugar#combate" },
    ],
  },
  {
    id: "combate-2",
    titulo: "Tu turno",
    minutos: 4,
    bloques: [
      { tipo: "texto", texto: "En tu turno puedes hacer varias cosas, en el orden que quieras:" },
      { tipo: "regla", texto: "Moverte hasta tu velocidad y hacer una acción. Una acción adicional solo si algo (un rasgo de clase o un conjuro) te la da. Y una reacción por ronda, incluso en el turno de otro." },
      { tipo: "texto", texto: "Puedes partir el movimiento: avanzar, atacar y seguir andando. También puedes hacer una cosa sencilla gratis, como abrir una puerta o desenvainar la espada mientras te mueves." },
      { tipo: "texto", texto: "La reacción es algo rápido que haces cuando pasa algo. La más común: el ataque de oportunidad. Si un enemigo que ves se aleja de tu alcance, puedes darle un golpe al vuelo." },
      {
        tipo: "ejemplo", titulo: "El turno de Bruno",
        texto: "Bruno (velocidad 7,5 m) avanza 4 m hasta el goblin, le ataca con su hacha y, como le sobran 3,5 m, retrocede detrás de una columna. Ojo: al alejarse, el goblin podría usar su reacción para atacarle.",
      },
      {
        tipo: "pregunta", pregunta: "Tu velocidad es 9 m. ¿Puedes moverte 4 m, atacar y moverte otros 5 m?",
        opciones: ["No: o te mueves o atacas", "Sí: el movimiento se puede partir", "Solo si tienes acción adicional"],
        correcta: 1,
        porque: "4 + 5 = 9 m, justo tu velocidad. Puedes repartirlo antes y después de tu acción.",
      },
      {
        tipo: "tuPersonaje",
        texto: (pj) => `${pj.name} puede moverse ${Number(pj.speed_m).toLocaleString("es")} m en cada turno, además de su acción.`,
      },
      { tipo: "enApp", texto: "En la sala, la Iniciativa marca de quién es el turno. Cuando sea el tuyo, abre la pestaña Combate de tu hoja: ahí están tus armas para atacar.", href: "/como-jugar#combate" },
    ],
  },
  {
    id: "combate-3",
    titulo: "Las acciones",
    minutos: 5,
    bloques: [
      { tipo: "texto", texto: "Tu acción del turno puede ser muchas cosas. Estas son las más usadas:" },
      { tipo: "texto", texto: "**Atacar:** un ataque con tu arma (o con los puños).\n**Correr:** te mueves otra vez tu velocidad.\n**Destrabarse:** este turno, alejarte no provoca ataques de oportunidad.\n**Esquivar:** hasta tu próximo turno, quien te ataque y puedas ver tiene desventaja, y tú tienes ventaja en salvaciones de Destreza.\n**Ayudar:** un aliado tiene ventaja en su próxima prueba o en su primer ataque.\n**Esconderse:** tiras Sigilo para que no te vean.\n**Preparar:** eliges qué harás y cuándo («si cruza la puerta, disparo») y lo haces con tu reacción." },
      { tipo: "regla", texto: "Tienes una sola acción por turno. Si no sabes qué hacer, Esquivar nunca es mala idea." },
      {
        tipo: "pregunta", pregunta: "Estás rodeado por dos orcos y quieres huir sin que te den un golpe al irte. ¿Qué acción usas?",
        opciones: ["Correr", "Destrabarse", "Esquivar"],
        correcta: 1,
        porque: "Destrabarse evita los ataques de oportunidad durante tu turno. Correr te llevaría más lejos, pero los orcos podrían atacarte al salir de su alcance.",
      },
      {
        tipo: "pruebalo", formula: "1d20+3", etiqueta: "Esconderse (Sigilo)",
        explicar: (r) => r.total >= 10
          ? `Total ${r.total}: te agachas tras unos barriles y el goblin, que no es muy observador, te pierde de vista.`
          : `Total ${r.total}: asoma tu codo por detrás de los barriles. El goblin señala: «¡Ahí!».`,
      },
      { tipo: "enApp", texto: "Para Esconderse, en tu hoja abre Destreza y toca Sigilo. Para Atacar, usa los botones de tu arma en la pestaña Combate.", href: "/como-jugar#combate" },
    ],
  },
];
