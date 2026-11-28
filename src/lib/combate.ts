// Datos de combate del SRD 5.1 en español: armas y condiciones.
import type { ClaveAtributo } from "./reglas";

// ===================================================================
// Armas
// ===================================================================

export type Arma = {
  nombre: string;
  dano: string;
  tipo: "contundente" | "cortante" | "perforante";
  categoria: "sencilla" | "marcial";
  distancia?: boolean;
  /** Sutil: usa Fuerza o Destreza, la que sea mejor. */
  sutil?: boolean;
  /** Daño si se usa con dos manos. */
  versatil?: string;
  propiedades?: string;
};

export const ARMAS: Arma[] = [
  // Sencillas cuerpo a cuerpo
  { nombre: "Bastón", dano: "1d6", tipo: "contundente", categoria: "sencilla", versatil: "1d8" },
  { nombre: "Clava", dano: "1d4", tipo: "contundente", categoria: "sencilla", propiedades: "ligera" },
  { nombre: "Daga", dano: "1d4", tipo: "perforante", categoria: "sencilla", sutil: true, propiedades: "ligera, arrojadiza" },
  { nombre: "Gran clava", dano: "1d8", tipo: "contundente", categoria: "sencilla", propiedades: "a dos manos" },
  { nombre: "Hacha de mano", dano: "1d6", tipo: "cortante", categoria: "sencilla", propiedades: "ligera, arrojadiza" },
  { nombre: "Hoz", dano: "1d4", tipo: "cortante", categoria: "sencilla", propiedades: "ligera" },
  { nombre: "Jabalina", dano: "1d6", tipo: "perforante", categoria: "sencilla", propiedades: "arrojadiza" },
  { nombre: "Lanza", dano: "1d6", tipo: "perforante", categoria: "sencilla", versatil: "1d8", propiedades: "arrojadiza" },
  { nombre: "Martillo ligero", dano: "1d4", tipo: "contundente", categoria: "sencilla", propiedades: "ligera, arrojadiza" },
  { nombre: "Maza", dano: "1d6", tipo: "contundente", categoria: "sencilla" },
  // Sencillas a distancia
  { nombre: "Arco corto", dano: "1d6", tipo: "perforante", categoria: "sencilla", distancia: true, propiedades: "a dos manos" },
  { nombre: "Ballesta ligera", dano: "1d8", tipo: "perforante", categoria: "sencilla", distancia: true, propiedades: "a dos manos, recarga" },
  { nombre: "Dardo", dano: "1d4", tipo: "perforante", categoria: "sencilla", distancia: true, sutil: true },
  { nombre: "Honda", dano: "1d4", tipo: "contundente", categoria: "sencilla", distancia: true },
  // Marciales cuerpo a cuerpo
  { nombre: "Alabarda", dano: "1d10", tipo: "cortante", categoria: "marcial", propiedades: "pesada, alcance, a dos manos" },
  { nombre: "Cimitarra", dano: "1d6", tipo: "cortante", categoria: "marcial", sutil: true, propiedades: "ligera" },
  { nombre: "Espada corta", dano: "1d6", tipo: "perforante", categoria: "marcial", sutil: true, propiedades: "ligera" },
  { nombre: "Espada larga", dano: "1d8", tipo: "cortante", categoria: "marcial", versatil: "1d10" },
  { nombre: "Espadón", dano: "2d6", tipo: "cortante", categoria: "marcial", propiedades: "pesada, a dos manos" },
  { nombre: "Estoque", dano: "1d8", tipo: "perforante", categoria: "marcial", sutil: true },
  { nombre: "Gran hacha", dano: "1d12", tipo: "cortante", categoria: "marcial", propiedades: "pesada, a dos manos" },
  { nombre: "Gran mazo", dano: "2d6", tipo: "contundente", categoria: "marcial", propiedades: "pesada, a dos manos" },
  { nombre: "Guja", dano: "1d10", tipo: "cortante", categoria: "marcial", propiedades: "pesada, alcance, a dos manos" },
  { nombre: "Hacha de batalla", dano: "1d8", tipo: "cortante", categoria: "marcial", versatil: "1d10" },
  { nombre: "Lucero del alba", dano: "1d8", tipo: "perforante", categoria: "marcial" },
  { nombre: "Látigo", dano: "1d4", tipo: "cortante", categoria: "marcial", sutil: true, propiedades: "alcance" },
  { nombre: "Martillo de guerra", dano: "1d8", tipo: "contundente", categoria: "marcial", versatil: "1d10" },
  { nombre: "Mayal", dano: "1d8", tipo: "contundente", categoria: "marcial" },
  { nombre: "Pica de guerra", dano: "1d8", tipo: "perforante", categoria: "marcial" },
  { nombre: "Tridente", dano: "1d6", tipo: "perforante", categoria: "marcial", versatil: "1d8", propiedades: "arrojadiza" },
  // Marciales a distancia
  { nombre: "Arco largo", dano: "1d8", tipo: "perforante", categoria: "marcial", distancia: true, propiedades: "pesada, a dos manos" },
  { nombre: "Ballesta de mano", dano: "1d6", tipo: "perforante", categoria: "marcial", distancia: true, propiedades: "ligera, recarga" },
  { nombre: "Ballesta pesada", dano: "1d10", tipo: "perforante", categoria: "marcial", distancia: true, propiedades: "pesada, a dos manos, recarga" },
];

// ===================================================================
// Ataques del personaje (se guardan en characters.attacks)
// ===================================================================

export type Ataque = {
  id: string;
  nombre: string;
  /** "mejor" = sutil: usa Fuerza o Destreza, la más alta. */
  atributo: ClaveAtributo | "mejor";
  competente: boolean;
  /** Fórmula del daño sin el modificador, por ejemplo "1d8" o "2d6". */
  dano: string;
  tipo: string;
  /** Bonificador mágico (+1, +2…): se suma al ataque y al daño. */
  extra: number;
  notas?: string;
};

export function ataqueDesdeArma(a: Arma): Omit<Ataque, "id"> {
  return {
    nombre: a.nombre,
    atributo: a.sutil ? "mejor" : a.distancia ? "dex" : "str",
    competente: true,
    dano: a.dano,
    tipo: a.tipo,
    extra: 0,
    notas: [a.versatil && `A dos manos: ${a.versatil}`, a.propiedades].filter(Boolean).join(" · ") || undefined,
  };
}

// ===================================================================
// Condiciones (SRD)
// ===================================================================

export const CONDICIONES = [
  { clave: "agarrado", nombre: "Agarrado", texto: "Tu velocidad es 0 hasta que te sueltes." },
  { clave: "asustado", nombre: "Asustado", texto: "Desventaja en pruebas y ataques mientras veas lo que te asusta, y no puedes acercarte a ello." },
  { clave: "aturdido", nombre: "Aturdido", texto: "No puedes actuar ni moverte y apenas hablas. Fallas salvaciones de Fuerza y Destreza; te atacan con ventaja." },
  { clave: "cegado", nombre: "Cegado", texto: "No ves. Fallas pruebas que necesiten la vista; tus ataques tienen desventaja y los que te hacen, ventaja." },
  { clave: "derribado", nombre: "Derribado", texto: "Estás en el suelo: solo puedes arrastrarte. Desventaja al atacar; levantarte gasta la mitad de tu movimiento." },
  { clave: "ensordecido", nombre: "Ensordecido", texto: "No oyes. Fallas pruebas que necesiten el oído." },
  { clave: "envenenado", nombre: "Envenenado", texto: "Desventaja en tiradas de ataque y pruebas de característica." },
  { clave: "hechizado", nombre: "Hechizado", texto: "No puedes atacar a quien te hechizó, y tiene ventaja al relacionarse contigo." },
  { clave: "incapacitado", nombre: "Incapacitado", texto: "No puedes realizar acciones ni reacciones." },
  { clave: "inconsciente", nombre: "Inconsciente", texto: "No te mueves ni percibes nada. Sueltas lo que llevas y caes derribado. Fallas salvaciones de Fuerza y Destreza." },
  { clave: "invisible", nombre: "Invisible", texto: "Nadie te ve sin magia. Tus ataques tienen ventaja y los que te hacen, desventaja." },
  { clave: "paralizado", nombre: "Paralizado", texto: "No puedes moverte ni actuar. Los ataques cuerpo a cuerpo que te aciertan son críticos." },
  { clave: "petrificado", nombre: "Petrificado", texto: "Te conviertes en piedra: no puedes moverte ni actuar y resistes todo el daño." },
  { clave: "apresado", nombre: "Apresado", texto: "Velocidad 0. Desventaja al atacar y en salvaciones de Destreza; te atacan con ventaja." },
];

export const AGOTAMIENTO = [
  "Sin agotamiento",
  "Desventaja en pruebas de característica",
  "Velocidad a la mitad",
  "Desventaja en ataques y salvaciones",
  "Puntos de golpe máximos a la mitad",
  "Velocidad 0",
  "Muerte",
];
