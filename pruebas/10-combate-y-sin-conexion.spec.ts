// El combate de práctica jugado en pantalla (con dados fijados), la Senda sin conexión y el
// crédito del SRD. Los dados fijados solo funcionan en la app compilada por `npm run pruebas`
// (NEXT_PUBLIC_DADOS_PRUEBA=1); contra Vercel esa prueba se salta.
import { expect, test } from "@playwright/test";
import { principal } from "./ayudantes";

test("combate contra el orco de principio a fin: caer, salvaciones, rescate y victoria", async ({ page }) => {
  test.skip(!!process.env.PRUEBAS_URL, "Los dados fijados solo existen en la app compilada para pruebas.");
  await page.goto("/aprender/primer-combate-2");
  const m = principal(page);
  await m.getByRole("button", { name: "¡Al combate!" }).click(); // guerrero de práctica: CA 16, 12 PG, +5, 1d8+3

  // Orden de los dados: iniciativa (tú 15, orco 2) · atacas 12 y 5 de daño · el orco 18 y 10 de daño
  // (13: caes a 0) · salvaciones 12, 15, 10 (3 éxitos) · tras la clériga, 20 natural y 4 + 4.
  await page.evaluate(() => { (window as unknown as { __dadosPrueba: number[] }).__dadosPrueba = [15, 2, 12, 5, 18, 10, 12, 15, 10, 20, 4, 4]; });
  const narrador = m.locator(".encuentro-narrador");

  await m.getByRole("button", { name: "Tirar iniciativa" }).click();
  await expect(narrador).toContainText("Tú: 15 + 1 = 16. Orco: 2 + 1 = 3. ¡Empiezas tú!");

  await m.getByRole("button", { name: /^Atacar/ }).click();
  await expect(narrador).toContainText("12 + 5 = 17 contra CA 13: ¡impactas! 8 de daño cortante. Al orco le quedan 7 PG.");
  await expect(m.getByText("7/15 PG")).toBeVisible();

  await m.getByRole("button", { name: "Ver el turno del orco" }).click();
  await expect(narrador).toContainText("Agresivo");
  await expect(narrador).toContainText("llegas a 0 PG y caes inconsciente");
  await expect(m.locator(".encuentro-ficha .chip", { hasText: "Inconsciente" })).toBeVisible();

  for (const n of [12, 15, 10]) {
    await m.getByRole("button", { name: "Tirar salvación contra muerte" }).click();
    await expect(narrador).toContainText(`${n}: un éxito.`);
    if (n !== 10) await m.getByRole("button", { name: "Ver el turno del orco" }).click();
  }
  await expect(narrador).toContainText("¡Te estabilizas!");
  await expect(m.getByRole("img", { name: /3 éxitos y 0 fallos/ })).toBeVisible();

  await m.getByRole("button", { name: "¡Que llegue la clériga!" }).click();
  await expect(narrador).toContainText("recuperas 1 PG");
  await m.getByRole("button", { name: /^Atacar/ }).click();

  const victoria = m.locator(".encuentro-victoria");
  await expect(victoria.getByRole("heading", { name: "¡Victoria!" })).toBeVisible();
  await expect(victoria).toContainText("¡20 natural! Impacto crítico");
  await expect(victoria).toContainText("11 de daño cortante. ¡El orco cae derrotado!");
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem("dicehall:tutorial") ?? "{}").hechas)).toContain("primer-combate-2");

  await victoria.getByRole("button", { name: "Repetir combate" }).click();
  await expect(m.getByRole("button", { name: "Tirar iniciativa" })).toBeVisible();
});

test("sin conexión, /aprender y una lección abren desde la caché del service worker", async ({ page, context }) => {
  test.skip(!!process.env.PRUEBAS_URL, "Se prueba con la app local recién compilada.");
  await page.goto("/");
  await page.evaluate(async () => { await navigator.serviceWorker.ready; });
  // Espera a que el service worker haya guardado la Senda y sus lecciones.
  await expect.poll(() => page.evaluate(async () => {
    const nombre = (await caches.keys()).find((n) => n.startsWith("dicehall-"));
    if (!nombre) return 0;
    const claves = await (await caches.open(nombre)).keys();
    return claves.filter((r) => new URL(r.url).pathname.startsWith("/aprender")).length;
  }), { timeout: 30_000 }).toBeGreaterThanOrEqual(28); // el mapa + 27 lecciones

  await context.setOffline(true);
  await page.goto("/aprender");
  await expect(principal(page).getByRole("heading", { name: "La Senda del Aventurero" })).toBeVisible();
  await expect(principal(page).locator(".senda-piedra")).toHaveCount(27);
  await page.goto("/aprender/d20-3");
  await expect(principal(page).getByRole("heading", { name: "Ventaja y desventaja" })).toBeVisible();
  await principal(page).getByRole("button", { name: "Lección completada" }).click();
  await expect(principal(page).getByText("¡Lección completada!")).toBeVisible();
  await context.setOffline(false);
});

test("el crédito del SRD 5.1 aparece en /aprender y en /como-jugar", async ({ page }) => {
  for (const ruta of ["/aprender", "/como-jugar"]) {
    await page.goto(ruta);
    const credito = principal(page).locator(`footer[aria-label="Créditos de las reglas"]`);
    await expect(credito, ruta).toContainText('System Reference Document 5.1 ("SRD 5.1") by Wizards of the Coast LLC');
    await expect(credito, ruta).toContainText("Creative Commons Attribution 4.0 International License");
    await expect(credito.getByRole("link", { name: "SRD 5.1 ›" })).toHaveAttribute("href", "https://dnd.wizards.com/resources/systems-reference-document");
    await expect(credito.getByRole("link", { name: "Licencia CC BY 4.0 ›" })).toHaveAttribute("href", "https://creativecommons.org/licenses/by/4.0/legalcode");
  }
});
