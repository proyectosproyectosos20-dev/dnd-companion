// Progreso de "La Senda del Aventurero".
// - Siempre se guarda primero en el dispositivo (localStorage): funciona sin cuenta y sin internet.
// - Con sesión, además se copia a profiles.tutorial y se mezcla con lo que haya en la cuenta,
//   así el progreso pasa de un dispositivo a otro. Si no hay red, se sube la próxima vez.
import { useEffect, useSyncExternalStore } from "react";
import { useMontado } from "@/components/useMontado";
import { useAviso } from "@/components/Avisos";
import { createClient } from "@/lib/supabase/client";
import { traducirError } from "@/lib/errores";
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
  /** Solo en el dispositivo: id de la cuenta con la que se mezcló (no se sube). */
  cuenta?: string;
};

const CLAVE = "dicehall:tutorial";
/** "1" si hay cambios que no se pudieron subir a la cuenta (sin red). */
const CLAVE_PENDIENTE = "dicehall:tutorial:pendiente";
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

/** Escribe en el dispositivo sin tocar la fecha (lo usa también la sincronización). */
function escribirLocal(p: Progreso) {
  cache = p;
  try { localStorage.setItem(CLAVE, JSON.stringify(p)); } catch { /* sin espacio o modo privado: sigue en memoria */ }
  avisar();
}

/** Guarda el progreso: primero en el dispositivo (con la fecha de ahora) y luego en la cuenta. */
export function guardarProgreso(p: Progreso) {
  escribirLocal({ ...p, actualizado: new Date().toISOString() });
  void subir();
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
  // Se conserva la cuenta para que la próxima sincronización no vuelva a sumar lo de antes:
  // como este cambio es el más nuevo, al subirlo reemplaza lo que había en la cuenta.
  guardarProgreso({ ...INICIAL, cuenta: leerProgreso().cuenta });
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

// ----- Sincronización con la cuenta (profiles.tutorial) -----

/** Cuenta con sesión en este momento (null = sin sesión: todo queda en el dispositivo). */
let cuentaActual: string | null = null;
/** Cómo mostrar un error que sí importa (lo pone el hook con useAviso). */
let alError: ((texto: string) => void) | null = null;
let ultimaSync = { cuenta: "", hora: 0 };

const EPOCA = INICIAL.actualizado;
const pendienteDeSubir = () => { try { return localStorage.getItem(CLAVE_PENDIENTE) === "1"; } catch { return false; } };
const marcarPendiente = (si: boolean) => {
  try { if (si) localStorage.setItem(CLAVE_PENDIENTE, "1"); else localStorage.removeItem(CLAVE_PENDIENTE); } catch { /* nada */ }
};
const esDeRed = (e: { message?: string } | null | undefined) =>
  (typeof navigator !== "undefined" && !navigator.onLine) || /failed to fetch|network|load failed|fetch/i.test(e?.message ?? "");

/** Lo que se guarda en la cuenta (sin el campo "cuenta", que es solo del dispositivo). */
const paraCuenta = (p: Progreso) => ({ estado: p.estado, hechas: p.hechas, ultima: p.ultima, actualizado: p.actualizado });

/**
 * Mezcla dos progresos: las lecciones hechas se unen y, para el estado y la última lección,
 * gana el que tenga la fecha "actualizado" más reciente.
 */
export function mezclar(local: Progreso, remoto: Partial<Progreso> | null | undefined): Progreso {
  const r = { ...INICIAL, ...(remoto ?? {}), hechas: Array.isArray(remoto?.hechas) ? remoto!.hechas : [] };
  const hechas = [...local.hechas, ...r.hechas.filter((id) => !local.hechas.includes(id))];
  const nuevo = (r.actualizado ?? EPOCA) > (local.actualizado ?? EPOCA) ? r : local;
  let estado: EstadoTutorial = nuevo.estado;
  const completa = TODAS.every((x) => hechas.includes(x.leccion.id));
  if (completa) estado = "completado";
  else if (estado === "completado" || (estado === "pendiente" && hechas.length > 0)) estado = "en_curso";
  return {
    estado, hechas,
    ultima: nuevo.ultima ?? local.ultima ?? r.ultima,
    actualizado: [local.actualizado, r.actualizado ?? EPOCA].sort().at(-1)!,
    cuenta: local.cuenta,
  };
}

/** Sube el progreso del dispositivo a la cuenta. Sin red: queda pendiente, sin avisar. */
async function subir() {
  const cuenta = cuentaActual;
  if (!cuenta) return;
  const p = leerProgreso();
  try {
    const { data, error } = await createClient().from("profiles")
      .update({ tutorial: paraCuenta(p) }).eq("id", cuenta).select("id");
    if (error || !data?.length) {
      marcarPendiente(true);
      if (!esDeRed(error)) alError?.(traducirError(error, "No se pudo guardar tu progreso del tutorial en la cuenta."));
      return;
    }
    marcarPendiente(false);
  } catch (e) {
    marcarPendiente(true);
    if (!esDeRed(e as Error)) alError?.("No se pudo guardar tu progreso del tutorial en la cuenta.");
  }
}

/**
 * Al entrar con una cuenta: lee profiles.tutorial, lo mezcla con el dispositivo y sube el
 * resultado si hace falta. Si el dispositivo tenía el progreso de OTRA cuenta, no se mezcla.
 */
export async function sincronizarConCuenta(cuenta: string, forzar = false) {
  if (!forzar && ultimaSync.cuenta === cuenta && Date.now() - ultimaSync.hora < 5000) return;
  ultimaSync = { cuenta, hora: Date.now() };
  cuentaActual = cuenta;
  // El progreso del dispositivo se lee DESPUÉS de traer el de la cuenta: si el jugador cambió algo
  // mientras llegaba la respuesta (por ejemplo, eligió en la bienvenida), no se pisa.
  const baseDe = (guardado: Progreso) =>
    // El progreso hecho sin cuenta se suma; el de otra cuenta no.
    guardado.cuenta && guardado.cuenta !== cuenta ? { ...INICIAL } : guardado;
  try {
    const { data, error } = await createClient().from("profiles").select("tutorial").eq("id", cuenta).single();
    const guardado = leerProgreso();
    const base = baseDe(guardado);
    if (error) {
      if (base !== guardado) escribirLocal({ ...base, cuenta });
      if (!esDeRed(error)) alError?.(traducirError(error, "No se pudo leer tu progreso del tutorial."));
      return;
    }
    const remoto = (data?.tutorial ?? null) as Partial<Progreso> | null;
    const mezclado = { ...mezclar(base, remoto), cuenta };
    escribirLocal(mezclado);
    const distinto = JSON.stringify(paraCuenta(mezclado)) !== JSON.stringify(paraCuenta(mezclar({ ...INICIAL }, remoto)));
    if (distinto || pendienteDeSubir()) await subir();
  } catch (e) {
    if (!esDeRed(e as Error)) alError?.("No se pudo leer tu progreso del tutorial.");
  }
}

/** Sin sesión: lo siguiente se guarda solo en el dispositivo. */
export function olvidarCuenta() {
  cuentaActual = null;
}

/** Engancha la sincronización: al cargar, al entrar o salir de la cuenta y al volver la red. */
export function useSincronizacion() {
  const avisarUI = useAviso();
  useEffect(() => {
    alError = (texto) => avisarUI(texto, "error");
    const supabase = createClient();
    let vivo = true;
    const revisar = (forzar: boolean) => supabase.auth.getSession().then(({ data }) => {
      if (!vivo) return;
      if (data.session) void sincronizarConCuenta(data.session.user.id, forzar);
      else olvidarCuenta();
    });
    void revisar(false);
    const { data: escucha } = supabase.auth.onAuthStateChange((evento, sesion) => {
      if (evento === "SIGNED_IN" && sesion) void sincronizarConCuenta(sesion.user.id);
      if (evento === "SIGNED_OUT") olvidarCuenta();
    });
    const alVolverLaRed = () => void revisar(true);
    window.addEventListener("online", alVolverLaRed);
    return () => {
      vivo = false;
      escucha.subscription.unsubscribe();
      window.removeEventListener("online", alVolverLaRed);
    };
  }, [avisarUI]);
}

/**
 * Progreso del tutorial para usar en componentes. Antes de montar (HTML del servidor)
 * devuelve el progreso inicial, para no romper la hidratación.
 */
export function useProgresoTutorial() {
  useSincronizacion();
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
