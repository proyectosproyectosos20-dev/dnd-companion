// Funciones que repiten las pruebas: crear cuentas, personajes y salas.
import { expect, type Browser, type Page } from "@playwright/test";

/** Las pantallas ya visitadas quedan ocultas en la página: siempre buscamos en la visible. */
export const principal = (p: Page) => p.locator("main:visible").first();

/** Correo único para cada prueba (luego se borran con supabase/limpiar_pruebas.sql). */
export const correoPrueba = (quien: string) => `prueba.e2e.${quien}.${Date.now()}${Math.floor(Math.random() * 1000)}@example.com`;
export const CLAVE = "PruebaDicehall123!";

/** Marca el recorrido de la hoja como visto (para que no tape la pantalla en las pruebas). */
export const sinRecorrido = (p: Page) => p.addInitScript(() => localStorage.setItem("dicehall:recorrido:hoja", "visto"));

/** Crea una cuenta nueva, deja la página en "Mis personajes" y devuelve el correo. */
export async function registrar(p: Page, quien: string) {
  await sinRecorrido(p);
  await p.goto("/login?modo=registro");
  const m = principal(p);
  const correo = correoPrueba(quien);
  await m.getByLabel("Correo").fill(correo);
  await m.getByLabel("Contraseña", { exact: true }).fill(CLAVE);
  await m.locator("button[type=submit]").click();
  await pasarBienvenida(p);
  return correo;
}

/** Tras crear la cuenta sale la bienvenida (si el tutorial está sin empezar): "Solo enséñame la app". */
export async function pasarBienvenida(p: Page) {
  await p.waitForURL(/\/(bienvenida|personajes)(\?.*)?$/);
  if (/\/bienvenida/.test(p.url())) {
    await principal(p).getByRole("button", { name: /Solo enséñame la app/ }).click();
  }
  await p.waitForURL(/\/personajes$/);
}

/** Entra con una cuenta que ya existe y deja la página en "Mis personajes". */
export async function entrar(p: Page, correo: string) {
  await sinRecorrido(p);
  await p.goto("/login");
  const m = principal(p);
  await m.getByLabel("Correo").fill(correo);
  await m.getByLabel("Contraseña", { exact: true }).fill(CLAVE);
  await m.locator("button[type=submit]").click();
  await p.waitForURL(/\/personajes$/);
}

/** Abre una página nueva con su propia sesión (como otro dispositivo). */
export async function otroDispositivo(browser: Browser, ancho = 412) {
  const ctx = await browser.newContext({ viewport: { width: ancho, height: 915 }, isMobile: true, hasTouch: true, locale: "es-ES" });
  return ctx.newPage();
}

type Pj = { nombre: string; raza: string; clase: string; habilidades: string[] };

/** Recorre el asistente de 5 pasos con números fijos y deja la página en la hoja nueva. */
export async function crearPersonaje(p: Page, pj: Pj, ruta = "/personajes/nuevo") {
  await p.goto(ruta);
  const m = principal(p);
  const siguiente = () => m.getByRole("button", { name: "Siguiente" }).click();
  await m.getByLabel("Nombre").fill(pj.nombre);
  await m.getByRole("radio", { name: new RegExp("^" + pj.raza) }).click();
  await siguiente();
  await m.getByRole("radio", { name: new RegExp("^" + pj.clase) }).click();
  await siguiente();
  await siguiente(); // atributos: números fijos repartidos según la clase
  for (const h of pj.habilidades) await m.getByRole("checkbox", { name: new RegExp("^" + h) }).click();
  await siguiente();
  await expect(m.getByRole("heading", { name: pj.nombre })).toBeVisible();
  await m.getByRole("button", { name: "Crear personaje" }).click();
}

/** Crea una sala como DM y devuelve su código y su dirección. */
export async function crearSala(p: Page, nombre: string) {
  await p.goto("/salas");
  const m = principal(p);
  await m.getByLabel("Nombre de la sala").fill(nombre);
  await m.getByRole("button", { name: "Crear sala" }).click();
  await p.waitForURL(/\/salas\/[0-9a-f-]{36}$/);
  await expect(principal(p).getByText("● En vivo")).toBeVisible();
  const codigo = (await principal(p).locator(".numero.text-4xl").innerText()).trim();
  return { codigo, url: new URL(p.url()).pathname };
}

/** Entra en una sala con su código y elige el personaje. */
export async function unirseASala(p: Page, codigo: string, personaje?: string) {
  await p.goto("/salas");
  const m = principal(p);
  await m.getByLabel("Código de la sala").fill(codigo.toLowerCase());
  await m.getByRole("button", { name: "Entrar a la sala" }).click();
  await p.waitForURL(/\/salas\/[0-9a-f-]{36}$/);
  if (personaje) {
    await principal(p).getByLabel("Tu personaje en esta sala").selectOption({ label: personaje });
    await expect(principal(p).getByRole("link", { name: "Abrir mi hoja" })).toBeVisible();
  }
  await expect(principal(p).getByText("● En vivo")).toBeVisible();
}

/** La tarjeta de una sección por su título. */
export const tarjeta = (p: Page, titulo: string | RegExp) =>
  principal(p).locator(".tarjeta").filter({ has: p.locator(".tarjeta-titulo", { hasText: titulo }) }).first();
