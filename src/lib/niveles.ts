// Qué gana cada clase al subir de nivel (SRD 5.1, resumido para principiantes).
import type { Clase } from "./reglas";

/** Nivel en que se elige la subclase y cómo se llama en cada clase. */
export const SUBCLASE: Record<string, { nivel: number; nombre: string }> = {
  barbaro: { nivel: 3, nombre: "Senda primaria" },
  bardo: { nivel: 3, nombre: "Colegio bárdico" },
  clerigo: { nivel: 1, nombre: "Dominio divino" },
  druida: { nivel: 2, nombre: "Círculo druídico" },
  guerrero: { nivel: 3, nombre: "Arquetipo marcial" },
  monje: { nivel: 3, nombre: "Tradición monástica" },
  paladin: { nivel: 3, nombre: "Juramento sagrado" },
  explorador: { nivel: 3, nombre: "Arquetipo de explorador" },
  picaro: { nivel: 3, nombre: "Arquetipo de pícaro" },
  hechicero: { nivel: 1, nombre: "Origen mágico" },
  brujo: { nivel: 1, nombre: "Patrón de otro mundo" },
  mago: { nivel: 2, nombre: "Tradición arcana" },
};

/** Niveles con Mejora de característica (+2 a un atributo o +1 a dos). */
export function nivelesMejora(c: Clase) {
  const base = [4, 8, 12, 16, 19];
  if (c.clave === "guerrero") return [...base, 6, 14].sort((a, b) => a - b);
  if (c.clave === "picaro") return [...base, 10].sort((a, b) => a - b);
  return base;
}

/** Rasgos principales de los primeros niveles, explicados en una frase. */
const RASGOS: Record<string, Record<number, string[]>> = {
  barbaro: {
    2: ["Ataque temerario: puedes atacar con ventaja, pero los enemigos también te atacan con ventaja.", "Sentido del peligro: ventaja en salvaciones de Destreza contra lo que puedas ver."],
    5: ["Ataque extra: atacas dos veces con la acción de Atacar.", "Movimiento rápido: +3 m de velocidad sin armadura pesada."],
  },
  bardo: {
    2: ["Aprendiz de mucho: sumas la mitad de tu competencia a las pruebas en las que no eres competente.", "Canción de descanso: tus aliados recuperan 1d6 extra de vida en un descanso corto."],
    3: ["Pericia: duplicas la competencia en dos habilidades que elijas."],
    5: ["Inspiración bárdica sube a d8 y se recupera también con descanso corto."],
  },
  clerigo: {
    2: ["Canalizar divinidad: un poder especial una vez por descanso (por ejemplo, expulsar muertos vivientes)."],
    5: ["Destruir muertos vivientes: al expulsarlos, los más débiles quedan destruidos."],
  },
  druida: {
    2: ["Forma salvaje: te transformas en un animal que hayas visto, dos veces por descanso corto."],
  },
  guerrero: {
    2: ["Acción súbita: una vez por descanso, haces una acción extra en tu turno."],
    5: ["Ataque extra: atacas dos veces con la acción de Atacar."],
  },
  monje: {
    2: ["Ki: puntos para golpes extra (Ráfaga de golpes), Paciencia defensiva o Paso del viento.", "Movimiento sin armadura: +3 m de velocidad."],
    3: ["Desviar proyectiles: puedes reducir el daño de flechas y otros proyectiles."],
    4: ["Caída lenta: reduces el daño por caídas."],
    5: ["Ataque extra: atacas dos veces con la acción de Atacar.", "Golpe aturdidor: gasta 1 ki para intentar aturdir a quien golpeas."],
  },
  paladin: {
    2: ["Estilo de combate: elige una especialidad (por ejemplo Defensa: +1 CA).", "Castigo divino: gasta un espacio de conjuro para hacer daño radiante extra al golpear.", "Empiezas a lanzar conjuros."],
    3: ["Salud divina: eres inmune a las enfermedades."],
    5: ["Ataque extra: atacas dos veces con la acción de Atacar."],
  },
  explorador: {
    2: ["Estilo de combate: elige una especialidad (por ejemplo Arquería: +2 a ataques a distancia).", "Empiezas a lanzar conjuros."],
    3: ["Consciencia primigenia: gastas un espacio para sentir criaturas cercanas."],
    5: ["Ataque extra: atacas dos veces con la acción de Atacar."],
  },
  picaro: {
    2: ["Acción astuta: puedes correr, retirarte o esconderte como acción adicional."],
    3: ["Ataque furtivo sube a 2d6."],
    5: ["Esquiva asombrosa: usa tu reacción para recibir la mitad del daño de un ataque.", "Ataque furtivo sube a 3d6."],
  },
  hechicero: {
    2: ["Fuente de magia: puntos de hechicería para crear espacios de conjuro o al revés."],
    3: ["Metamagia: elige 2 formas de modificar tus conjuros (más lejos, sin hablar…)."],
  },
  brujo: {
    2: ["Invocaciones sobrenaturales: elige 2 poderes especiales de tu pacto."],
    3: ["Don del pacto: elige entre pacto de la cadena, del filo o del tomo."],
  },
  mago: {},
};

/** Lista de novedades de la clase al llegar a `nivel`. */
export function novedadesClase(c: Clase, nivel: number): string[] {
  const lista = [...(RASGOS[c.clave]?.[nivel] ?? [])];
  const sub = SUBCLASE[c.clave];
  if (sub && sub.nivel === nivel) lista.unshift(`Eliges tu ${sub.nombre}: tu especialidad dentro de la clase. Decídela con tu DM.`);
  if (nivel > 5 && lista.length === 0) lista.push(`Tu clase gana rasgos nuevos en este nivel: revísalos con tu DM.`);
  return lista;
}
