// Conjuros del SRD 5.1 en español: espacios por nivel, conjuros conocidos y un catálogo inicial.
import type { Clase, ClaveAtributo } from "./reglas";

// ===================================================================
// Espacios de conjuro
// ===================================================================

/** Lanzadores completos (bardo, clérigo, druida, hechicero, mago). Índice = nivel de personaje - 1. */
const COMPLETO: number[][] = [
  [2], [3], [4, 2], [4, 3], [4, 3, 2], [4, 3, 3], [4, 3, 3, 1], [4, 3, 3, 2], [4, 3, 3, 3, 1], [4, 3, 3, 3, 2],
  [4, 3, 3, 3, 2, 1], [4, 3, 3, 3, 2, 1], [4, 3, 3, 3, 2, 1, 1], [4, 3, 3, 3, 2, 1, 1], [4, 3, 3, 3, 2, 1, 1, 1],
  [4, 3, 3, 3, 2, 1, 1, 1], [4, 3, 3, 3, 2, 1, 1, 1, 1], [4, 3, 3, 3, 3, 1, 1, 1, 1], [4, 3, 3, 3, 3, 2, 1, 1, 1], [4, 3, 3, 3, 3, 2, 2, 1, 1],
];

/** Medios lanzadores (paladín, explorador): sin espacios a nivel 1. */
const MEDIO: number[][] = [
  [], [2], [3], [3], [4, 2], [4, 2], [4, 3], [4, 3], [4, 3, 2], [4, 3, 2],
  [4, 3, 3], [4, 3, 3], [4, 3, 3, 1], [4, 3, 3, 1], [4, 3, 3, 2], [4, 3, 3, 2], [4, 3, 3, 3, 1], [4, 3, 3, 3, 1], [4, 3, 3, 3, 2], [4, 3, 3, 3, 2],
];

/** Brujo: todos sus espacios son del mismo nivel y vuelven con un descanso corto. */
const PACTO: { espacios: number; nivel: number }[] = [
  { espacios: 1, nivel: 1 }, { espacios: 2, nivel: 1 }, { espacios: 2, nivel: 2 }, { espacios: 2, nivel: 2 },
  { espacios: 2, nivel: 3 }, { espacios: 2, nivel: 3 }, { espacios: 2, nivel: 4 }, { espacios: 2, nivel: 4 },
  { espacios: 2, nivel: 5 }, { espacios: 2, nivel: 5 }, { espacios: 3, nivel: 5 }, { espacios: 3, nivel: 5 },
  { espacios: 3, nivel: 5 }, { espacios: 3, nivel: 5 }, { espacios: 3, nivel: 5 }, { espacios: 3, nivel: 5 },
  { espacios: 4, nivel: 5 }, { espacios: 4, nivel: 5 }, { espacios: 4, nivel: 5 }, { espacios: 4, nivel: 5 },
];

/** Espacios por nivel de conjuro: { 1: 4, 2: 3, … }. */
export function espacios(c: Clase, nivel: number): Record<number, number> {
  const n = Math.min(20, Math.max(1, nivel)) - 1;
  if (!c.conjuros) return {};
  if (c.conjuros.tipo === "pacto") return { [PACTO[n].nivel]: PACTO[n].espacios };
  const tabla = c.conjuros.tipo === "completo" ? COMPLETO[n] : MEDIO[n];
  return Object.fromEntries(tabla.map((cant, i) => [i + 1, cant]));
}

// ===================================================================
// Cuántos conjuros se conocen o preparan
// ===================================================================

const TRUCOS: Record<string, [number, number, number]> = {
  // [niveles 1-3, 4-9, 10-20]
  bardo: [2, 3, 4], clerigo: [3, 4, 5], druida: [2, 3, 4], hechicero: [4, 5, 6], brujo: [2, 3, 4], mago: [3, 4, 5],
};

const CONOCIDOS: Record<string, number[]> = {
  bardo: [4, 5, 6, 7, 8, 9, 10, 11, 12, 14, 15, 15, 16, 18, 19, 19, 20, 22, 22, 22],
  hechicero: [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 12, 13, 13, 14, 14, 15, 15, 15, 15],
  brujo: [2, 3, 4, 5, 6, 7, 8, 9, 10, 10, 11, 11, 12, 12, 13, 13, 14, 14, 15, 15],
  explorador: [0, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10, 10, 11, 11],
};

/** Las clases que preparan conjuros cada día eligen de toda su lista. */
const PREPARAN = ["clerigo", "druida", "mago", "paladin"];

export function cuantosConjuros(c: Clase, nivel: number, modificadorAtributo: number) {
  const n = Math.min(20, Math.max(1, nivel));
  const t = TRUCOS[c.clave];
  const trucos = t ? (n >= 10 ? t[2] : n >= 4 ? t[1] : t[0]) : 0;
  if (PREPARAN.includes(c.clave)) {
    const base = c.clave === "paladin" ? Math.floor(n / 2) : n;
    return { trucos, prepara: true as const, cantidad: Math.max(1, modificadorAtributo + base) };
  }
  return { trucos, prepara: false as const, cantidad: CONOCIDOS[c.clave]?.[n - 1] ?? 0 };
}

// ===================================================================
// Conjuros del personaje (se guardan en characters.spells)
// ===================================================================

export type Conjuro = {
  id: string;
  nombre: string;
  /** 0 = truco. */
  nivel: number;
  descripcion: string;
  preparado: boolean;
  tipo: "ataque" | "salvacion" | "otro";
  salvacion?: ClaveAtributo;
  /** Daño o curación, por ejemplo "1d10" o "1d8+MOD" (MOD = modificador de lanzamiento). */
  formula?: string;
};

export type DatosConjuros = {
  lista?: Conjuro[];
  /** Espacios gastados por nivel: { "1": 2 }. */
  usados?: Record<string, number>;
};

/** Los trucos con daño suben de dados en los niveles 5, 11 y 17. */
export function formulaConNivel(formula: string, esTruco: boolean, nivelPj: number, mod: number) {
  let f = formula.replace(/MOD/gi, String(mod)).replace(/\+-/g, "-");
  if (esTruco) {
    const mult = 1 + (nivelPj >= 5 ? 1 : 0) + (nivelPj >= 11 ? 1 : 0) + (nivelPj >= 17 ? 1 : 0);
    f = f.replace(/^(\d*)d(\d+)/i, (_, n, caras) => `${Number(n || 1) * mult}d${caras}`);
  }
  return f;
}

// ===================================================================
// Catálogo inicial (trucos y nivel 1 del SRD 5.1)
// ===================================================================

type Catalogo = Omit<Conjuro, "id" | "preparado"> & { clases: string[] };

export const CATALOGO: Catalogo[] = [
  // ----- Trucos -----
  { nombre: "Descarga de fuego", nivel: 0, tipo: "ataque", formula: "1d10", clases: ["hechicero", "mago"], descripcion: "Lanzas una mota de fuego a 36 m. Daño de fuego; puede prender objetos." },
  { nombre: "Rayo de escarcha", nivel: 0, tipo: "ataque", formula: "1d8", clases: ["hechicero", "mago"], descripcion: "Rayo helado a 18 m. Daño de frío y el objetivo pierde 3 m de velocidad." },
  { nombre: "Agarre electrizante", nivel: 0, tipo: "ataque", formula: "1d8", clases: ["hechicero", "mago"], descripcion: "Toque eléctrico. Ventaja si lleva armadura de metal; no puede usar reacciones." },
  { nombre: "Descarga sobrenatural", nivel: 0, tipo: "ataque", formula: "1d10", clases: ["brujo"], descripcion: "Rayo de energía crepitante a 36 m. Daño de fuerza." },
  { nombre: "Llama sagrada", nivel: 0, tipo: "salvacion", salvacion: "dex", formula: "1d8", clases: ["clerigo"], descripcion: "Fuego divino cae sobre una criatura a 18 m. Daño radiante; ignora coberturas." },
  { nombre: "Burla cruel", nivel: 0, tipo: "salvacion", salvacion: "wis", formula: "1d4", clases: ["bardo"], descripcion: "Insultos mágicos. Daño psíquico y desventaja en su próximo ataque." },
  { nombre: "Rociada venenosa", nivel: 0, tipo: "salvacion", salvacion: "con", formula: "1d12", clases: ["brujo", "druida", "hechicero", "mago"], descripcion: "Nube de gas tóxico a 3 m. Daño de veneno." },
  { nombre: "Producir llama", nivel: 0, tipo: "ataque", formula: "1d8", clases: ["druida"], descripcion: "Una llama en tu mano que da luz y puedes lanzar a 9 m. Daño de fuego." },
  { nombre: "Garrote", nivel: 0, tipo: "otro", formula: "1d8+MOD", clases: ["druida"], descripcion: "Tu bastón o clava se vuelve mágico 1 minuto: atacas con tu atributo de magia y haces 1d8." },
  { nombre: "Luz", nivel: 0, tipo: "otro", clases: ["bardo", "clerigo", "hechicero", "mago"], descripcion: "Un objeto brilla como una antorcha durante 1 hora." },
  { nombre: "Mano de mago", nivel: 0, tipo: "otro", clases: ["bardo", "brujo", "hechicero", "mago"], descripcion: "Una mano espectral a 9 m mueve objetos ligeros, abre puertas…" },
  { nombre: "Guía", nivel: 0, tipo: "otro", formula: "1d4", clases: ["clerigo", "druida"], descripcion: "Tocas a un aliado: suma 1d4 a una prueba de característica." },
  { nombre: "Prestidigitación", nivel: 0, tipo: "otro", clases: ["bardo", "brujo", "hechicero", "mago"], descripcion: "Pequeños trucos mágicos: limpiar, encender una vela, un sabor, una chispa…" },
  { nombre: "Taumaturgia", nivel: 0, tipo: "otro", clases: ["clerigo"], descripcion: "Muestras de poder divino: voz atronadora, temblores, puertas que se abren…" },
  { nombre: "Druidismo", nivel: 0, tipo: "otro", clases: ["druida"], descripcion: "Pequeños efectos naturales: predecir el tiempo, hacer brotar una flor…" },
  // ----- Nivel 1 -----
  { nombre: "Proyectil mágico", nivel: 1, tipo: "otro", formula: "3d4+3", clases: ["hechicero", "mago"], descripcion: "Tres dardos que nunca fallan, 1d4+1 de fuerza cada uno. Puedes repartirlos." },
  { nombre: "Curar heridas", nivel: 1, tipo: "otro", formula: "1d8+MOD", clases: ["bardo", "clerigo", "druida", "paladin", "explorador"], descripcion: "Tocas a una criatura y recupera puntos de golpe." },
  { nombre: "Palabra curativa", nivel: 1, tipo: "otro", formula: "1d4+MOD", clases: ["bardo", "clerigo", "druida"], descripcion: "Curas a distancia (18 m) como acción adicional." },
  { nombre: "Escudo", nivel: 1, tipo: "otro", clases: ["hechicero", "mago"], descripcion: "Reacción: +5 a tu CA hasta tu próximo turno, incluso contra el ataque que te iba a dar." },
  { nombre: "Armadura de mago", nivel: 1, tipo: "otro", clases: ["hechicero", "mago"], descripcion: "Sin armadura, tu CA pasa a ser 13 + Destreza durante 8 horas." },
  { nombre: "Dormir", nivel: 1, tipo: "otro", formula: "5d8", clases: ["bardo", "hechicero", "mago"], descripcion: "Duermes criaturas cuya vida sume hasta el resultado, empezando por las más débiles." },
  { nombre: "Ola atronadora", nivel: 1, tipo: "salvacion", salvacion: "con", formula: "2d8", clases: ["bardo", "druida", "hechicero", "mago"], descripcion: "Onda de fuerza en un cubo de 4,5 m: daño de trueno y empuja 3 m." },
  { nombre: "Manos ardientes", nivel: 1, tipo: "salvacion", salvacion: "dex", formula: "3d6", clases: ["hechicero", "mago"], descripcion: "Cono de llamas de 4,5 m. Daño de fuego (la mitad si salvan)." },
  { nombre: "Saeta guía", nivel: 1, tipo: "ataque", formula: "4d6", clases: ["clerigo"], descripcion: "Rayo de luz a 36 m. Daño radiante y el siguiente ataque contra el objetivo tiene ventaja." },
  { nombre: "Infligir heridas", nivel: 1, tipo: "ataque", formula: "3d10", clases: ["clerigo"], descripcion: "Toque necrótico cuerpo a cuerpo." },
  { nombre: "Represión infernal", nivel: 1, tipo: "salvacion", salvacion: "dex", formula: "2d10", clases: ["brujo"], descripcion: "Reacción al recibir daño: llamas envuelven a quien te dañó." },
  { nombre: "Marca del cazador", nivel: 1, tipo: "otro", formula: "1d6", clases: ["explorador"], descripcion: "Marcas a una presa: tus ataques contra ella hacen 1d6 extra y la rastreas mejor." },
  { nombre: "Bendición", nivel: 1, tipo: "otro", formula: "1d4", clases: ["clerigo", "paladin"], descripcion: "Hasta 3 aliados suman 1d4 a sus ataques y salvaciones (concentración)." },
  { nombre: "Perdición", nivel: 1, tipo: "salvacion", salvacion: "cha", formula: "1d4", clases: ["bardo", "clerigo"], descripcion: "Hasta 3 enemigos restan 1d4 a sus ataques y salvaciones (concentración)." },
  { nombre: "Escudo de la fe", nivel: 1, tipo: "otro", clases: ["clerigo", "paladin"], descripcion: "Una criatura gana +2 a la CA (concentración, 10 minutos)." },
  { nombre: "Orden imperiosa", nivel: 1, tipo: "salvacion", salvacion: "wis", clases: ["clerigo", "paladin"], descripcion: "Una palabra que deben obedecer en su turno: «¡Huye!», «¡Suelta!», «¡Al suelo!»…" },
  { nombre: "Hechizar persona", nivel: 1, tipo: "salvacion", salvacion: "wis", clases: ["bardo", "brujo", "druida", "hechicero", "mago"], descripcion: "Un humanoide te trata como amigo durante 1 hora." },
  { nombre: "Detectar magia", nivel: 1, tipo: "otro", clases: ["bardo", "clerigo", "druida", "paladin", "explorador", "hechicero", "mago"], descripcion: "Sientes la magia a 9 m durante 10 minutos (concentración)." },
  { nombre: "Fuego feérico", nivel: 1, tipo: "salvacion", salvacion: "dex", clases: ["bardo", "druida"], descripcion: "Luz de colores marca a las criaturas en un cubo de 6 m: los ataques contra ellas tienen ventaja." },
  { nombre: "Risa horrible", nivel: 1, tipo: "salvacion", salvacion: "wis", clases: ["bardo", "mago"], descripcion: "Una criatura cae al suelo riendo sin poder actuar (concentración)." },
  { nombre: "Enmarañar", nivel: 1, tipo: "salvacion", salvacion: "str", clases: ["druida"], descripcion: "Plantas brotan en un cuadrado de 6 m y apresan a quien esté dentro." },
  { nombre: "Bayas buenas", nivel: 1, tipo: "otro", clases: ["druida", "explorador"], descripcion: "Creas 10 bayas; cada una cura 1 punto y alimenta un día." },
  { nombre: "Santuario", nivel: 1, tipo: "otro", clases: ["clerigo"], descripcion: "Quien quiera atacar a la criatura protegida debe superar una salvación de Sabiduría." },
  { nombre: "Caída de pluma", nivel: 1, tipo: "otro", clases: ["bardo", "hechicero", "mago"], descripcion: "Reacción: hasta 5 criaturas caen despacio sin hacerse daño." },
  { nombre: "Disfrazarse", nivel: 1, tipo: "otro", clases: ["bardo", "hechicero", "mago"], descripcion: "Cambias tu aspecto (ropa, cara, voz) durante 1 hora." },
  { nombre: "Retirada expeditiva", nivel: 1, tipo: "otro", clases: ["brujo", "hechicero", "mago"], descripcion: "Puedes correr como acción adicional cada turno (concentración)." },
  { nombre: "Favor divino", nivel: 1, tipo: "otro", formula: "1d4", clases: ["paladin"], descripcion: "Tus ataques con arma hacen 1d4 de daño radiante extra (concentración)." },
];
