// Progreso del tutorial "La Senda del Aventurero": se guarda en el dispositivo y, con sesión,
// pasa a la cuenta (profiles.tutorial) para seguir en otro dispositivo.
import { expect, test, type Page } from "@playwright/test";
import { CLAVE, correoPrueba, entrar, otroDispositivo, principal, registrar, sinRecorrido } from "./ayudantes";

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

test("una cuenta nueva ve la bienvenida; «Ya sé jugar» la salta y entrar después no la vuelve a mostrar", async ({ page }) => {
  await sinRecorrido(page);
  await page.goto("/login?modo=registro");
  const correo = correoPrueba("bienvenida");
  await principal(page).getByLabel("Correo").fill(correo);
  await principal(page).getByLabel("Contraseña", { exact: true }).fill(CLAVE);
  await principal(page).locator("button[type=submit]").click();
  await page.waitForURL(/\/bienvenida$/);
  await expect(principal(page).getByRole("button", { name: /Aprender a jugar D&D/ })).toBeVisible();
  await principal(page).getByRole("button", { name: /Ya sé jugar/ }).click();
  await page.waitForURL(/\/personajes$/);
  expect((await leer(page))?.estado).toBe("omitido");

  // Entrar con esa cuenta en otro dispositivo va directo a personajes.
  const otro = await page.context().browser()!.newPage();
  await entrar(otro, correo);
  await expect(otro).toHaveURL(/\/personajes$/);
  await otro.close();
});

test("«Aprender a jugar D&D» lleva a la Senda y respeta ?siguiente= en las otras opciones", async ({ page }) => {
  await sinRecorrido(page);
  await page.goto("/login?modo=registro&siguiente=%2Fsalas");
  await principal(page).getByLabel("Correo").fill(correoPrueba("aprender"));
  await principal(page).getByLabel("Contraseña", { exact: true }).fill(CLAVE);
  await principal(page).locator("button[type=submit]").click();
  await page.waitForURL(/\/bienvenida\?siguiente=%2Fsalas$/);
  await principal(page).getByRole("button", { name: /Solo enséñame la app/ }).click();
  await page.waitForURL(/\/salas$/);

  await page.goto("/bienvenida");
  await principal(page).getByRole("button", { name: /Aprender a jugar D&D/ }).click();
  await page.waitForURL(/\/aprender$/);
  expect((await leer(page))?.estado).toBe("en_curso");
});
