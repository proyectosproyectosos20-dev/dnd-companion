// Fase C (docs/PLAN_CUENTAS.md): login con Google y página de vuelta /auth/callback.
// El inicio de sesión real con Google no se puede automatizar; se prueba que el botón lleva a Google.
import { expect, test } from "@playwright/test";
import { principal } from "./ayudantes";

test("«Continuar con Google» lleva a Supabase/Google con la vuelta a /auth/callback", async ({ page }) => {
  test.skip(process.env.NEXT_PUBLIC_LOGIN_GOOGLE !== "1", "Google no está activado en .env.local");
  await page.goto("/login");
  const boton = principal(page).getByRole("button", { name: /Continuar con Google/ });
  await expect(boton).toBeVisible();

  // No se llega a abrir Google: basta con ver a dónde intenta ir.
  const peticion = page.waitForRequest((r) => r.url().includes("/auth/v1/authorize"));
  await page.route("**/auth/v1/authorize**", (r) => r.abort());
  await boton.click();
  const url = new URL((await peticion).url());
  expect(url.searchParams.get("provider")).toBe("google");
  expect(url.searchParams.get("redirect_to")).toContain("/auth/callback?siguiente=%2Fpersonajes");
});

test("/auth/callback con un enlace vencido o cancelado lo explica y ofrece volver a entrar", async ({ page }) => {
  await page.goto("/auth/callback?error=access_denied");
  const m = principal(page);
  await expect(m.getByRole("heading", { name: /No pudimos entrar/ })).toBeVisible();
  await m.getByRole("link", { name: "Ir a entrar" }).click();
  await page.waitForURL(/\/login$/);
});
