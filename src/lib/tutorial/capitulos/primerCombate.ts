// Capítulo 6 "Tu primer combate": preparación y el combate de práctica contra un orco del SRD 5.1.
import { calculos } from "@/components/hoja/hoja";
import { texto as conSigno } from "@/lib/reglas";
import type { Ataque } from "@/lib/combate";
import type { Leccion } from "../tipos";

export const LECCIONES_PRIMER_COMBATE: Leccion[] = [
  {
    id: "primer-combate-1",
    titulo: "Preparados para luchar",
    minutos: 3,
    bloques: [
      { tipo: "texto", texto: "Ha llegado el momento de juntarlo todo. En la siguiente lección te enfrentas a un orco: un guerrero fuerte, con una gran hacha y pocas ganas de hablar." },
      { tipo: "texto", texto: "Esto es lo que vas a practicar:\n**Iniciativa:** quién actúa primero.\n**Atacar:** d20 + tu bono contra la CA del orco (13) y, si aciertas, el daño.\n**Esquivar:** si prefieres defenderte, el orco te atacará con desventaja.\n**Recibir daño:** su hacha pega fuerte (1d12 + 3). Si llegas a 0, tirarás salvaciones contra muerte." },
      { tipo: "regla", texto: "Es una práctica: tu hoja no cambia y nadie muere. Si caes, alguien vendrá a ayudarte." },
      {
        tipo: "pregunta", pregunta: "El orco tiene CA 13. Atacas con +5 y el dado marca 8. ¿Le das?",
        opciones: ["Sí: 8 + 5 = 13 iguala su CA", "No: hay que superar 13", "Depende de lo que diga el orco"],
        correcta: 0,
        porque: "Igualar la CA ya es acertar. Ahora tocaría tirar el daño.",
      },
      {
        tipo: "tuPersonaje",
        texto: (pj) => {
          const c = calculos(pj);
          const arma = (Array.isArray(pj.attacks) ? pj.attacks : [])[0] as Ataque | undefined;
          return `${pj.name} entrará con ${pj.hp_max} PG, CA ${pj.armor_class} e iniciativa ${conSigno(c.iniciativa)}. ${arma ? `Atacará con su ${arma.nombre.toLowerCase()}.` : "Como no tiene armas en la hoja, luchará a puñetazos: añade una en la pestaña Combate si quieres."}`;
        },
      },
      { tipo: "enApp", texto: "En una partida real, esto lo harías desde la pestaña Combate de tu hoja: Atacar y Daño en cada arma, y tu vida arriba para apuntar el daño que recibes.", href: "/como-jugar#combate" },
    ],
  },
  {
    id: "primer-combate-2",
    titulo: "¡El orco ataca!",
    minutos: 6,
    bloques: [
      { tipo: "texto", texto: "Elige tu héroe: uno de tus personajes o el guerrero de práctica. Después sigue los botones: la app tira por el orco y te explica cada tirada. ¡Suerte!" },
      { tipo: "encuentro" },
      { tipo: "enApp", texto: "¿Listo para jugar de verdad? Crea tu personaje (o usa «Jugar rápido» sin cuenta) y pídele a tu DM el código de su sala.", href: "/rapido" },
    ],
  },
];
