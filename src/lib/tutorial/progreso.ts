// Progreso de "La Senda del Aventurero", guardado en el dispositivo (localStorage).
// Funciona sin cuenta y sin internet. En el paso T2 se copiará también a la cuenta.
import { useSyncExternalStore } from "react";
import { useMontado } from "@/components/useMontado";
import { CAPITULOS } from "./contenido";
import type { Capitulo, Leccion } from "./tipos";

export type EstadoTutorial = "pendiente" | "omitido" | "en_curso" | "completado";

export type Progreso = {
  estado: EstadoTutorial;
  /** Ids de las lecciones terminadas (en el orden en que se terminaron). */
  hechas: string[];
  /** Última lección abierta, para "Seguir donde lo dejé". */
  ultima?: string;
  /** Fecha ISO del último cambio (para saber cuál es más nuevo al sincronizar). */
  actualizado: string;
};

const CLAVE = "dicehall:tutorial";
const INICIAL: Progreso = { estado: "pendiente", hechas: [], actualizado: "1970-01-01T00:00:00.000Z" };

/** Todas las lecciones en orden, con su capítulo. */
const TODAS = CAPITULOS.flatMap((capitulo) => capitulo.lecciones.map((leccion) => ({ capitulo, leccion })));
const IDS = new Set(TODAS.map((x) => x.leccion.id));

// ----- Almacén en memoria + avisos (como lib/bandeja.ts) -----
const oyentes = new Set<() => void>();
const avisar = () => oyentes.forEach((f) => f());
let cache: Progreso | null = null;

function suscribir(f: () => void) {
  oyentes.add(f);
  // Si cambia en otra pestaña, se vuelve a leer.
  const otraPestana = (e: StorageEvent) => { if (e.key === CLAVE) { cache = null; f(); } };
  window.addEventListener("storage", otraPestana);
  return () => { oyentes.delete(f); window.removeEventListener("storage", otraPestana); };
}

/** Lee el progreso guardado (o el inicial si no hay nada o está dañado). */
export function leerProgreso(): Progreso {
  if (typeof window === "undefined") return INICIAL;
  if (cache) return cache;
  try {
    const p = JSON.parse(localStorage.getItem(CLAVE) ?? "null");
    cache = p && Array.isArray(p.hechas) && typeof p.estado === "string" ? { ...INICIAL, ...p } : INICIAL;
  } catch {
    cache = INICIAL;
  }
  return cache!;
}

/** Guarda el progreso tal cual (pone la fecha de ahora). */
export function guardarProgreso(p: Progreso) {
  cache = { ...p, actualizado: new Date().toISOString() };
  try { localStorage.setItem(CLAVE, JSON.stringify(cache)); } catch { /* sin espacio o modo privado: sigue en memoria */ }
  avisar();
}

/** Marca una lección como hecha. Si era la última que faltaba, la Senda queda completada. */
export function marcarHecha(idLeccion: string) {
  const p = leerProgreso();
  const hechas = p.hechas.includes(idLeccion) ? p.hechas : [...p.hechas, idLeccion];
  const completa = TODAS.every((x) => hechas.includes(x.leccion.id));
  guardarProgreso({ ...p, hechas, ultima: idLeccion, estado: completa ? "completado" : "en_curso" });
}

/** Recuerda la lección abierta (para seguir luego) y pasa a "en curso" si no había empezado. */
export function abrirLeccion(idLeccion: string) {
  const p = leerProgreso();
  guardarProgreso({ ...p, ultima: idLeccion, estado: p.estado === "completado" ? "completado" : "en_curso" });
}

/** Borra todo y vuelve a empezar. */
export function reiniciarProgreso() {
  guardarProgreso({ ...INICIAL });
}

/** "Ahora no": no se vuelve a ofrecer, pero se conservan las lecciones hechas. */
export function omitir() {
  guardarProgreso({ ...leerProgreso(), estado: "omitido" });
}

/** Primera lección no hecha, en el orden de CAPITULOS (null si ya están todas). */
export function siguienteLeccion(p: Progreso = leerProgreso()): { capitulo: Capitulo; leccion: Leccion } | null {
  return TODAS.find((x) => !p.hechas.includes(x.leccion.id)) ?? null;
}

/** Porcentaje de lecciones hechas (0–100), sin contar ids que ya no existen. */
export function porcentaje(p: Progreso = leerProgreso()): number {
  if (TODAS.length === 0) return 0;
  const hechas = p.hechas.filter((id) => IDS.has(id)).length;
  return Math.round((hechas / TODAS.length) * 100);
}

/**
 * Progreso del tutorial para usar en componentes. Antes de montar (HTML del servidor)
 * devuelve el progreso inicial, para no romper la hidratación.
 */
export function useProgresoTutorial() {
  const montado = useMontado();
  const guardado = useSyncExternalStore(suscribir, leerProgreso, () => INICIAL);
  const progreso = montado ? guardado : INICIAL;
  return {
    montado,
    progreso,
    porcentaje: porcentaje(progreso),
    siguiente: siguienteLeccion(progreso),
    marcarHecha, abrirLeccion, reiniciarProgreso, omitir, guardarProgreso,
  };
}
