// Progreso del tutorial "La Senda del Aventurero": se guarda en el dispositivo y, con sesión,
// pasa a la cuenta (profiles.tutorial) para seguir en otro dispositivo.
import { expect, test, type Page } from "@playwright/test";
import { CLAVE, correoPrueba, crearPersonaje, entrar, otroDispositivo, principal, registrar, sinRecorrido } from "./ayudantes";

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
  await expect(principal(page).getByRole("heading", { name: "La Senda del Aventurero" })).toBeVisible();
  await expect(principal(page).getByRole("link", { name: /^Empezar la Senda/ })).toBeVisible();
  expect((await leer(page))?.estado).toBe("en_curso");
});

test("la tarjeta de la Senda en Perfil: avance, Continuar y Empezar de cero", async ({ page }) => {
  await registrar(page, "perfil");
  await page.goto("/perfil");
  const senda = principal(page).locator(".tarjeta").filter({ hasText: "La Senda del Aventurero" });
  await expect(senda).toContainText("0 %");
  await expect(senda.getByRole("link", { name: "Empezar" })).toHaveAttribute("href", "/aprender/mesa-1");
  await expect(senda.getByRole("button", { name: "Empezar de cero" })).toHaveCount(0);

  await poner(page, ["mesa-1", "mesa-2"]);
  await page.reload();
  await expect(senda).toContainText("Vas por «Cómo fluye una partida»");
  await expect(senda.getByRole("link", { name: "Continuar" })).toHaveAttribute("href", "/aprender/mesa-3");

  await senda.getByRole("button", { name: "Empezar de cero" }).click();
  await expect(senda).toContainText("2 lecciones hechas");
  await senda.getByRole("button", { name: "Cancelar" }).click();
  await expect(senda).toContainText("Vas por");
  await senda.getByRole("button", { name: "Empezar de cero" }).click();
  await senda.getByRole("button", { name: "Sí, empezar de cero" }).click();
  await expect(senda).toContainText("0 %");
  expect((await leer(page))?.hechas).toEqual([]);
  await expect(principal(page).getByRole("button", { name: "Repetir el recorrido de la hoja" })).toBeVisible();
});

test("cada tema de «Aprende más» apunta a una lección que existe", async () => {
  const { TEMAS } = await import("@/lib/tutorial/enlaces");
  const { CAPITULOS } = await import("@/lib/tutorial/contenido");
  const ids = new Set(CAPITULOS.flatMap((c) => c.lecciones.map((l) => l.id)));
  for (const [tema, id] of Object.entries(TEMAS)) expect(ids.has(id), `${tema} → ${id}`).toBe(true);
});

test("mantener pulsado un valor de la hoja ofrece «Aprende más» y lleva a su lección", async ({ page }) => {
  await sinRecorrido(page);
  await crearPersonaje(page, { nombre: "Pip", raza: "Mediano", clase: "Pícaro", habilidades: ["Sigilo", "Acrobacias", "Engaño", "Percepción"] }, "/rapido/nuevo");
  await page.waitForURL(/\/rapido\/hoja$/);
  // Solo 3 cuadros a la vista; competencia y percepción pasiva van plegadas en "Más datos".
  const m = principal(page);
  await expect(m.getByText("Bono de competencia", { exact: true })).toBeHidden();
  await m.getByText("Más datos", { exact: true }).click();
  await expect(m.getByText("Bono de competencia", { exact: true })).toBeVisible();
  await expect(m.getByText("Percepción pasiva", { exact: true })).toBeVisible();

  // Tocar "Defensa" (no tira dados) abre su explicación.
  const ca = m.locator(".tarjeta").filter({ hasText: /^Defensa/ }).first();
  await ca.click();
  const dialogo = page.getByRole("dialog", { name: "Clase de armadura (CA)" });
  await expect(dialogo).toBeVisible();
  await dialogo.getByRole("link", { name: "Aprende más en la Senda ›" }).click();
  await page.waitForURL(/\/aprender\/hoja-5$/);
  await expect(principal(page).getByRole("heading", { name: "Vida, armadura y velocidad" })).toBeVisible();

  // Accesos a la Senda en Cómo jugar y en Jugar rápido.
  await page.goto("/como-jugar");
  await expect(principal(page).getByRole("link", { name: /¿Prefieres aprender paso a paso\?/ })).toHaveAttribute("href", "/aprender");
  await page.goto("/rapido");
  await expect(principal(page).getByRole("link", { name: /Aprende a jugar paso a paso/ })).toHaveAttribute("href", "/aprender");
});
