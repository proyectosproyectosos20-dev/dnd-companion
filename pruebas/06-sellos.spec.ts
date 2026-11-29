// Sellos de raza: cada raza tiene su sello y su archivo existe.
import { expect, test } from "@playwright/test";
import { RAZAS } from "@/lib/reglas";
import { ARCHIVOS_MARCOS, ARCHIVOS_SELLOS, selloDeRaza } from "@/lib/razas/sellos";
import { crearPersonaje, principal, sinRecorrido, tarjeta } from "./ayudantes";

test("cada raza tiene sello, también con los nombres viejos", () => {
  for (const r of RAZAS) {
    expect(selloDeRaza(r.nombre), r.nombre).not.toBeNull();
    expect(selloDeRaza(r.clave), r.clave).not.toBeNull();
  }
  expect(selloDeRaza("Draconato")?.archivo).toBe("/razas/draconato.png");
  expect(selloDeRaza("Tiefling")?.archivo).toBe("/razas/tiefling.png");
  expect(selloDeRaza("Dracónido")?.runa).toBe("ᚦ");
  expect(selloDeRaza("Orco")).toBeNull();
  expect(selloDeRaza("")).toBeNull();
});

test("los 9 sellos y los 9 marcos se sirven", async ({ request }) => {
  expect(ARCHIVOS_SELLOS).toHaveLength(9);
  expect(ARCHIVOS_MARCOS).toHaveLength(9);
  for (const archivo of [...ARCHIVOS_SELLOS, ...ARCHIVOS_MARCOS]) {
    const r = await request.get(archivo);
    expect(r.status(), archivo).toBe(200);
    expect(r.headers()["content-type"], archivo).toMatch(/image\/(png|svg\+xml)/);
  }
});

test("la hoja muestra la cabecera con marco y sello, lo que se te da bien y la barra clara", async ({ page }) => {
  await sinRecorrido(page);
  await crearPersonaje(page, { nombre: "Morwen", raza: "Tiflin", clase: "Brujo", habilidades: ["C. Arcano", "Engaño"] }, "/rapido/nuevo");
  await page.waitForURL(/\/rapido\/hoja$/);
  const hoja = principal(page);

  // Cabecera tipo retrato: marco del tiefling con su sello dentro, nombre y nivel.
  const retrato = hoja.locator(".cabecera-pj-retrato");
  await expect(retrato.locator("img.marco-raza-imagen")).toHaveAttribute("src", "/razas/marcos/marco-tiefling.png");
  await expect(retrato.getByRole("img", { name: "Sello de Tiflin" })).toBeVisible();
  await expect(hoja.getByRole("heading", { name: "Morwen" })).toBeVisible();
  await expect(hoja.locator(".cabecera-pj-nivel")).toHaveText(/1\s*Nivel/);

  // Lo que se te da bien: competencias del brujo (salvaciones de Sabiduría y Carisma) y sus habilidades.
  const fuertes = tarjeta(page, "Lo que se te da bien");
  for (const t of ["Salvación de Carisma", "Salvación de Sabiduría", "Engaño", "C. Arcano"]) await expect(fuertes).toContainText(t);
  await fuertes.getByRole("button", { name: /^Engaño/ }).click();
  await expect(page.locator(".barra .resultado")).toContainText("Engaño", { ignoreCase: true });
  await expect(page.locator(".barra .resultado")).toContainText(/Sacaste \d+ \+ 5 de bono/);

  // El botón de modo va Normal → Ventaja → Desventaja → Normal.
  const modo = page.locator(".barra").getByRole("button", { name: /^Tirada normal/ });
  await modo.click();
  await expect(page.locator(".barra").getByRole("button", { name: /^Tirada ventaja/ })).toBeVisible();
});
