// Lógica del asistente de creación: el borrador del personaje y lo que se calcula a partir de él.
// Aquí no hay nada visual, para que las pantallas solo muestren y cambien el borrador.

import { dado } from "@/lib/dados";
import {
  ATRIBUTOS, COMPRA_PUNTOS, MATRIZ_ESTANDAR, TRASFONDOS,
  atributosFinales, clase as buscarClase, costePuntos, modificador, raza as buscarRaza, vidaInicial,
  type Atributos, type Clase, type ClaveAtributo, type ClaveHabilidad,
} from "@/lib/reglas";

export type Metodo = "matriz" | "puntos" | "tirar";
export type Tirada4d6 = { dados: number[]; total: number };

export type Borrador = {
  nombre: string;
  raza: string;
  /** Los +1 que reparte el Semielfo. */
  elegidosRaza: ClaveAtributo[];
  clase: string;
  metodo: Metodo;
  /** Los 6 números a repartir (matriz estándar o tiradas). */
  reserva: number[];
  /** Qué número de la reserva (por posición) va en cada atributo. */
  asignacion: Record<ClaveAtributo, number>;
  /** Valores comprados en la compra por puntos. */
  puntos: Atributos;
  tiradas: Tirada4d6[] | null;
  habilidadesClase: ClaveHabilidad[];
  /** Las 2 habilidades a elección del Semielfo. */
  habilidadesRaza: ClaveHabilidad[];
  /** "acolito", "otro" o "" (ninguno). */
  trasfondo: string;
  trasfondoTexto: string;
};

const CLAVES = ATRIBUTOS.map((a) => a.clave);
// Si la clase no dice nada, este orden da personajes resistentes y versátiles.
const ORDEN_GENERAL: ClaveAtributo[] = ["con", "dex", "wis", "str", "cha", "int"];

/** Reparte los números de mayor a menor empezando por los atributos importantes de la clase. */
export function asignacionRecomendada(reserva: number[], c?: Clase): Record<ClaveAtributo, number> {
  const prioridad = [...(c?.principales ?? []), ...ORDEN_GENERAL.filter((k) => !c?.principales.includes(k))];
  const indices = reserva.map((_, i) => i).sort((a, b) => reserva[b] - reserva[a]);
  const asignacion = {} as Record<ClaveAtributo, number>;
  prioridad.forEach((k, i) => { asignacion[k] = indices[i]; });
  return asignacion;
}

/** 4d6 quitando el menor. */
export function tirar4d6(): Tirada4d6 {
  const dados = [dado(6), dado(6), dado(6), dado(6)].sort((a, b) => b - a);
  return { dados, total: dados[0] + dados[1] + dados[2] };
}

export function borradorInicial(): Borrador {
  return {
    nombre: "", raza: "", elegidosRaza: [], clase: "",
    metodo: "matriz",
    reserva: [...MATRIZ_ESTANDAR],
    asignacion: asignacionRecomendada(MATRIZ_ESTANDAR),
    puntos: { str: 8, dex: 8, con: 8, int: 8, wis: 8, cha: 8 },
    tiradas: null,
    habilidadesClase: [], habilidadesRaza: [],
    trasfondo: "", trasfondoTexto: "",
  };
}

/** Atributos antes de bonos raciales. */
export function atributosBase(b: Borrador): Atributos {
  if (b.metodo === "puntos") return b.puntos;
  const base = {} as Atributos;
  for (const k of CLAVES) base[k] = b.reserva[b.asignacion[k]] ?? 8;
  return base;
}

/** Clase de armadura sin armadura, con las defensas especiales del SRD. */
function caSinArmadura(c: Clase | undefined, a: Atributos) {
  const des = modificador(a.dex);
  if (c?.clave === "barbaro") return 10 + des + modificador(a.con);
  if (c?.clave === "monje") return 10 + des + modificador(a.wis);
  return 10 + des;
}

/** Todo lo que se calcula solo a partir del borrador. */
export function calcular(b: Borrador) {
  const r = buscarRaza(b.raza);
  const sub = r?.subrazas[0]; // en el SRD cada raza tiene como mucho una subraza
  const c = buscarClase(b.clase);
  const t = TRASFONDOS.find((x) => x.clave === b.trasfondo);
  const base = atributosBase(b);
  const finales = atributosFinales(base, r, sub, b.elegidosRaza);
  const habilidadesFijas = [...new Set([...(r?.habilidades ?? []), ...(t?.habilidades ?? [])])];
  const habilidades = [...new Set([...habilidadesFijas, ...b.habilidadesRaza, ...b.habilidadesClase])];
  return {
    raza: r, subraza: sub, clase: c, trasfondo: t, base, finales,
    vida: c ? vidaInicial(c, finales.con, sub) : 0,
    ca: caSinArmadura(c, finales),
    velocidad: r?.velocidadM ?? 9,
    salvaciones: c?.salvaciones ?? [],
    habilidadesFijas, habilidades,
    puntosGastados: b.metodo === "puntos" ? costePuntos(b.puntos) : 0,
  };
}

export type Calculo = ReturnType<typeof calcular>;

/** Devuelve qué falta para pasar del paso indicado, o null si está completo. */
export function faltaEnPaso(paso: number, b: Borrador, k: Calculo): string | null {
  if (paso === 0) {
    if (!b.nombre.trim()) return "Escribe el nombre de tu personaje.";
    if (!k.raza) return "Elige una raza.";
    const n = k.raza.bonosElegibles?.cantidad ?? 0;
    if (b.elegidosRaza.length < n) return `Elige ${n} atributos para tus +1 de ${k.raza.nombre}.`;
  }
  if (paso === 1 && !k.clase) return "Elige una clase.";
  if (paso === 2) {
    if (b.metodo === "tirar" && !b.tiradas) return "Tira los dados para obtener tus números.";
    if (b.metodo === "puntos" && k.puntosGastados > COMPRA_PUNTOS.total) return "Gastaste más de 27 puntos.";
  }
  if (paso === 3 && k.clase) {
    const n = k.clase.habilidades.cantidad;
    if (b.habilidadesClase.length < n) return `Elige ${n - b.habilidadesClase.length} habilidad(es) más de tu clase.`;
    const nr = k.raza?.habilidadesElegibles ?? 0;
    if (b.habilidadesRaza.length < nr) return `Elige ${nr - b.habilidadesRaza.length} habilidad(es) más de tu raza.`;
  }
  return null;
}

/** La fila que se guarda en la tabla `characters`. */
export function filaPersonaje(b: Borrador, k: Calculo) {
  return {
    name: b.nombre.trim(),
    race: k.raza?.nombre ?? "",
    class: k.clase?.nombre ?? "",
    background: b.trasfondo === "otro" ? b.trasfondoTexto.trim() : (k.trasfondo?.nombre ?? ""),
    level: 1,
    abilities: k.finales,
    proficiencies: { saves: k.salvaciones, skills: k.habilidades },
    hp_max: k.vida,
    hp_current: k.vida,
    armor_class: k.ca,
    speed_m: k.velocidad,
    details: {
      raza: k.raza?.clave, subraza: k.subraza?.clave ?? null, clase: k.clase?.clave,
      trasfondo: k.trasfondo?.clave ?? null, metodo_atributos: b.metodo, atributos_base: k.base,
      nivel_visto: 1,
      emblema: "raza", // el sello de su raza (se puede cambiar en Editar)
    },
  };
}
