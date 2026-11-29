// Sellos de raza (iconos dorados tallados en public/razas/) y la runa de cada raza.
// Las claves son las de RAZAS en lib/reglas; los archivos usan los nombres del diseño
// original ("draconato", "tiefling"), por eso no siempre coinciden.
import { raza } from "@/lib/reglas";

export type SelloRaza = { clave: string; archivo: string; runa: string };

export const SELLOS: Record<string, SelloRaza> = {
  enano: { clave: "enano", archivo: "/razas/enano.png", runa: "ᛏ" },
  elfo: { clave: "elfo", archivo: "/razas/elfo.png", runa: "ᛇ" },
  mediano: { clave: "mediano", archivo: "/razas/mediano.png", runa: "ᛟ" },
  humano: { clave: "humano", archivo: "/razas/humano.svg", runa: "ᛗ" },
  draconido: { clave: "draconido", archivo: "/razas/draconato.png", runa: "ᚦ" },
  gnomo: { clave: "gnomo", archivo: "/razas/gnomo.png", runa: "ᚲ" },
  semielfo: { clave: "semielfo", archivo: "/razas/semielfo.png", runa: "ᚹ" },
  semiorco: { clave: "semiorco", archivo: "/razas/semiorco.png", runa: "ᛒ" },
  tiflin: { clave: "tiflin", archivo: "/razas/tiefling.png", runa: "ᛉ" },
};

/** Lista de archivos (para guardarlos sin conexión). */
export const ARCHIVOS_SELLOS = Object.values(SELLOS).map((s) => s.archivo);

/**
 * Sello de una raza a partir de su nombre o clave ("Enano", "elfo"…).
 * Acepta los nombres viejos ("Draconato", "Tiefling"). Devuelve null si la raza no existe.
 */
export function selloDeRaza(nombre: string | null | undefined): SelloRaza | null {
  if (!nombre) return null;
  const r = raza(nombre);
  return r ? SELLOS[r.clave] ?? null : null;
}
