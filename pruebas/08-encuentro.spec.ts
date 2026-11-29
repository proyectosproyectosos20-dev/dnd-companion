// Lógica del combate de práctica (lib/tutorial/encuentro.ts) con dados trucados, sin navegador.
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

test("iniciativa, ataque, crítico y 1 natural", () => {
  const e = E.tirarIniciativa(E.crearEncuentro(), trucado(15, 10)).estado;
  expect(e.turno).toBe("heroe");
  expect(E.tirarIniciativa(E.crearEncuentro(), trucado(11, 10)).estado.turno).toBe("heroe"); // empate
  expect(E.tirarIniciativa(E.crearEncuentro(), trucado(2, 18)).estado.turno).toBe("goblin");

  const golpe = E.atacar(e, trucado(12, 3)); // 17 contra CA 15; 3 + 3 de daño
  expect(golpe.estado.goblin.pg).toBe(1);
  expect(golpe.texto).toContain("17 contra CA 15: ¡impactas!");
  expect(E.atacar(e, trucado(9)).estado.goblin.pg).toBe(7); // 14: no llega
  expect(E.atacar(e, trucado(1)).texto).toContain("1 natural");
  const critico = E.atacar(e, trucado(20, 2, 2)); // 2d8 + 3 = 7
  expect(critico.tiradas[1].dados).toHaveLength(2);
  expect(critico.estado.fase).toBe("victoria");
  expect(E.ganador(critico.estado)).toBe("heroe");
});

test("esquivar, Huida ágil del goblin y desventaja", () => {
  const e = E.tirarIniciativa(E.crearEncuentro(), trucado(15, 10)).estado;
  const esq = E.esquivar(e);
  const g = E.turnoGoblin(esq.estado, trucado(19, 5));
  expect(g.tiradas[0].nat).toBe(5); // con desventaja se queda el menor
  expect(g.estado.heroe.pg).toBe(12);
  expect(g.estado.esquivando).toBe(false);

  const herido = E.turnoGoblin({ ...e, turno: "goblin", goblin: { ...e.goblin, pg: 3 } }, trucado(2));
  expect(herido.estado.goblin.escondido).toBe(true);
  const contra = E.atacar(herido.estado, trucado(18, 6));
  expect(contra.tiradas[0].modo).toBe("desventaja");
  expect(contra.estado.goblin.escondido).toBe(false);
});

test("caer a 0, salvaciones contra muerte y rescate", () => {
  const e = E.tirarIniciativa(E.crearEncuentro(), trucado(15, 10)).estado;
  const cae = E.turnoGoblin({ ...e, turno: "goblin", heroe: { ...e.heroe, pg: 3 } }, trucado(15, 4));
  expect(cae.estado.fase).toBe("caido");
  expect(E.ganador(cae.estado)).toBe("goblin");
  const s = cae.estado;
  expect(E.salvacionMuerte(s, trucado(12)).estado.muerte.exitos).toBe(1);
  expect(E.salvacionMuerte(s, trucado(1)).estado.muerte.fallos).toBe(2);
  const veinte = E.salvacionMuerte(s, trucado(20)).estado;
  expect([veinte.heroe.pg, veinte.fase]).toEqual([1, "combate"]);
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
});
