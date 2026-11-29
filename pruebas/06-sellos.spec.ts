// Sellos de raza: cada raza tiene su sello y su archivo existe.
import { expect, test } from "@playwright/test";
import { RAZAS } from "@/lib/reglas";
import { ARCHIVOS_MARCOS, ARCHIVOS_SELLOS, selloDeRaza } from "@/lib/razas/sellos";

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
