// Historial de tiradas y vibración, compartidos por toda la app y guardados en el dispositivo.
import type { Resultado } from "./dados";

const CLAVE_HISTORIAL = "dicehall:historial";
const CLAVE_VIBRAR = "dicehall:vibrar";
const MAXIMO = 30;

const oyentes = new Set<() => void>();
const avisar = () => oyentes.forEach((f) => f());
export const suscribir = (f: () => void) => { oyentes.add(f); return () => { oyentes.delete(f); }; };

let cache: Resultado[] | null = null;
const VACIO: Resultado[] = [];

export function historial(): Resultado[] {
  if (typeof window === "undefined") return VACIO;
  if (cache) return cache;
  try { cache = JSON.parse(localStorage.getItem(CLAVE_HISTORIAL) ?? "[]"); } catch { cache = []; }
  return cache!;
}
export const historialServidor = () => VACIO;

export function borrarHistorial() {
  cache = [];
  localStorage.removeItem(CLAVE_HISTORIAL);
  avisar();
}

let vibrarCache: boolean | null = null;
export function vibrarActivo() {
  if (typeof window === "undefined") return true;
  vibrarCache ??= localStorage.getItem(CLAVE_VIBRAR) !== "no";
  return vibrarCache;
}
export const vibrarServidor = () => true;
export function cambiarVibrar(si: boolean) {
  vibrarCache = si;
  localStorage.setItem(CLAVE_VIBRAR, si ? "si" : "no");
  avisar();
}
export const puedeVibrar = () => typeof navigator !== "undefined" && "vibrate" in navigator;

/** Guarda la tirada en el historial y vibra según el resultado (si está activado). */
export function registrar(r: Resultado) {
  cache = [r, ...historial()].slice(0, MAXIMO);
  try { localStorage.setItem(CLAVE_HISTORIAL, JSON.stringify(cache)); } catch { /* sin espacio: no pasa nada */ }
  avisar();
  if (vibrarActivo() && puedeVibrar()) {
    navigator.vibrate(r.nat === 20 ? [60, 40, 60, 40, 120] : r.nat === 1 ? [250] : [25]);
  }
}
