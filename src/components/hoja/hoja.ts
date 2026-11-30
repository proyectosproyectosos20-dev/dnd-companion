// Tipos y textos compartidos por las pestañas de la hoja de personaje.
import { HABILIDADES, bonoCompetencia, modificador, type ClaveAtributo } from "@/lib/reglas";
import type { Ataque } from "@/lib/combate";
import type { DatosConjuros } from "@/lib/conjuros";
import type { Monedas } from "@/lib/reglas";
import { aprende } from "@/lib/tutorial/enlaces";

export type Pj = {
  id: string; name: string; race: string; class: string; level: number;
  background: string; alignment: string;
  abilities: Record<string, number>;
  proficiencies: { saves: string[]; skills: string[] };
  hp_max: number; hp_current: number; hp_temp: number; armor_class: number; speed_m: number;
  personality: { traits?: string; ideals?: string; bonds?: string; flaws?: string } | null;
  equipment: string | null;
  coins: Partial<Monedas> | null;
  spells: DatosConjuros | null;
  /** Valores fijados a mano que reemplazan al cálculo automático: { "iniciativa": 5, "hab:sigilo": 7 }. */
  overrides: Record<string, number> | null;
  inspiration: boolean;
  attacks: Ataque[] | null;
  details: Detalles | null;
};

/** Estado de combate que se guarda dentro de details. */
export type EstadoCombate = {
  muerte?: { exitos: number; fallos: number };
  condiciones?: string[];
  agotamiento?: number;
};

export type Detalles = {
  color?: string; emblema?: string; notas?: string; combate?: EstadoCombate;
  /** Dados de golpe gastados (se recuperan la mitad con un descanso largo). */
  dados_golpe_usados?: number;
  /** Último nivel cuya guía de subida ya repasó el jugador. */
  nivel_visto?: number;
} & Record<string, unknown>;

export const COLUMNAS_PJ =
  "id, name, race, class, level, background, alignment, abilities, proficiencies, hp_max, hp_current, hp_temp, armor_class, speed_m, inspiration, attacks, personality, equipment, coins, spells, overrides, details";

/** Lo que cada pestaña recibe: el personaje, cómo guardarlo y cómo tirar. */
export type PropsPestana = {
  pj: Pj;
  /** Guarda en la base de datos; devuelve true si salió bien. */
  guardar: (campos: Partial<Pj>) => Promise<boolean>;
  /** Tira 1d20 + bono (con ventaja/desventaja) y devuelve el dado natural usado. */
  tirar: (etiqueta: string, bono: number) => number;
  /** Tira una fórmula de dados ("1d8+3"); con crítico dobla los dados. Devuelve el total (o null si no se entiende). */
  tirarDados: (etiqueta: string, formula: string, critico?: boolean) => number | null;
};

/**
 * Cálculos que usan varias pestañas. Si hay un ajuste manual (overrides), gana al automático.
 * Claves de ajuste: "competencia", "iniciativa", "pasiva", "salv:str", "hab:sigilo", "cd_conjuros", "ataque_conjuros".
 */
export function calculos(pj: Pj) {
  const o = pj.overrides ?? {};
  const manual = (clave: string) => typeof o[clave] === "number";
  const valor = (clave: string, auto: number) => (manual(clave) ? o[clave] : auto);

  const profAuto = bonoCompetencia(pj.level);
  const prof = valor("competencia", profAuto);
  const mod = (k: string) => modificador(pj.abilities[k] ?? 10);
  const salvacionAuto = (k: string) => mod(k) + (pj.proficiencies.saves.includes(k) ? prof : 0);
  const salvacion = (k: string) => valor(`salv:${k}`, salvacionAuto(k));
  const habilidadAuto = (h: { clave: string; attr: string }) => mod(h.attr) + (pj.proficiencies.skills.includes(h.clave) ? prof : 0);
  const habilidad = (h: { clave: string; attr: string }) => valor(`hab:${h.clave}`, habilidadAuto(h));
  const pasivaAuto = 10 + habilidad(HABILIDADES.find((h) => h.clave === "percepcion")!);
  const iniciativaAuto = mod("dex");
  return {
    prof, profAuto, mod, manual, valor,
    salvacion, salvacionAuto, habilidad, habilidadAuto,
    iniciativa: valor("iniciativa", iniciativaAuto), iniciativaAuto,
    percepcionPasiva: valor("pasiva", pasivaAuto), pasivaAuto,
  };
}

/** Prepara el ajuste manual que se ofrece en la ayuda al mantener pulsado. */
export function ajuste(pj: Pj, guardar: PropsPestana["guardar"], clave: string, calculado: number, conSigno = true) {
  const o = pj.overrides ?? {};
  return {
    calculado,
    actual: typeof o[clave] === "number" ? o[clave] : undefined,
    conSigno,
    guardar: (v: number | null) => {
      const nuevos = { ...o };
      if (v === null) delete nuevos[clave];
      else nuevos[clave] = v;
      return guardar({ overrides: nuevos });
    },
  };
}

// Explicaciones cortas que salen al mantener pulsado.
export const AYUDA = {
  ca: { titulo: "Clase de armadura (CA)", texto: "Lo difícil que es golpearte. Un ataque te acierta si su tirada iguala o supera tu CA.", aprende: aprende("ca") },
  iniciativa: { titulo: "Iniciativa", texto: "Al empezar un combate todos tiran iniciativa: quien saca más actúa primero. Toca para tirarla.", aprende: aprende("iniciativa") },
  competencia: { titulo: "Bono de competencia", texto: "Lo que sumas a todo lo que se te da bien (habilidades y salvaciones marcadas con rombo, armas que dominas). Sube con el nivel.", aprende: aprende("competencia") },
  pasiva: { titulo: "Percepción pasiva", texto: "Lo que notas sin buscar activamente. El DM la usa para saber si ves una trampa o a alguien escondido.", aprende: aprende("habilidades") },
  velocidad: { titulo: "Velocidad", texto: "Cuántos metros puedes moverte en tu turno durante un combate.", aprende: aprende("velocidad") },
  vida: { titulo: "Puntos de golpe", texto: "Tu vida. Bajan al recibir daño; si llegas a 0 caes inconsciente. Se recuperan curándote o descansando.", aprende: aprende("vida") },
  rombo: { titulo: "Competencia", texto: "El rombo relleno significa que eres competente: sumas tu bono de competencia a esa tirada. Toca el rombo para marcarlo o desmarcarlo.", aprende: aprende("competencia") },
};

export const ayudaSalvacion = (nombre: string) => ({
  titulo: `Salvación de ${nombre}`,
  texto: `Tirada para resistir algo peligroso (un veneno, un conjuro, una trampa) usando tu ${nombre}. El DM te dirá cuándo hacerla.`,
  aprende: aprende("salvaciones"),
});

export const ayudaAtributo = (a: { nombre: string; descripcion: string }) => ({
  titulo: a.nombre,
  texto: `${a.descripcion} Toca la piedra para hacer una prueba de ${a.nombre}. El número grande es lo que sumas al d20; el pequeño es tu puntuación, que puedes cambiar aquí abajo.`,
  aprende: aprende("atributos"),
});

export type { ClaveAtributo };
