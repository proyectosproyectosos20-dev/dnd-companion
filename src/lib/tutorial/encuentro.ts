// Combate de práctica del tutorial: tu héroe contra un goblin del SRD 5.1.
// Lógica pura (sin React): cada función recibe el estado y devuelve el estado nuevo, la tirada
// hecha y un texto corto que explica qué pasó. Las tiradas usan un "tirador" que se puede
// cambiar por uno falso en las pruebas.
import { calculos, type Pj } from "@/components/hoja/hoja";
import type { Ataque } from "@/lib/combate";
import { dado, type Modo } from "@/lib/dados";

/** Tira un dado de `caras` caras y devuelve 1…caras. */
export type Tirador = (caras: number) => number;
const tiradorReal: Tirador = dado;

export type AtaqueSimple = { nombre: string; bono: number; dano: string; tipo: string };

export type Combatiente = {
  nombre: string;
  ca: number;
  pg: number;
  pgMax: number;
  iniciativa: number;
  ataque: AtaqueSimple;
};

export type Heroe = Combatiente & { raza?: string; colorClave?: string; emblema?: string; practica: boolean };
export type Goblin = Combatiente & { velocidadM: number; escondido: boolean; huyoYa: boolean };

export type Fase = "iniciativa" | "combate" | "caido" | "victoria" | "rescate";
export type Lado = "heroe" | "goblin";

/** Una tirada hecha, con lo necesario para dibujarla (ResultadoDado) y explicarla. */
export type Tirada = {
  etiqueta: string;
  formula: string;
  caras: number;
  dados: number[];
  nat: number | null;
  total: number;
  modo: Modo;
};

export type Estado = {
  heroe: Heroe;
  goblin: Goblin;
  fase: Fase;
  orden: Lado[];
  turno: Lado;
  ronda: number;
  /** El héroe usó Esquivar: el goblin le ataca con desventaja hasta el próximo turno del héroe. */
  esquivando: boolean;
  muerte: { exitos: number; fallos: number };
};

/** Lo que devuelve cada acción. */
export type Paso = { estado: Estado; texto: string; tiradas: Tirada[] };

// ---------------------------------------------------------------------------
// Combatientes

/** Goblin del SRD 5.1: CA 15, 7 PG, 9 m, cimitarra +4 (1d6+2 cortante), Huida ágil. */
export function crearGoblin(): Goblin {
  return {
    nombre: "Goblin", ca: 15, pg: 7, pgMax: 7, iniciativa: 2, velocidadM: 9,
    ataque: { nombre: "Cimitarra", bono: 4, dano: "1d6+2", tipo: "cortante" },
    escondido: false, huyoYa: false,
  };
}

/** Guerrero de práctica para quien no tiene personaje. */
export function heroePractica(): Heroe {
  return {
    nombre: "Guerrero de práctica", ca: 16, pg: 12, pgMax: 12, iniciativa: 1, practica: true,
    ataque: { nombre: "Espada larga", bono: 5, dano: "1d8+3", tipo: "cortante" },
  };
}

const conMod = (formula: string, m: number) => (m === 0 ? formula : `${formula}${m > 0 ? "+" : ""}${m}`);

/** Héroe a partir de una hoja: CA, PG máximos, iniciativa y su primer ataque (o un puñetazo). */
export function heroeDesdePj(pj: Pj): Heroe {
  const c = calculos(pj);
  const lista = (Array.isArray(pj.attacks) ? pj.attacks : []) as Ataque[];
  const a = lista[0];
  let ataque: AtaqueSimple;
  if (a) {
    const mod = a.atributo === "mejor" ? Math.max(c.mod("str"), c.mod("dex")) : c.mod(a.atributo);
    ataque = { nombre: a.nombre, bono: mod + (a.competente ? c.prof : 0) + (a.extra ?? 0), dano: conMod(a.dano, mod + (a.extra ?? 0)), tipo: a.tipo };
  } else {
    // Sin armas: golpe sin armas del SRD (1 + Fuerza de daño contundente, con competencia).
    const fue = c.mod("str");
    ataque = { nombre: "Puñetazo", bono: fue + c.prof, dano: String(Math.max(1, 1 + fue)), tipo: "contundente" };
  }
  return {
    nombre: pj.name, ca: pj.armor_class, pg: pj.hp_max, pgMax: pj.hp_max, iniciativa: c.iniciativa, practica: false,
    raza: pj.race, colorClave: pj.details?.color, emblema: pj.details?.emblema, ataque,
  };
}

/** Empieza un combate nuevo. El combate trabaja con una copia: nunca toca la hoja real. */
export function crearEncuentro(pj?: Pj | null): Estado {
  return {
    heroe: pj ? heroeDesdePj(pj) : heroePractica(),
    goblin: crearGoblin(),
    fase: "iniciativa", orden: [], turno: "heroe", ronda: 1,
    esquivando: false, muerte: { exitos: 0, fallos: 0 },
  };
}

// ---------------------------------------------------------------------------
// Tiradas

const signo = (n: number) => (n >= 0 ? `+ ${n}` : `− ${Math.abs(n)}`);

/** d20 + bono, con ventaja o desventaja. */
function tirarD20(etiqueta: string, bono: number, modo: Modo, t: Tirador): Tirada {
  const a = t(20);
  const dados = modo === "normal" ? [a] : [a, t(20)];
  const nat = modo === "ventaja" ? Math.max(...dados) : modo === "desventaja" ? Math.min(...dados) : a;
  return { etiqueta, formula: bono === 0 ? "1d20" : `1d20${bono > 0 ? "+" : ""}${bono}`, caras: 20, dados, nat, total: nat + bono, modo };
}

/** Daño "XdY+Z" (también "1d6+2", "2d6", "4"); con crítico se doblan los dados, no el número fijo. */
export function tirarDano(etiqueta: string, formula: string, critico: boolean, t: Tirador): Tirada {
  let total = 0;
  let caras = 0;
  const dados: number[] = [];
  for (const parte of formula.replace(/\s+/g, "").match(/[+-]?[^+-]+/g) ?? []) {
    const s = parte.startsWith("-") ? -1 : 1;
    const m = parte.replace(/^[+-]/, "").match(/^(\d*)d(\d+)$/i);
    if (m) {
      const n = Number(m[1] || 1) * (critico ? 2 : 1);
      const c = Number(m[2]);
      caras ||= c;
      for (let i = 0; i < n; i++) { const v = t(c); dados.push(v); total += s * v; }
    } else total += s * Number(parte.replace(/^[+-]/, ""));
  }
  return { etiqueta, formula: critico ? `${formula} (crítico)` : formula, caras: caras || 6, dados, nat: null, total: Math.max(1, total), modo: "normal" };
}

const otro = (l: Lado): Lado => (l === "heroe" ? "goblin" : "heroe");

/** Pasa el turno al siguiente; si se completa la vuelta, empieza otra ronda. */
function pasarTurno(e: Estado): Estado {
  const siguiente = otro(e.turno);
  const ronda = siguiente === e.orden[0] ? e.ronda + 1 : e.ronda;
  // Esquivar dura hasta el comienzo del siguiente turno del héroe.
  return { ...e, turno: siguiente, ronda, esquivando: siguiente === "heroe" ? false : e.esquivando };
}

// ---------------------------------------------------------------------------
// Acciones

/** Los dos tiran iniciativa. Con empate, en el tutorial el héroe va primero (lo decide el DM). */
export function tirarIniciativa(e: Estado, t: Tirador = tiradorReal): Paso {
  const h = tirarD20("Tu iniciativa", e.heroe.iniciativa, "normal", t);
  const g = tirarD20("Iniciativa del goblin", e.goblin.iniciativa, "normal", t);
  const empiezaHeroe = h.total >= g.total;
  const orden: Lado[] = empiezaHeroe ? ["heroe", "goblin"] : ["goblin", "heroe"];
  const texto = `Tú: ${h.nat} ${signo(e.heroe.iniciativa)} = ${h.total}. Goblin: ${g.nat} ${signo(e.goblin.iniciativa)} = ${g.total}. `
    + (h.total === g.total ? "¡Empate! El DM decide que empiezas tú." : empiezaHeroe ? "¡Empiezas tú!" : "El goblin es más rápido: actúa primero.");
  return { estado: { ...e, fase: "combate", orden, turno: orden[0], ronda: 1 }, texto, tiradas: [h, g] };
}

/** El héroe ataca al goblin: impacto, crítico (20 natural), fallo seguro (1 natural) y daño. */
export function atacar(e: Estado, t: Tirador = tiradorReal): Paso {
  const a = e.heroe.ataque;
  const modo: Modo = e.goblin.escondido ? "desventaja" : "normal";
  const tir = tirarD20(`Ataque: ${a.nombre}`, a.bono, modo, t);
  const nat = tir.nat!;
  const cuenta = `${nat} ${signo(a.bono)} = ${tir.total} contra CA ${e.goblin.ca}`;
  const prefijo = modo === "desventaja" ? `El goblin está escondido: atacas con desventaja (${tir.dados.join(" y ")}, te quedas el ${nat}). ` : "";
  const goblinVisto = { ...e.goblin, escondido: false };

  if (nat === 1 || (nat !== 20 && tir.total < e.goblin.ca)) {
    const texto = prefijo + (nat === 1 ? `¡1 natural! Fallas pase lo que pase.` : `${cuenta}: no llega. El goblin esquiva el golpe.`);
    return { estado: pasarTurno({ ...e, goblin: goblinVisto }), texto, tiradas: [tir] };
  }
  const critico = nat === 20;
  const dano = tirarDano(`Daño: ${a.nombre}`, a.dano, critico, t);
  const pg = Math.max(0, e.goblin.pg - dano.total);
  const goblin = { ...goblinVisto, pg };
  const impacto = critico ? `¡20 natural! Impacto crítico: doble de dados de daño.` : `${cuenta}: ¡impactas!`;
  const resto = pg === 0 ? `${dano.total} de daño ${a.tipo}. ¡El goblin cae derrotado!` : `${dano.total} de daño ${a.tipo}. Al goblin ${pg === 1 ? "le queda 1 PG" : `le quedan ${pg} PG`}.`;
  const estado: Estado = pg === 0 ? { ...e, goblin, fase: "victoria" } : pasarTurno({ ...e, goblin });
  return { estado, texto: `${prefijo}${impacto} ${resto}`, tiradas: [tir, dano] };
}

/** El héroe usa Esquivar: hasta su próximo turno, el goblin le ataca con desventaja. */
export function esquivar(e: Estado): Paso {
  return {
    estado: pasarTurno({ ...e, esquivando: true, goblin: { ...e.goblin, escondido: false } }),
    texto: "Levantas la guardia y te mueves sin parar: hasta tu próximo turno, el goblin te ataca con desventaja.",
    tiradas: [],
  };
}

/** Turno del goblin: ataca con su cimitarra. Herido, usa Huida ágil para esconderse. */
export function turnoGoblin(e: Estado, t: Tirador = tiradorReal): Paso {
  if (e.fase === "caido") {
    return { estado: pasarTurno(e), texto: "El goblin se ríe y rebusca en tu bolsa. ¡No te ataca más… de momento!", tiradas: [] };
  }
  const a = e.goblin.ataque;
  const modo: Modo = e.esquivando ? "desventaja" : "normal";
  const tir = tirarD20(`Goblin: ${a.nombre}`, a.bono, modo, t);
  const nat = tir.nat!;
  const prefijo = modo === "desventaja" ? `Como esquivas, el goblin ataca con desventaja (${tir.dados.join(" y ")}, se queda el ${nat}). ` : "";
  // Huida ágil (acción adicional): si está herido y aún no la usó, se esconde tras atacar.
  const herido = e.goblin.pg <= Math.ceil(e.goblin.pgMax / 2) && !e.goblin.huyoYa;
  const goblin = herido ? { ...e.goblin, escondido: true, huyoYa: true } : e.goblin;
  const huida = herido ? " Después, con su Huida ágil (acción adicional), salta tras unas cajas y se esconde." : "";

  if (nat === 1 || (nat !== 20 && tir.total < e.heroe.ca)) {
    const texto = prefijo + (nat === 1 ? "¡1 natural! La cimitarra se le escurre: falla." : `${nat} ${signo(a.bono)} = ${tir.total} contra tu CA ${e.heroe.ca}: ¡falla!`) + huida;
    return { estado: pasarTurno({ ...e, goblin }), texto, tiradas: [tir] };
  }
  const critico = nat === 20;
  const dano = tirarDano(`Daño del goblin`, a.dano, critico, t);
  const pg = Math.max(0, e.heroe.pg - dano.total);
  const heroe = { ...e.heroe, pg };
  const impacto = critico ? "¡20 natural del goblin! Crítico: doble de dados." : `${nat} ${signo(a.bono)} = ${tir.total} contra tu CA ${e.heroe.ca}: te da.`;
  if (pg === 0) {
    return {
      estado: pasarTurno({ ...e, heroe, goblin, fase: "caido", muerte: { exitos: 0, fallos: 0 } }),
      texto: `${prefijo}${impacto} ${dano.total} de daño: llegas a 0 PG y caes inconsciente. Toca tirar salvaciones contra muerte.`,
      tiradas: [tir, dano],
    };
  }
  return { estado: pasarTurno({ ...e, heroe, goblin }), texto: `${prefijo}${impacto} Recibes ${dano.total} de daño ${a.tipo}: ${pg === 1 ? "te queda 1 PG" : `te quedan ${pg} PG`}.${huida}`, tiradas: [tir, dano] };
}

/**
 * Salvación contra muerte del héroe (a 0 PG): 10+ éxito, 1 natural = dos fallos, 20 natural =
 * 1 PG y despiertas. Con 3 éxitos o 3 fallos pasa a "rescate": en el tutorial nadie muere.
 */
export function salvacionMuerte(e: Estado, t: Tirador = tiradorReal): Paso {
  const tir = tirarD20("Salvación contra muerte", 0, "normal", t);
  const nat = tir.nat!;
  if (nat === 20) {
    return {
      estado: pasarTurno({ ...e, fase: "combate", heroe: { ...e.heroe, pg: 1 }, muerte: { exitos: 0, fallos: 0 } }),
      texto: "¡20 natural! Recuperas 1 PG y te levantas de un salto. ¡Sigue la pelea!",
      tiradas: [tir],
    };
  }
  const muerte = { ...e.muerte };
  let texto: string;
  if (nat === 1) { muerte.fallos += 2; texto = "1 natural: cuenta como dos fallos."; }
  else if (nat >= 10) { muerte.exitos += 1; texto = `${nat}: un éxito.`; }
  else { muerte.fallos += 1; texto = `${nat}: un fallo.`; }
  muerte.exitos = Math.min(3, muerte.exitos);
  muerte.fallos = Math.min(3, muerte.fallos);
  texto += ` Llevas ${muerte.exitos} ${muerte.exitos === 1 ? "éxito" : "éxitos"} y ${muerte.fallos} ${muerte.fallos === 1 ? "fallo" : "fallos"}.`;
  if (muerte.exitos >= 3) return { estado: { ...e, muerte, fase: "rescate" }, texto: `${texto} ¡Te estabilizas! Ya no corres peligro, aunque sigues inconsciente.`, tiradas: [tir] };
  if (muerte.fallos >= 3) return { estado: { ...e, muerte, fase: "rescate" }, texto: `${texto} En una partida de verdad, aquí tu héroe moriría… pero esto es una práctica.`, tiradas: [tir] };
  return { estado: pasarTurno({ ...e, muerte }), texto, tiradas: [tir] };
}

/** El clérigo del tutorial llega y levanta al héroe con 1 PG; vuelve a ser su turno. */
export function levantar(e: Estado): Paso {
  return {
    estado: { ...e, fase: "combate", heroe: { ...e.heroe, pg: 1 }, muerte: { exitos: 0, fallos: 0 }, turno: "heroe", esquivando: false },
    texto: "Una clériga del pueblo llega corriendo y te toca con su símbolo sagrado: recuperas 1 PG y abres los ojos. En una partida real, lo que pasa al caer lo decide el DM.",
    tiradas: [],
  };
}

/** Quién ganó: "heroe" si el goblin está a 0, "goblin" si el héroe está a 0, o null si sigue. */
export function ganador(e: Estado): Lado | null {
  if (e.goblin.pg <= 0) return "heroe";
  if (e.heroe.pg <= 0) return "goblin";
  return null;
}
