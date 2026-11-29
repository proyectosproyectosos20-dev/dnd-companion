"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { useAviso } from "@/components/Avisos";
import Boton from "@/components/Boton";
import { Campo } from "@/components/Campo";
import Tarjeta from "@/components/Tarjeta";

type Props = {
  sala: { id: string; name: string; code: string };
  jugadores: { user_id: string; display_name: string | null; character_name: string | null }[];
  alCambiar: () => void;
};

const amigable = (m: string) =>
  /dm_regenerar_codigo|dm_expulsar|Could not find the function|schema cache/i.test(m) ? "Falta ejecutar supabase/panel_dm.sql en Supabase." : m;

// Solo DM: nombre de la sala, código nuevo y expulsar jugadores.
export default function AjustesSala({ sala, jugadores, alCambiar }: Props) {
  const [supabase] = useState(createClient);
  const avisar = useAviso();
  const [nombre, setNombre] = useState(sala.name);
  const [ocupado, setOcupado] = useState(false);

  async function guardarNombre(e: React.FormEvent) {
    e.preventDefault();
    const n = nombre.trim();
    if (!n || n === sala.name) return;
    const { error } = await supabase.from("campaigns").update({ name: n }).eq("id", sala.id);
    if (error) avisar("No se pudo cambiar el nombre: " + error.message, "error");
    else { avisar("Nombre de la sala cambiado.", "exito"); alCambiar(); }
  }

  async function nuevoCodigo() {
    if (!confirm(`¿Crear un código nuevo? El código ${sala.code} dejará de funcionar (quien ya está dentro sigue en la sala).`)) return;
    setOcupado(true);
    const { data, error } = await supabase.rpc("dm_regenerar_codigo", { p_campaign: sala.id });
    setOcupado(false);
    if (error) avisar(amigable(error.message), "error");
    else { avisar(`Código nuevo: ${data}`, "exito"); alCambiar(); }
  }

  async function expulsar(j: Props["jugadores"][number]) {
    const quien = j.character_name ? `${j.display_name} (${j.character_name})` : j.display_name;
    if (!confirm(`¿Expulsar a ${quien} de la sala? Podría volver con el código; si no quieres, crea un código nuevo.`)) return;
    setOcupado(true);
    const { error } = await supabase.rpc("dm_expulsar", { p_campaign: sala.id, p_user: j.user_id });
    setOcupado(false);
    if (error) avisar(amigable(error.message), "error");
    else { avisar(`${j.display_name} ya no está en la sala.`, "info"); alCambiar(); }
  }

  return (
    <Tarjeta titulo="Ajustes de la sala (solo tú)">
      <form onSubmit={guardarNombre} className="flex gap-2">
        <Campo aria-label="Nombre de la sala" className="campo-chico" maxLength={60} value={nombre} onChange={(e) => setNombre(e.target.value)} />
        <button type="submit" className="btn btn-piedra w-auto! min-h-11! px-3! text-xs!" disabled={!nombre.trim() || nombre.trim() === sala.name}>Guardar</button>
      </form>
      <Boton variante="piedra" cargando={ocupado} onClick={nuevoCodigo}>Crear código nuevo</Boton>
      {jugadores.length > 0 && (
        <div className="flex flex-col gap-1">
          <span className="etiqueta">Jugadores</span>
          {jugadores.map((j) => (
            <div key={j.user_id} className="flex items-center justify-between gap-2">
              <span className="min-w-0 truncate">{j.display_name}{j.character_name ? <span className="apagado"> · {j.character_name}</span> : null}</span>
              <button type="button" className="peligro toque shrink-0 text-sm font-bold" disabled={ocupado}
                onClick={() => expulsar(j)} aria-label={`Expulsar a ${j.display_name}`}>Expulsar</button>
            </div>
          ))}
        </div>
      )}
    </Tarjeta>
  );
}
