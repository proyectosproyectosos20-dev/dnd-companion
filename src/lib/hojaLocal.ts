// Hoja temporal del modo rápido: un personaje guardado solo en este dispositivo (localStorage),
// sin cuenta. Luego se puede pasar a una cuenta desde /personajes/importar.
import type { Pj } from "@/components/hoja/hoja";
import type { FilaNueva } from "@/components/creador/Asistente";

const CLAVE = "dicehall:hoja-temporal";

const oyentes = new Set<() => void>();
export const suscribir = (f: () => void) => { oyentes.add(f); return () => { oyentes.delete(f); }; };
const avisar = () => oyentes.forEach((f) => f());

let cache: Pj | null | undefined;

export function leerHojaLocal(): Pj | null {
  if (typeof window === "undefined") return null;
  if (cache === undefined) {
    try { cache = JSON.parse(localStorage.getItem(CLAVE) ?? "null"); } catch { cache = null; }
  }
  return cache ?? null;
}
export const leerServidor = () => null;

function escribir(pj: Pj | null) {
  cache = pj;
  if (pj) localStorage.setItem(CLAVE, JSON.stringify(pj));
  else localStorage.removeItem(CLAVE);
  avisar();
}

/** Crea la hoja temporal a partir de lo que devuelve el asistente de creación (reemplaza la anterior). */
export function crearHojaLocal(fila: FilaNueva): Pj {
  const pj: Pj = {
    id: "local",
    alignment: "",
    hp_temp: 0, inspiration: false,
    attacks: [], personality: {}, equipment: "", coins: {}, spells: {}, overrides: {},
    ...fila,
  };
  escribir(pj);
  return pj;
}

/** Aplica cambios a la hoja temporal; siempre sobre la versión más reciente. */
export function actualizarHojaLocal(campos: Partial<Pj>) {
  const actual = leerHojaLocal();
  if (!actual) return false;
  try {
    escribir({ ...actual, ...campos });
    return true;
  } catch {
    return false; // por ejemplo, sin espacio en el dispositivo
  }
}

export const borrarHojaLocal = () => escribir(null);

/** Lo que se inserta en la tabla characters al pasar la hoja a una cuenta. */
export function filaDesdeLocal(pj: Pj) {
  const { id: _id, ...resto } = pj;
  void _id;
  return resto;
}
