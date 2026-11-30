// Capítulo 4 "Combate": iniciativa, el turno, las acciones, atacar, caer a 0 PG y las
// condiciones. Reglas revisadas contra el SRD 5.1 (CC BY 4.0).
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
      { tipo: "texto", texto: "El DM tira por los monstruos (a veces una sola tirada para todo un grupo de monstruos iguales). Si hay empate entre jugadores, deciden ustedes quién va antes; si es con un monstruo, decide el DM. Cuando todos han actuado, termina la ronda (unos 6 segundos de acción) y empieza otra, en el mismo orden." },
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
      { tipo: "enApp", texto: "En una sala, cuando el DM diga «¡tiren iniciativa!», toca el botón de Iniciativa: el orden se forma solo, todos lo ven y la app te avisa (y vibra) cuando es tu turno. En tu hoja, el cuadro «Iniciativa» también la tira.", href: "/como-jugar#combate" },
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
  {
    id: "combate-4",
    titulo: "Atacar y hacer daño",
    minutos: 5,
    bloques: [
      { tipo: "texto", texto: "Atacar tiene dos tiradas: primero ves si aciertas y, si aciertas, cuánto daño haces." },
      { tipo: "regla", texto: "Ataque = d20 + modificador + competencia (si dominas el arma). Si iguala o supera la CA del enemigo, aciertas. Daño = el dado del arma + el mismo modificador (aquí no se suma competencia)." },
      { tipo: "texto", texto: "Con armas cuerpo a cuerpo usas Fuerza; con armas a distancia, como arcos y ballestas, Destreza. Las armas sutiles, como la daga o el estoque, te dejan elegir." },
      {
        tipo: "pruebalo", formula: "1d20+5", etiqueta: "Espadazo al goblin (CA 15)",
        explicar: (r) => r.nat === 20 ? "¡20 natural! Impacto crítico: en el daño tirarás el doble de dados."
          : r.nat === 1 ? "1 natural: fallo seguro. La espada se clava en la mesa de la taberna."
          : r.total >= 15 ? `Total ${r.total}: supera la CA 15. ¡Le das! Ahora, el daño.`
          : `Total ${r.total}: no llega a la CA 15. El goblin se agacha a tiempo.`,
      },
      {
        tipo: "pruebalo", formula: "1d8+3", etiqueta: "Daño de espada larga",
        explicar: (r) => `${r.total} de daño. El goblin tenía 7 puntos de golpe: ${r.total >= 7 ? "¡cae derrotado!" : `le quedan ${7 - r.total}. Sigue en pie… de momento.`}`,
      },
      { tipo: "texto", texto: "En un crítico tiras el doble de dados de daño, pero el modificador se suma una sola vez: con una espada larga, 2d8 + 3 en lugar de 1d8 + 3." },
      {
        tipo: "pruebalo", formula: "2d8+3", etiqueta: "Daño crítico",
        explicar: (r) => `¡${r.total} de daño! Con el doble de dados, un crítico casi siempre tumba a un goblin.`,
      },
      {
        tipo: "tuPersonaje",
        texto: (pj) => {
          const armas = Array.isArray(pj.attacks) ? pj.attacks : [];
          return armas.length
            ? `${pj.name} tiene ${armas.length === 1 ? "un ataque preparado" : `${armas.length} ataques preparados`}: ${armas.map((a) => a.nombre).join(", ")}.`
            : `${pj.name} todavía no tiene armas en su hoja: añádelas en la pestaña Combate con «+ Añadir».`;
        },
      },
      { tipo: "enApp", texto: "En la pestaña Combate, cada arma tiene dos botones: Atacar (d20) y Daño. Si sacas un 20 natural, el botón de daño cambia a «¡Daño crítico!» y dobla los dados por ti.", href: "/como-jugar#combate" },
    ],
  },
  {
    id: "combate-5",
    titulo: "Caer a 0 y salvar el pellejo",
    minutos: 5,
    bloques: [
      { tipo: "texto", texto: "Si tus puntos de golpe llegan a 0, caes inconsciente. No es el final: empieza una cuenta atrás muy emocionante." },
      { tipo: "regla", texto: "Al empezar cada uno de tus turnos tiras una salvación contra muerte: 1d20 sin sumar nada. Con 10 o más, un éxito; con menos, un fallo. 3 éxitos y te estabilizas; 3 fallos y mueres." },
      { tipo: "texto", texto: "Dos tiradas especiales: un **1 natural** cuenta como dos fallos, y con un **20 natural** recuperas 1 punto de golpe y te despiertas. Si te hacen daño mientras estás a 0, sumas un fallo (dos si es un crítico)." },
      { tipo: "texto", texto: "Tus compañeros pueden salvarte: cualquier curación te despierta, y alguien a tu lado puede estabilizarte con una prueba de Sabiduría (Medicina) de CD 10." },
      {
        tipo: "pruebalo", formula: "1d20", etiqueta: "Salvación contra muerte",
        explicar: (r) => r.nat === 20 ? "¡20 natural! Recuperas 1 punto de golpe y abres los ojos. ¡De vuelta a la pelea!"
          : r.nat === 1 ? "1 natural: cuenta como DOS fallos. ¡Que alguien te cure ya!"
          : r.total >= 10 ? `${r.total}: un éxito. Uno más cerca de estabilizarte.`
          : `${r.total}: un fallo. Aguanta…`,
      },
      {
        tipo: "pregunta", pregunta: "Llevas 2 éxitos y 1 fallo en tus salvaciones contra muerte. Sacas un 14. ¿Qué pasa?",
        opciones: ["Te despiertas con 1 PG", "Te estabilizas: sigues inconsciente, pero ya no tiras más", "Sumas un fallo"],
        correcta: 1,
        porque: "14 es un éxito, y con 3 éxitos te estabilizas. Sigues a 0 PG e inconsciente, pero ya no corres peligro de morir. Solo el 20 natural te despierta.",
      },
      {
        tipo: "tuPersonaje",
        texto: (pj) => `${pj.name} tiene ${pj.hp_max} puntos de golpe como máximo. Si llegan a 0, empezará a tirar salvaciones contra muerte en sus turnos.`,
      },
      { tipo: "enApp", texto: "Cuando tu vida llega a 0, la pestaña Combate muestra las salvaciones contra muerte: marca cada éxito y cada fallo tocando sus casillas.", href: "/como-jugar#combate" },
    ],
  },
  {
    id: "combate-6",
    titulo: "Las condiciones",
    minutos: 4,
    bloques: [
      { tipo: "texto", texto: "Algunos golpes, venenos o hechizos te dejan una condición: un estado que cambia lo que puedes hacer hasta que se pasa. Estas son las que más verás:" },
      { tipo: "texto", texto: "**Derribado:** estás en el suelo. Te mueves arrastrándote, atacas con desventaja y levantarte cuesta la mitad de tu movimiento. Quien te ataca a tu lado tiene ventaja; desde lejos, desventaja.\n**Envenenado:** desventaja en ataques y pruebas de característica.\n**Asustado:** desventaja en pruebas y ataques mientras veas lo que te asusta, y no puedes acercarte a ello.\n**Agarrado:** tu velocidad es 0 hasta que te sueltes.\n**Cegado:** no ves; atacas con desventaja y te atacan con ventaja.\n**Inconsciente:** no te mueves ni te enteras de nada; es lo que pasa al caer a 0." },
      { tipo: "regla", texto: "Una condición dura hasta que el efecto que la causó dice que termina, o hasta que haces algo para quitártela (por ejemplo, levantarte del suelo)." },
      {
        tipo: "pregunta", pregunta: "Un ogro te tira al suelo de un empujón. En tu turno, ¿qué te cuesta levantarte?",
        opciones: ["Tu acción", "La mitad de tu movimiento", "Nada: es gratis"],
        correcta: 1,
        porque: "Levantarse de derribado gasta la mitad de tu velocidad. Con el resto puedes moverte y aún te queda la acción.",
      },
      {
        tipo: "pruebalo", formula: "1d20+3", etiqueta: "Ataque envenenado", modo: "desventaja",
        explicar: (r) => `Envenenado, atacas con desventaja: te quedas con el peor de los dos d20. Total ${r.total}${r.total >= 13 ? ": aun así aciertas (CA 13)." : ": fallas (CA 13). El veneno te nubla la vista."}`,
      },
      { tipo: "enApp", texto: "En la pestaña Combate, en «Condiciones», toca las que tengas para marcarlas: cada una explica qué hace. Si estás en una sala, el DM las ve en su mesa al momento.", href: "/como-jugar#combate" },
    ],
  },
];
