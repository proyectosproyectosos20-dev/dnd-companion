import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  experimental: {
    agentFeedback: true,
  },
  cacheComponents: true,
  // Dados fijados del combate de práctica: solo "1" al compilar las pruebas (playwright.config.ts).
  // Con "0" por defecto, el código de prueba se elimina al compilar la app publicada.
  env: { NEXT_PUBLIC_DADOS_PRUEBA: process.env.NEXT_PUBLIC_DADOS_PRUEBA === "1" ? "1" : "0" },
  // El service worker nunca debe quedarse guardado en caché, para que las versiones nuevas lleguen.
  async headers() {
    return [
      {
        source: "/sw.js",
        headers: [
          { key: "Cache-Control", value: "no-cache, no-store, must-revalidate" },
          { key: "Content-Type", value: "application/javascript; charset=utf-8" },
        ],
      },
    ];
  },
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
