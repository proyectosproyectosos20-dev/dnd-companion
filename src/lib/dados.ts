import type { createClient } from "@/lib/supabase/client";

type Cliente = ReturnType<typeof createClient>;

// Dado justo de n caras usando el generador seguro del navegador.
export function dado(caras: number) {
  const a = new Uint32Array(1);
  crypto.getRandomValues(a);
  return (a[0] % caras) + 1;
}

/**
 * Tira una fórmula como "1d8+3", "2d6", "1d4 + 1d6 - 1".
 * Con crítico, se tiran el doble de dados (los números fijos no se duplican).
 * Devuelve null si la fórmula no se entiende.
 */
export function tirarFormula(formula: string, critico = false): { total: number; detalle: string } | null {
  const limpia = formula.replace(/\s+/g, "").toLowerCase();
  if (!limpia || !/^[+-]?(\d*d\d+|\d+)([+-](\d*d\d+|\d+))*$/.test(limpia)) return null;
  let total = 0;
  const trozos: string[] = [];
  for (const parte of limpia.match(/[+-]?[^+-]+/g) ?? []) {
    const signo = parte.startsWith("-") ? -1 : 1;
    const t = parte.replace(/^[+-]/, "");
    const m = t.match(/^(\d*)d(\d+)$/);
    const pre = trozos.length === 0 ? (signo < 0 ? "−" : "") : signo < 0 ? " − " : " + ";
    if (m) {
      const cantidad = Number(m[1] || 1) * (critico ? 2 : 1);
      const caras = Number(m[2]);
      if (cantidad < 1 || cantidad > 40 || caras < 2 || caras > 1000) return null;
      const r = Array.from({ length: cantidad }, () => dado(caras));
      total += signo * r.reduce((x, y) => x + y, 0);
      trozos.push(`${pre}${cantidad}d${caras} (${r.join(", ")})`);
    } else {
      total += signo * Number(t);
      trozos.push(`${pre}${t}`);
    }
  }
  return { total, detalle: trozos.join("") };
}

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
  created_at: string;
};

// Guarda una tirada en la sala; Realtime se la muestra a todos.
export async function compartirTirada(
  supabase: Cliente,
  t: { campaign_id: string; user_id: string; character_name: string; label: string; detail: string; total: number; natural_roll: number | null }
) {
  const { error } = await supabase.from("rolls").insert(t);
  return error ? "No se pudo compartir la tirada: " + error.message : "";
}

export function hora(iso: string) {
  return new Date(iso).toLocaleTimeString("es", { hour: "2-digit", minute: "2-digit" });
}
