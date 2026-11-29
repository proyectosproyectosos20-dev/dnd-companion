// Modo rápido: sin cuenta, todo guardado en el dispositivo.
import { expect, test } from "@playwright/test";
import { crearPersonaje, principal, sinRecorrido } from "./ayudantes";

test("hoja temporal sin cuenta que se mantiene al recargar", async ({ page }) => {
  await sinRecorrido(page);
  await page.goto("/");
  await principal(page).getByRole("link", { name: /Jugar rápido/ }).click();
  await page.waitForURL(/\/rapido$/);
  await crearPersonaje(page, { nombre: "Rook", raza: "Semiorco", clase: "Bárbaro", habilidades: ["Atletismo", "Supervivencia"] }, "/rapido/nuevo");
  await page.waitForURL(/\/rapido\/hoja$/);
  await expect(principal(page).getByText("Hoja temporal:")).toBeVisible();

  await page.getByRole("tab", { name: /Combate/ }).click();
  await principal(page).getByRole("button", { name: "Recibir daño" }).click();
  await principal(page).locator("#cantidad").fill("2");
  await principal(page).locator("#cantidad").press("Enter");
  const vida = await principal(page).locator(".text-6xl").innerText();

  await page.reload();
  await page.getByRole("tab", { name: /Combate/ }).click();
  await expect(principal(page).locator(".text-6xl")).toHaveText(vida);

  await page.goto("/rapido");
  await expect(principal(page).getByText("Rook")).toBeVisible();
});

test("la bandeja de dados entiende fórmulas y avisa si no", async ({ page }) => {
  await page.goto("/rapido");
  const m = principal(page);
  await m.getByLabel("Fórmula de dados").fill("2d6+3");
  await m.getByRole("button", { name: "Tirar", exact: true }).click();
  await expect(m.locator(".bandeja-resultado")).toContainText(/2d6 \(\d, \d\) \+ 3/);
  await m.getByLabel("Fórmula de dados").fill("esto no");
  await m.getByRole("button", { name: "Tirar", exact: true }).click();
  await expect(page.locator(".aviso").last()).toContainText("No entiendo");
});
