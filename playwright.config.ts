// Configuración de las pruebas automáticas de Dicehall (Playwright).
// Ejecutar:  npm run pruebas            → compila la app, la arranca y prueba todo
//            npm run pruebas:vercel     → prueba la versión publicada en Vercel
import { existsSync } from "node:fs";
import { defineConfig, devices } from "@playwright/test";

// Las pruebas de seguridad usan las llaves públicas de Supabase de .env.local.
if (existsSync(".env.local")) process.loadEnvFile(".env.local");

const PUERTO = 3100;
// "npm run pruebas:vercel" prueba la web publicada (se detecta por el nombre del script,
// así funciona igual en Windows y en Linux); PRUEBAS_URL permite probar cualquier otra.
const urlExterna = process.env.PRUEBAS_URL
  ?? (process.env.npm_lifecycle_event === "pruebas:vercel" ? "https://dnd-companion-lac.vercel.app" : undefined);

export default defineConfig({
  testDir: "./pruebas",
  timeout: 120_000,
  expect: { timeout: 20_000 },
  // De una en una: varias usan dos cuentas a la vez y Supabase gratis tiene límites.
  workers: 1,
  fullyParallel: false,
  retries: process.env.CI ? 1 : 0,
  reporter: [["list"], ["html", { open: "never", outputFolder: "pruebas-informe" }]],
  use: {
    baseURL: urlExterna ?? `http://localhost:${PUERTO}`,
    ...devices["Pixel 7"], // un celular Android, como el de los jugadores
    locale: "es-ES",
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  webServer: urlExterna ? undefined : {
    // NEXT_PUBLIC_DADOS_PRUEBA=1: permite fijar los dados del combate de práctica (solo aquí).
    // La variable va en `env` (no delante del comando) para que funcione también en Windows.
    command: `npm run build && npx next start -p ${PUERTO}`,
    env: { NEXT_PUBLIC_DADOS_PRUEBA: "1" },
    url: `http://localhost:${PUERTO}`,
    reuseExistingServer: true,
    timeout: 300_000,
  },
});
