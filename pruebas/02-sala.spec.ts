// Sala con dos dispositivos: el DM y un jugador.
import { expect, test } from "@playwright/test";
import { crearPersonaje, crearSala, otroDispositivo, principal, registrar, tarjeta, unirseASala } from "./ayudantes";

test("el jugador se une con el código y todos ven tiradas y chat en vivo", async ({ page: dm, browser }) => {
  const jugador = await otroDispositivo(browser);
  await registrar(dm, "dm");
  await registrar(jugador, "jugador");
  const sala = await crearSala(dm, "Prueba automática");

  await crearPersonaje(jugador, { nombre: "Lyra", raza: "Elfo", clase: "Mago", habilidades: ["C. Arcano", "Historia"] });
  await jugador.waitForURL(/\/personajes\/[0-9a-f-]{36}$/);
  const hojaLyra = new URL(jugador.url()).pathname;
  await unirseASala(jugador, sala.codigo, "Lyra");

  // El DM ve entrar a Lyra sin recargar (presencia).
  await expect(tarjeta(dm, /^Jugadores/)).toContainText("Lyra");

  // Tirada en la bandeja de la sala → el DM la ve.
  await principal(jugador).getByRole("button", { name: "Tirar d20" }).click();
  await expect(tarjeta(dm, "La mesa: chat")).toContainText(/Lyra · d20/);

  // Chat en los dos sentidos.
  await principal(jugador).getByLabel("Mensaje para la sala").fill("¡Hola, DM!");
  await principal(jugador).getByRole("button", { name: "Enviar" }).click();
  await expect(tarjeta(dm, "La mesa: chat")).toContainText("¡Hola, DM!");
  await principal(dm).getByLabel("Mensaje para la sala").fill("Bienvenida, Lyra");
  await principal(dm).getByRole("button", { name: "Enviar" }).click();
  await expect(tarjeta(jugador, "La mesa: chat")).toContainText("Bienvenida, Lyra");

  // Una tirada hecha en la hoja también llega a la sala.
  await jugador.goto(hojaLyra);
  await principal(jugador).getByRole("button", { name: /^Inteligencia/ }).click();
  await expect(tarjeta(dm, "La mesa: chat")).toContainText(/Lyra · Inteligencia/);

  await jugador.context().close();
});

test("la tirada secreta del DM no la ve el jugador", async ({ page: dm, browser }) => {
  const jugador = await otroDispositivo(browser);
  await registrar(dm, "dm");
  await registrar(jugador, "jugador");
  const sala = await crearSala(dm, "Secretos");
  await unirseASala(jugador, sala.codigo);

  await principal(dm).getByLabel(/Tirada secreta/).check();
  await principal(dm).getByRole("button", { name: "Tirar d12" }).click();
  await principal(dm).getByLabel(/Tirada secreta/).uncheck();
  await principal(dm).getByRole("button", { name: "Tirar d8" }).click();

  await expect(tarjeta(dm, "La mesa: chat")).toContainText("Secreta");
  await expect(tarjeta(jugador, "La mesa: chat")).toContainText("DM · d8");
  await expect(tarjeta(jugador, "La mesa: chat")).not.toContainText("d12");
  await jugador.context().close();
});

test("iniciativa compartida: el jugador tira, el DM añade un monstruo y pasa turnos", async ({ page: dm, browser }) => {
  const jugador = await otroDispositivo(browser);
  await registrar(dm, "dm");
  await registrar(jugador, "jugador");
  const sala = await crearSala(dm, "Combate");
  await crearPersonaje(jugador, { nombre: "Kira", raza: "Mediano", clase: "Pícaro", habilidades: ["Sigilo", "Acrobacias", "Engaño", "Investigación"] });
  await jugador.waitForURL(/\/personajes\/[0-9a-f-]{36}$/);
  await unirseASala(jugador, sala.codigo, "Kira");

  await principal(jugador).getByRole("button", { name: /^Tirar iniciativa/ }).click();
  await expect(tarjeta(dm, "Iniciativa")).toContainText("Kira");

  await principal(dm).getByLabel("Nombre del monstruo").fill("Goblin");
  await principal(dm).getByLabel("Bono de iniciativa del monstruo").fill("2");
  await principal(dm).getByRole("button", { name: "Añadir", exact: true }).click();
  await expect(tarjeta(jugador, "Iniciativa")).toContainText("Goblin");

  await principal(dm).getByRole("button", { name: "Empezar combate" }).click();
  await expect(tarjeta(jugador, "Iniciativa")).toContainText("Ronda 1", { ignoreCase: true });
  // Pasa turnos hasta que le toque a Kira (como mucho 2).
  for (let i = 0; i < 2 && !(await tarjeta(jugador, "Iniciativa").innerText()).includes("¡Es tu turno!"); i++) {
    await principal(dm).getByRole("button", { name: "Siguiente turno ▶" }).click();
    await jugador.waitForTimeout(1500);
  }
  await expect(tarjeta(jugador, "Iniciativa")).toContainText("¡Es tu turno!");
  await jugador.context().close();
});
