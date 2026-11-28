export const ATRIBUTOS = [
  { clave: "str", nombre: "Fuerza", corto: "FUE" },
  { clave: "dex", nombre: "Destreza", corto: "DES" },
  { clave: "con", nombre: "Constitución", corto: "CON" },
  { clave: "int", nombre: "Inteligencia", corto: "INT" },
  { clave: "wis", nombre: "Sabiduría", corto: "SAB" },
  { clave: "cha", nombre: "Carisma", corto: "CAR" },
];

export const HABILIDADES = [
  { clave: "acrobacias", nombre: "Acrobacias", attr: "dex" },
  { clave: "atletismo", nombre: "Atletismo", attr: "str" },
  { clave: "arcano", nombre: "C. Arcano", attr: "int" },
  { clave: "engano", nombre: "Engaño", attr: "cha" },
  { clave: "historia", nombre: "Historia", attr: "int" },
  { clave: "interpretacion", nombre: "Interpretación", attr: "cha" },
  { clave: "intimidacion", nombre: "Intimidación", attr: "cha" },
  { clave: "investigacion", nombre: "Investigación", attr: "int" },
  { clave: "juego_manos", nombre: "Juego de Manos", attr: "dex" },
  { clave: "medicina", nombre: "Medicina", attr: "wis" },
  { clave: "naturaleza", nombre: "Naturaleza", attr: "int" },
  { clave: "percepcion", nombre: "Percepción", attr: "wis" },
  { clave: "perspicacia", nombre: "Perspicacia", attr: "wis" },
  { clave: "persuasion", nombre: "Persuasión", attr: "cha" },
  { clave: "religion", nombre: "Religión", attr: "int" },
  { clave: "sigilo", nombre: "Sigilo", attr: "dex" },
  { clave: "supervivencia", nombre: "Supervivencia", attr: "wis" },
  { clave: "trato_animales", nombre: "T. con Animales", attr: "wis" },
];

export const modificador = (puntos: number) => Math.floor((puntos - 10) / 2);
export const bonoCompetencia = (nivel: number) => 2 + Math.floor((nivel - 1) / 4);
export const texto = (n: number) => (n >= 0 ? `+${n}` : `${n}`);