// Capítulo 1 "La mesa": qué es un juego de rol, quién hace qué y cómo se juega en Dicehall.
// Texto propio y sencillo; las ideas de juego vienen del SRD 5.1 (CC BY 4.0).
import type { Leccion } from "../tipos";

export const LECCIONES_MESA: Leccion[] = [
  {
    id: "mesa-1",
    titulo: "Qué es un juego de rol",
    minutos: 3,
    bloques: [
      { tipo: "texto", texto: "Imagina una película en la que tú decides qué hace el protagonista. Eso es un juego de rol: un grupo de amigos cuenta una historia juntos y cada uno controla a un héroe inventado, su personaje." },
      { tipo: "texto", texto: "No hay tablero ni casillas. La aventura pasa en la imaginación de todos: alguien describe una cueva oscura y tú dices si entras con una antorcha o prefieres esperar fuera." },
      {
        tipo: "ejemplo", titulo: "En la taberna del Grifo Cojo",
        texto: "Una anciana deja caer un mapa arrugado sobre vuestra mesa y sale corriendo. Lía, la elfa, lo recoge. Bruno, el enano, pide otra jarra. Y tú… ¿la sigues?",
      },
      { tipo: "regla", texto: "En un juego de rol nadie gana ni pierde: el objetivo es que la historia sea divertida para toda la mesa." },
      {
        tipo: "pregunta", pregunta: "¿Cuándo se «gana» una partida de rol?",
        opciones: ["Cuando tu personaje es el más fuerte", "Cuando el grupo se lo pasa bien contando la historia", "Cuando derrotas al que dirige"],
        correcta: 1,
        porque: "Aquí todos juegan en el mismo equipo. Si la historia fue emocionante y os reísteis, ganasteis todos.",
      },
      { tipo: "enApp", texto: "En Dicehall cada jugador lleva la hoja de su personaje en su propio dispositivo. Puedes crear una sin cuenta en «Jugar rápido».", href: "/rapido" },
    ],
  },
  {
    id: "mesa-2",
    titulo: "El DM y los jugadores",
    minutos: 4,
    bloques: [
      { tipo: "texto", texto: "En la mesa hay dos papeles. Uno de vosotros es el DM (Dungeon Master, el «director de juego»). Los demás sois los jugadores." },
      { tipo: "texto", texto: "El DM prepara la aventura, describe los lugares e interpreta a todos los demás: el tabernero, el dragón, el guardia gruñón. También conoce las reglas y decide qué pasa cuando hay dudas." },
      { tipo: "texto", texto: "Cada jugador controla solo a su personaje: qué dice, qué hace y qué siente. No puedes decidir lo que hacen los demás, ni lo que pasa en el mundo." },
      {
        tipo: "ejemplo", titulo: "La puerta de la ciudad",
        texto: "DM: «Un guardia cruza la lanza delante de vosotros: ¡nadie entra después del anochecer!». Lía: «Le enseño la carta con el sello del alcalde». DM, con voz de guardia: «Mmm… pasad, pero sin armar jaleo».",
      },
      { tipo: "regla", texto: "El DM describe el mundo y lo que pasa en él; tú decides solo lo que hace tu personaje." },
      {
        tipo: "pregunta", pregunta: "¿Quién decide lo que contesta el guardia de la puerta?",
        opciones: ["Tú", "El DM", "Los dados"],
        correcta: 1,
        porque: "El guardia es un personaje no jugador (PNJ). A todos los PNJ los interpreta el DM.",
      },
      { tipo: "texto", texto: "Ojo: el DM no es tu enemigo. Pone retos, sí, pero lo que quiere es que el grupo viva una gran aventura." },
      { tipo: "enApp", texto: "En una sala de Dicehall, el DM tiene paneles solo para él: ve la vida de todos, da experiencia, lleva la iniciativa y escribe las notas de la sesión.", href: "/como-jugar#sala" },
    ],
  },
  {
    id: "mesa-3",
    titulo: "Cómo fluye una partida",
    minutos: 4,
    bloques: [
      { tipo: "texto", texto: "Una partida es una conversación que se repite una y otra vez, con tres pasos:" },
      { tipo: "regla", texto: "1. El DM describe lo que ves. 2. Tú dices qué hace tu personaje. 3. El DM cuenta qué pasa… y si no está claro, pide una tirada de dados." },
      { tipo: "texto", texto: "Los dados solo salen cuando el resultado es dudoso y fallar tendría consecuencias. Abrir una puerta normal no necesita tirada. Forzar una puerta atrancada mientras los orcos se acercan, sí." },
      {
        tipo: "ejemplo", titulo: "La puerta atrancada",
        texto: "DM: «Oís pasos detrás. La puerta está atrancada». Tú: «¡Le doy un empujón con el hombro!». DM: «Tira una prueba de Fuerza». Tiras… y el DM narra lo que pasa según el número.",
      },
      {
        tipo: "pruebalo", formula: "1d20+2", etiqueta: "Forzar la puerta",
        explicar: (r) => r.total >= 10
          ? `Total ${r.total}. El DM había pensado que hacía falta un 10: la puerta cede con un crujido. ¡Adentro!`
          : `Total ${r.total}. Hacía falta un 10: la puerta aguanta. Toca pensar otra idea… ¿y esa ventana?`,
      },
      { tipo: "texto", texto: "Fallar no es el final: la historia sigue por otro camino. A veces los fallos dan las mejores anécdotas." },
      { tipo: "enApp", texto: "Cuando el DM pida una tirada, en tu hoja toca la piedra o la habilidad que te diga: la app tira el d20 y suma tu bono por ti.", href: "/como-jugar#tirar" },
    ],
  },
  {
    id: "mesa-4",
    titulo: "Jugar en Dicehall",
    minutos: 4,
    bloques: [
      { tipo: "texto", texto: "Con Dicehall podéis jugar de dos formas:" },
      { tipo: "texto", texto: "En persona: todos alrededor de la misma mesa, cada uno con su hoja en el celular o la tableta. La app tira los dados y hace las cuentas." },
      { tipo: "texto", texto: "A distancia: habláis por Discord y usáis una sala de Dicehall para que todos vean las tiradas al momento." },
      {
        tipo: "ejemplo", titulo: "Viernes de partida",
        texto: "Ana hace de DM en casa de Luis. Marco está de viaje, pero se conecta por Discord. Ana crea una sala y les pasa el código: cuando Marco tira, su resultado aparece en la pantalla de todos.",
      },
      { tipo: "regla", texto: "Para entrar en una sala solo necesitas su código de 6 letras. Lo que tires con esa sala elegida lo ve todo el grupo; una tirada secreta solo la ven el DM y quien la tira." },
      {
        tipo: "pregunta", pregunta: "Tu amiga creó una sala. ¿Qué necesitas para entrar?",
        opciones: ["Su contraseña", "El código de 6 letras de la sala", "Estar en la misma casa"],
        correcta: 1,
        porque: "El DM comparte el código y cualquiera con cuenta puede entrar desde Salas, esté donde esté.",
      },
      { tipo: "enApp", texto: "Ve a Salas, escribe el código, toca «Entrar a la sala» y elige tu personaje. Desde ese momento, tus tiradas se ven en la sala.", href: "/salas" },
    ],
  },
];
