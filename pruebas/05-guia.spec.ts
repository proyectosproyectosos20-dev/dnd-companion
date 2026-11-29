// Guía "Cómo jugar" y recorrido de la hoja para principiantes.
import { expect, test } from "@playwright/test";
import { crearPersonaje, principal } from "./ayudantes";

test("la guía Cómo jugar se abre desde el inicio y tiene todas las secciones", async ({ page }) => {
  await page.goto("/");
  await principal(page).getByRole("link", { name: "¿Cómo se juega?" }).click();
  await page.waitForURL(/\/como-jugar$/);
  for (const s of ["¿Qué es esto?", "Tu hoja", "Cómo tirar", "Jugar en una sala", "En combate", "Palabras raras"]) {
    await expect(principal(page).getByRole("heading", { name: s })).toBeVisible();
  }
});

test("el recorrido aparece la primera vez que se abre una hoja y no la segunda", async ({ page }) => {
  // Hoja temporal (sin cuenta) para no depender de Supabase.
  await crearPersonaje(page, { nombre: "Novata", raza: "Humano", clase: "Guerrero", habilidades: ["Atletismo", "Historia"] }, "/rapido/nuevo");
  await page.waitForURL(/\/rapido\/hoja$/);
  const recorrido = page.getByRole("dialog");
  await expect(recorrido).toContainText("¡Esta es tu hoja!");
  await recorrido.getByRole("button", { name: "Siguiente" }).click();
  await expect(recorrido).toContainText("Tus 6 atributos");
  await expect(page.locator(".recorrido-foco")).toBeVisible(); // ilumina las piedras
  for (let i = 0; i < 5; i++) await recorrido.getByRole("button", { name: "Siguiente" }).click();
  await expect(recorrido).toContainText("Mantén pulsado para aprender");
  await recorrido.getByRole("button", { name: "¡A jugar!" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);

  await page.reload();
  await expect(principal(page).getByRole("heading", { name: "Novata" })).toBeVisible();
  await expect(page.locator(".recorrido")).toHaveCount(0);
});
