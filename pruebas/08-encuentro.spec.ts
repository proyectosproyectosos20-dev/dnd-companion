// Lógica del combate de práctica (lib/tutorial/encuentro.ts) con dados trucados, sin navegador.
// Enemigo: orco del SRD 5.1 (CA 13, 15 PG, gran hacha +5, 1d12+3).
import { expect, test } from "@playwright/test";
import * as E from "@/lib/tutorial/encuentro";

/** Tirador falso: devuelve los valores en orden y falla si se piden de más o no caben en el dado. */
const trucado = (...v: number[]) => {
  const cola = [...v];
  return (caras: number) => {
    const x = cola.shift();
    if (x === undefined) throw new Error("sin dados");
    if (x > caras) throw new Error(`d${caras} no puede dar ${x}`);
    return x;
  };
};

const empezado = () => E.tirarIniciativa(E.crearEncuentro(), trucado(15, 10)).estado; // 16 contra 11

test("iniciativa, ataque, crítico y 1 natural", () => {
  const e = empezado();
  expect(e.turno).toBe("heroe");
  expect(E.tirarIniciativa(E.crearEncuentro(), trucado(10, 10)).estado.turno).toBe("heroe"); // empate
  expect(E.tirarIniciativa(E.crearEncuentro(), trucado(2, 18)).estado.turno).toBe("enemigo");

  const golpe = E.atacar(e, trucado(12, 3)); // 17 contra CA 13; 3 + 3 de daño
  expect(golpe.estado.enemigo.pg).toBe(9);
  expect(golpe.texto).toContain("17 contra CA 13: ¡impactas!");
  expect(golpe.estado.turno).toBe("enemigo");
  expect(E.atacar(e, trucado(7)).estado.enemigo.pg).toBe(15); // 12: no llega
  expect(E.atacar(e, trucado(1)).texto).toContain("1 natural");
  const critico = E.atacar(e, trucado(20, 8, 8)); // 2d8 + 3 = 19
  expect(critico.tiradas[1].dados).toHaveLength(2);
  expect(critico.estado.fase).toBe("victoria");
  expect(E.ganador(critico.estado)).toBe("heroe");
});

test("el orco carga con Agresivo, ataca y Esquivar le da desventaja", () => {
  const e = empezado();
  const esq = E.esquivar(e);
  const o = E.turnoEnemigo(esq.estado, trucado(19, 5));
  expect(o.texto).toContain("Agresivo");
  expect(o.tiradas[0].nat).toBe(5); // con desventaja se queda el menor
  expect(o.estado.heroe.pg).toBe(12);
  expect(o.estado.esquivando).toBe(false);
  expect(o.tiradas.every((t) => t.de === "enemigo")).toBe(true);

  const golpe = E.turnoEnemigo({ ...o.estado, turno: "enemigo" }, trucado(14, 6)); // 19 contra CA 16; 6 + 3
  expect(golpe.texto).not.toContain("Agresivo"); // solo carga la primera vez
  expect(golpe.estado.heroe.pg).toBe(3);
});

test("caer a 0, salvaciones contra muerte y rescate", () => {
  const e = empezado();
  const cae = E.turnoEnemigo({ ...e, turno: "enemigo", heroe: { ...e.heroe, pg: 3 } }, trucado(15, 4));
  expect(cae.estado.fase).toBe("caido");
  expect(E.ganador(cae.estado)).toBe("enemigo");
  const s = cae.estado;
  expect(E.turnoEnemigo({ ...s, turno: "enemigo" }).tiradas).toHaveLength(0); // no remata
  expect(E.salvacionMuerte(s, trucado(12)).estado.muerte.exitos).toBe(1);
  expect(E.salvacionMuerte(s, trucado(1)).estado.muerte.fallos).toBe(2);
  const veinte = E.salvacionMuerte(s, trucado(20)).estado;
  expect([veinte.heroe.pg, veinte.fase]).toEqual([1, "combate"]);
  expect(E.salvacionMuerte({ ...s, muerte: { exitos: 2, fallos: 0 } }, trucado(10)).estado.fase).toBe("rescate");
  expect(E.salvacionMuerte({ ...s, muerte: { exitos: 0, fallos: 2 } }, trucado(4)).estado.fase).toBe("rescate");
  const arriba = E.levantar({ ...s, fase: "rescate" }).estado;
  expect([arriba.heroe.pg, arriba.turno, arriba.fase]).toEqual([1, "heroe", "combate"]);
});

test("el héroe sale de la hoja (copia) con su primer ataque", () => {
  const pj = {
    name: "Lyra", race: "Elfo", class: "Mago", level: 1, armor_class: 12, hp_max: 8, details: {}, overrides: {},
    abilities: { str: 8, dex: 14, con: 14, int: 16, wis: 12, cha: 10 }, proficiencies: { saves: [], skills: [] },
    attacks: [{ id: "a", nombre: "Daga", atributo: "mejor", competente: true, dano: "1d4", tipo: "perforante", extra: 0 }],
  } as never;
  const h = E.heroeDesdePj(pj);
  expect([h.ataque.bono, h.ataque.dano, h.iniciativa, h.pg, h.ca]).toEqual([4, "1d4+2", 2, 8, 12]);
  const sinArmas = E.heroeDesdePj({ ...(pj as object), attacks: [], abilities: { str: 16, dex: 14, con: 14, int: 16, wis: 12, cha: 10 } } as never);
  expect([sinArmas.ataque.nombre, sinArmas.ataque.bono, sinArmas.ataque.dano]).toEqual(["Puñetazo", 5, "4"]);
});

test("el daño suma el fijo una vez y el crítico dobla solo los dados", () => {
  const normal = E.tirarDano("Daño", "1d12+3", false, "enemigo", trucado(10));
  expect([normal.dados, normal.total]).toEqual([[10], 13]);
  const critico = E.tirarDano("Daño", "1d12+3", true, "enemigo", trucado(10, 2));
  expect([critico.dados, critico.total]).toEqual([[10, 2], 15]);
  expect(E.tirarDano("Puñetazo", "4", false, "heroe", trucado()).total).toBe(4);
});
