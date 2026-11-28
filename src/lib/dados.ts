import type { createClient } from "@/lib/supabase/client";

type Cliente = ReturnType<typeof createClient>;

// Dado justo de n caras usando el generador seguro del navegador.
export function dado(caras: number) {
  const a = new Uint32Array(1);
  crypto.getRandomValues(a);
  return (a[0] % caras) + 1;
}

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
