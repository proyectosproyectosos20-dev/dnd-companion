// Progreso del tutorial "La Senda del Aventurero": se guarda en el dispositivo y, con sesión,
// pasa a la cuenta (profiles.tutorial) para seguir en otro dispositivo.
import { expect, test, type Page } from "@playwright/test";
import { entrar, otroDispositivo, registrar } from "./ayudantes";

const leer = (p: Page) => p.evaluate(() => JSON.parse(localStorage.getItem("dicehall:tutorial") ?? "null"));
const poner = (p: Page, hechas: string[]) => p.evaluate((h) => localStorage.setItem("dicehall:tutorial", JSON.stringify({
  ...JSON.parse(localStorage.getItem("dicehall:tutorial") ?? "{}"),
  estado: "en_curso", hechas: h, ultima: h.at(-1), actualizado: new Date().toISOString(),
})), hechas);

test("el progreso del tutorial pasa de un dispositivo a otro con la misma cuenta", async ({ page: a, browser }) => {
  // Dispositivo A, todavía sin cuenta: dos lecciones hechas solo en el dispositivo.
  await a.goto("/");
  await poner(a, ["mesa-1", "d20-1"]);

  // Al crear la cuenta, ese progreso se suma a la cuenta.
  const correo = await registrar(a, "tutorial");
  await expect.poll(async () => (await leer(a))?.cuenta, { timeout: 15_000 }).toBeTruthy();

  // Dispositivo B, misma cuenta: recibe las dos lecciones.
  const b = await otroDispositivo(browser);
  await entrar(b, correo);
  await expect.poll(async () => (await leer(b))?.hechas ?? [], { timeout: 15_000 }).toEqual(["mesa-1", "d20-1"]);

  // B termina otra lección; al recargar se sube a la cuenta.
  await poner(b, ["mesa-1", "d20-1", "hoja-1"]);
  await b.reload();

  // A la recibe al volver a cargar.
  await expect.poll(async () => {
    await a.reload();
    await a.waitForTimeout(1500);
    return (await leer(a))?.hechas ?? [];
  }, { timeout: 30_000 }).toEqual(["mesa-1", "d20-1", "hoja-1"]);

  await b.context().close();
});
