import type { createClient } from "@/lib/supabase/client";

type Cliente = ReturnType<typeof createClient>;

// Dado justo de n caras usando el generador seguro del navegador.
export function dado(caras: number) {
  const a = new Uint32Array(1);
  crypto.getRandomValues(a);
  return (a[0] % caras) + 1;
}

export type Modo = "normal" | "ventaja" | "desventaja";

/** Una tirada completa, lista para mostrar, guardar en el historial o compartir. */
export type Resultado = {
  id: number;
  etiqueta: string;
  formula: string;
  total: number;
  detalle: string;
  /** El d20 natural, si la fórmula tiene exactamente un d20 (para críticos y pifias). */
  nat: number | null;
  /** Caras del primer dado de la fórmula (para dibujar su forma). */
  caras: number;
  modo: Modo;
  hora: string;
};

/**
 * Tira una fórmula como "1d8+3", "2d6", "1d20+5", "1d4 + 1d6 - 1".
 * - Con crítico, se tiran el doble de dados (los números fijos no se duplican).
 * - Con ventaja o desventaja, un único d20 se tira dos veces y se queda el mayor o el menor.
 * Devuelve null si la fórmula no se entiende.
 */
export function tirarFormula(formula: string, critico = false, modo: Modo = "normal") {
  const limpia = formula.replace(/\s+/g, "").toLowerCase();
  if (!limpia || !/^[+-]?(\d*d\d+|\d+)([+-](\d*d\d+|\d+))*$/.test(limpia)) return null;
  let total = 0;
  let caras = 0;
  const d20s: number[] = [];
  const trozos: string[] = [];
  for (const parte of limpia.match(/[+-]?[^+-]+/g) ?? []) {
    const signo = parte.startsWith("-") ? -1 : 1;
    const t = parte.replace(/^[+-]/, "");
    const m = t.match(/^(\d*)d(\d+)$/);
    const pre = trozos.length === 0 ? (signo < 0 ? "−" : "") : signo < 0 ? " − " : " + ";
    if (m) {
      const cantidad = Number(m[1] || 1) * (critico ? 2 : 1);
      const c = Number(m[2]);
      if (cantidad < 1 || cantidad > 40 || c < 2 || c > 1000) return null;
      caras ||= c;
      if (c === 20 && cantidad === 1 && modo !== "normal") {
        const a = dado(20), b = dado(20);
        const queda = modo === "ventaja" ? Math.max(a, b) : Math.min(a, b);
        total += signo * queda;
        d20s.push(queda);
        trozos.push(`${pre}d20 (${a} y ${b}, cuenta ${queda})`);
        continue;
      }
      const r = Array.from({ length: cantidad }, () => dado(c));
      if (c === 20) d20s.push(...r);
      total += signo * r.reduce((x, y) => x + y, 0);
      trozos.push(`${pre}${cantidad}d${c} (${r.join(", ")})`);
    } else {
      total += signo * Number(t);
      trozos.push(`${pre}${t}`);
    }
  }
  return { total, detalle: trozos.join(""), nat: d20s.length === 1 ? d20s[0] : null, caras: caras || 20 };
}

let siguienteId = Date.now();

/** Tira y devuelve un Resultado completo (o null si la fórmula no se entiende). */
export function tirada(etiqueta: string, formula: string, opciones: { modo?: Modo; critico?: boolean } = {}): Resultado | null {
  const modo = opciones.modo ?? "normal";
  const r = tirarFormula(formula, opciones.critico, modo);
  if (!r) return null;
  return {
    id: siguienteId++, etiqueta, formula, modo, ...r,
    hora: new Date().toLocaleTimeString("es", { hour: "2-digit", minute: "2-digit" }),
  };
}

/**
 * Explicación sencilla de una tirada para principiantes.
 * - d20 + bono: "Sacaste 12 + 2 de bono" (con ventaja: "Ventaja: 12 y 5, cuenta 12 · + 2 de bono").
 * - Otras fórmulas (daño, varios dados): el detalle de siempre.
 */
export function explicar(r: Pick<Resultado, "nat" | "total" | "detalle" | "modo">): string {
  if (r.nat === null || !/^[−-]?d20|^1d20/.test(r.detalle) || /d(?!20)\d+/.test(r.detalle.replace(/^1?d20/, ""))) return r.detalle;
  const bono = r.total - r.nat;
  const textoBono = bono === 0 ? "" : ` ${bono > 0 ? "+" : "−"} ${Math.abs(bono)} de bono`;
  const doble = r.detalle.match(/\((\d+) y (\d+), cuenta/);
  if (doble && r.modo !== "normal") {
    return `${r.modo === "ventaja" ? "Ventaja" : "Desventaja"}: ${doble[1]} y ${doble[2]}, cuenta ${r.nat} ·${textoBono || " sin bono"}`;
  }
  return `Sacaste ${r.nat}${textoBono}`;
}

/** "1d20" + bono → "1d20+5" / "1d20-1" / "1d20". */
export const conBono = (base: string, bono: number) => (bono === 0 ? base : `${base}${bono > 0 ? "+" : ""}${bono}`);

export const formulaValida = (f: string) => tirarFormula(f) !== null;

export type TiradaSala = {
  id: string;
  campaign_id: string;
  user_id: string;
  character_name: string;
  label: string;
  detail: string;
  total: number;
  natural_roll: number | null;
  /** Tirada secreta: solo la ven quien tiró y el DM. */
  secret?: boolean;
  created_at: string;
};

// Guarda una tirada en la sala; Realtime se la muestra a todos.
export async function compartirTirada(
  supabase: Cliente,
  t: { campaign_id: string; user_id: string; character_name: string; label: string; detail: string; total: number; natural_roll: number | null; secret?: boolean }
) {
  // "secret" solo se envía si es true, para no depender de la columna en salas viejas.
  const { secret, ...resto } = t;
  const fila: typeof resto & { secret?: boolean } = secret ? { ...resto, secret: true } : resto;
  const { error } = await supabase.from("rolls").insert(fila);
  return error ? "No se pudo compartir la tirada: " + error.message : "";
}

export function hora(iso: string) {
  return new Date(iso).toLocaleTimeString("es", { hour: "2-digit", minute: "2-digit" });
}
