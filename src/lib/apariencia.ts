// Colores y emblemas que cada jugador elige para su personaje.
// Se guardan en characters.details como { color, emblema }.

export const COLORES = [
  { clave: "oro", nombre: "Oro", claro: "#e4c26a", oscuro: "#8a6a28" },
  { clave: "turquesa", nombre: "Turquesa", claro: "#a8f0e4", oscuro: "#3e8f85" },
  { clave: "rubi", nombre: "Rubí", claro: "#f0a0a0", oscuro: "#8a2f3a" },
  { clave: "amatista", nombre: "Amatista", claro: "#c9b0f5", oscuro: "#5b3d8f" },
  { clave: "esmeralda", nombre: "Esmeralda", claro: "#9fe6ae", oscuro: "#2f7a46" },
  { clave: "zafiro", nombre: "Zafiro", claro: "#a0c4f5", oscuro: "#2f4f8f" },
  { clave: "plata", nombre: "Plata", claro: "#e6e6ee", oscuro: "#6f6f80" },
] as const;

// "raza" es el sello de su raza (public/razas/), "inicial" la primera letra del nombre
// y el resto son runas del futhark antiguo.
export const EMBLEMAS = ["raza", "inicial", "ᚢ", "ᚱ", "ᛁ", "ᚨ", "ᛞ", "ᚠ", "ᛟ", "ᛉ", "ᛏ", "ᛊ", "ᚦ", "ᛗ"];

export type Apariencia = { color?: string; emblema?: string };

export const color = (clave?: string) => COLORES.find((c) => c.clave === clave) ?? COLORES[0];

/** Lo que se dibuja dentro del emblema. */
export function simbolo(nombre: string, emblema?: string) {
  if (!emblema || emblema === "inicial" || emblema === "raza") return (nombre.trim()[0] ?? "?").toUpperCase();
  return emblema;
}
