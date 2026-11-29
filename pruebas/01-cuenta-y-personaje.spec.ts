// Cuenta nueva, creador de personajes y hoja.
import { expect, test } from "@playwright/test";
import { CLAVE, correoPrueba, crearPersonaje, principal, sinRecorrido } from "./ayudantes";

test("crear cuenta, crear un personaje y tirar desde su hoja", async ({ page }) => {
  await sinRecorrido(page);
  const correo = correoPrueba("cuenta");
  await page.goto("/");
  await principal(page).getByRole("link", { name: "Crear cuenta" }).click();
  await expect(principal(page).getByRole("heading", { name: "Crear cuenta" })).toBeVisible();
  await principal(page).getByLabel("Correo").fill(correo);
  await principal(page).getByLabel("Contraseña", { exact: true }).fill(CLAVE);
  await principal(page).locator("button[type=submit]").click();
  await page.waitForURL(/\/personajes$/);
  await expect(principal(page).getByText("Aún no tienes personajes")).toBeVisible();

  // Enano de las colinas guerrero: CON 14 + 2 = 16 → vida 10 + 3 + 1 (Dureza enana) = 14.
  await crearPersonaje(page, { nombre: "Thorin", raza: "Enano", clase: "Guerrero", habilidades: ["Atletismo", "Intimidación"] });
  await page.waitForURL(/\/personajes\/[0-9a-f-]{36}$/);
  const hoja = principal(page);
  await expect(hoja.getByRole("heading", { name: "Thorin" })).toBeVisible();
  // Cabecera tipo retrato: marco del enano, "Enano · Guerrero" y el nivel en su piedra.
  await expect(hoja.getByText("Enano · Guerrero", { exact: true })).toBeVisible();
  await expect(hoja.locator(".cabecera-pj-nivel")).toHaveText(/1\s*Nivel/);
  await expect(hoja.locator(".cabecera-pj-retrato img").first()).toHaveAttribute("src", "/razas/marcos/marco-enano.png");
  await expect(hoja.getByRole("button", { name: /^Vida 14 de 14/ })).toBeVisible();

  // Tocar la piedra de Fuerza tira 1d20 + 2 y lo muestra abajo.
  await hoja.getByRole("button", { name: /^Fuerza/ }).click();
  await expect(page.locator(".barra .resultado")).toContainText("Fuerza", { ignoreCase: true });
  await expect(page.locator(".barra .resultado")).toContainText(/Sacaste \d+ \+ 2 de bono/);
});

test("la vida y las condiciones se guardan al recargar", async ({ page }) => {
  await sinRecorrido(page);
  await page.goto("/login?modo=registro");
  await principal(page).getByLabel("Correo").fill(correoPrueba("vida"));
  await principal(page).getByLabel("Contraseña", { exact: true }).fill(CLAVE);
  await principal(page).locator("button[type=submit]").click();
  await page.waitForURL(/\/personajes$/);
  await crearPersonaje(page, { nombre: "Brisa", raza: "Humano", clase: "Bardo", habilidades: ["Acrobacias", "Persuasión", "Interpretación"] });
  await page.waitForURL(/\/personajes\/[0-9a-f-]{36}$/);

  await page.getByRole("tab", { name: /Combate/ }).click();
  const m = principal(page);
  const vidaAntes = Number(await m.locator(".text-6xl").innerText());
  await m.getByRole("button", { name: "Recibir daño" }).click();
  await m.locator("#cantidad").fill("3");
  await m.locator("#cantidad").press("Enter");
  await expect(m.locator(".text-6xl")).toHaveText(String(vidaAntes - 3));
  await m.getByRole("button", { name: "Envenenado" }).click();
  await expect(m.getByRole("button", { name: "Envenenado" })).toHaveAttribute("aria-pressed", "true");

  await page.waitForTimeout(800); // deja terminar el guardado
  await page.reload();
  await page.getByRole("tab", { name: /Combate/ }).click();
  await expect(principal(page).locator(".text-6xl")).toHaveText(String(vidaAntes - 3));
  await expect(principal(page).getByRole("button", { name: "Envenenado" })).toHaveAttribute("aria-pressed", "true");
});

test("entrar con una contraseña equivocada muestra un error claro", async ({ page }) => {
  await page.goto("/login");
  await principal(page).getByLabel("Correo").fill("prueba.e2e.noexiste@example.com");
  await principal(page).getByLabel("Contraseña", { exact: true }).fill("incorrecta123");
  await principal(page).locator("button[type=submit]").click();
  await expect(principal(page).getByRole("alert")).toHaveText("El correo o la contraseña no son correctos.");
});
