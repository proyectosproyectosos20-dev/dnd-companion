// La Senda del Aventurero de punta a punta: sin cuenta, con cuenta y en Perfil.
import { expect, test } from "@playwright/test";
import { principal, registrar } from "./ayudantes";

const TOTAL = 27; // lecciones de la Senda

test("sin cuenta: /aprender funciona y el progreso queda guardado en el dispositivo", async ({ page }) => {
  await page.goto("/aprender");
  const m = principal(page);
  await expect(m.getByRole("heading", { name: "La Senda del Aventurero" })).toBeVisible();
  await expect(m.locator(".senda-piedra")).toHaveCount(TOTAL);
  await expect(m.locator(".senda-piedra.siguiente")).toHaveAttribute("href", "/aprender/mesa-1");

  await m.getByRole("link", { name: /^Empezar la Senda/ }).click();
  await page.waitForURL(/\/aprender\/mesa-1$/);
  await principal(page).getByRole("button", { name: "Lección completada" }).click();
  await principal(page).getByRole("link", { name: "Volver a la Senda" }).click();
  await page.waitForURL(/\/aprender$/);

  const piedra = principal(page).locator('.senda-piedra[href="/aprender/mesa-1"]');
  await expect(piedra).toHaveClass(/hecha/);
  await expect(piedra).toHaveAttribute("aria-label", /, hecha$/);
  await expect(principal(page).locator('.senda-piedra[href="/aprender/mesa-2"]')).toHaveClass(/siguiente/);
  await expect(principal(page).getByText(`1 de ${TOTAL} · 4 %`)).toBeVisible();

  // Al recargar sigue ahí (guardado en el dispositivo).
  await page.reload();
  await expect(principal(page).locator('.senda-piedra[href="/aprender/mesa-1"]')).toHaveClass(/hecha/);
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem("dicehall:tutorial") ?? "{}").hechas)).toEqual(["mesa-1"]);
});

test("con cuenta: completar una lección enciende su piedra y Perfil muestra el porcentaje", async ({ page }) => {
  await registrar(page, "senda");
  await page.goto("/aprender/mesa-1");
  await principal(page).getByRole("button", { name: "Lección completada" }).click();
  await principal(page).getByRole("link", { name: "Siguiente lección" }).click();
  await page.waitForURL(/\/aprender\/mesa-2$/);
  await principal(page).getByRole("button", { name: "Lección completada" }).click();

  await page.goto("/aprender");
  for (const id of ["mesa-1", "mesa-2"]) await expect(principal(page).locator(`.senda-piedra[href="/aprender/${id}"]`)).toHaveClass(/hecha/);
  await expect(principal(page).getByText(`2 de ${TOTAL} · 7 %`)).toBeVisible();

  await page.goto("/perfil");
  const senda = principal(page).locator(".tarjeta").filter({ hasText: "La Senda del Aventurero" });
  await expect(senda).toContainText("7 %");
  await expect(senda.getByRole("link", { name: "Continuar" })).toHaveAttribute("href", "/aprender/mesa-3");
});
