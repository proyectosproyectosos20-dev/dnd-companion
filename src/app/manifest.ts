import type { MetadataRoute } from "next";

// Describe Dicehall como app instalable: nombre, colores e iconos.
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "Dicehall",
    short_name: "Dicehall",
    description: "Tu mesa de D&D, en persona o a distancia: hojas de personaje, dados y salas.",
    lang: "es",
    dir: "ltr",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#151120",
    theme_color: "#151120",
    categories: ["games", "entertainment"],
    icons: [
      { src: "/iconos/icono-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/iconos/icono-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/iconos/icono-maskable-192.png", sizes: "192x192", type: "image/png", purpose: "maskable" },
      { src: "/iconos/icono-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "Mis personajes", url: "/personajes", icons: [{ src: "/iconos/icono-192.png", sizes: "192x192" }] },
      { name: "Salas", url: "/salas", icons: [{ src: "/iconos/icono-192.png", sizes: "192x192" }] },
      { name: "Dados", url: "/dados", icons: [{ src: "/iconos/icono-192.png", sizes: "192x192" }] },
    ],
  };
}
