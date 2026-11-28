"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { XP_POR_NIVEL, xpParaSubir } from "@/lib/reglas";
import { useAviso } from "@/components/Avisos";
import Boton from "@/components/Boton";
import Tarjeta from "@/components/Tarjeta";

export type Modo = "xp" | "hitos";
export type JugadorPj = {
  user_id: string; display_name: string | null;
  character_id: string | null; character_name: string | null;
  character_level: number | null; character_experience: number | null;
};

type Props = {
  salaId: string;
  modo: Modo;
  jugadores: JugadorPj[];
  /** Se llama tras cada cambio para recargar la sala y la lista. */
  alCambiar: () => void;
};

type Respuesta = { nivel: number; experiencia: number; nivel_anterior: number };

/** Barra de progreso hacia el siguiente nivel. */
export function BarraXp({ nivel, xp }: { nivel: number; xp: number }) {
  if (nivel >= 20) return <span className="apagado text-xs">Nivel máximo</span>;
  const desde = XP_POR_NIVEL[nivel - 1], hasta = XP_POR_NIVEL[nivel];
  const pct = Math.max(0, Math.min(100, ((xp - desde) / (hasta - desde)) * 100));
  return (
    <span className="flex items-center gap-2">
      <span className="barra-vida flex-1" role="img" aria-label={`${xp} de ${hasta} XP`}>
        <span style={{ width: `${pct}%`, background: "var(--gold)" }} />
      </span>
      <span className="numero text-xs">{xp.toLocaleString("es")} / {hasta.toLocaleString("es")} XP</span>
    </span>
  );
}

// Panel solo para el DM: elegir cómo se avanza (XP o hitos), dar XP o subir niveles.
export default function PanelProgreso({ salaId, modo, jugadores, alCambiar }: Props) {
  const [supabase] = useState(createClient);
  const avisar = useAviso();
  const [xpTodos, setXpTodos] = useState("");
  const [xpUno, setXpUno] = useState<Record<string, string>>({});
  const [ocupado, setOcupado] = useState(false);
  const conPj = jugadores.filter((j) => j.character_id);

  function errorAmigable(mensaje: string) {
    return /dm_dar_xp|dm_cambiar_nivel|Could not find the function|schema cache/i.test(mensaje)
      ? "Falta ejecutar supabase/nivel_y_xp.sql en Supabase."
      : mensaje;
  }

  async function cambiarModo(nuevo: Modo) {
    const { error } = await supabase.from("campaigns").update({ progress_mode: nuevo }).eq("id", salaId);
    if (error) avisar("No se pudo cambiar: " + error.message, "error");
    else { avisar(nuevo === "xp" ? "Ahora la sala avanza por XP." : "Ahora la sala avanza por hitos.", "exito"); alCambiar(); }
  }

  /** Llama a la función del DM para un personaje y avisa si sube de nivel. */
  async function aplicar(j: JugadorPj, funcion: "dm_dar_xp" | "dm_cambiar_nivel", cantidad: number) {
    const args = funcion === "dm_dar_xp"
      ? { p_campaign: salaId, p_character: j.character_id, p_xp: cantidad }
      : { p_campaign: salaId, p_character: j.character_id, p_cambio: cantidad };
    const { data, error } = await supabase.rpc(funcion, args);
    if (error) { avisar(errorAmigable(error.message), "error"); return false; }
    const r = (Array.isArray(data) ? data[0] : data) as Respuesta;
    if (r.nivel > r.nivel_anterior) avisar(`¡${j.character_name} sube a nivel ${r.nivel}!`, "exito");
    else if (r.nivel < r.nivel_anterior) avisar(`${j.character_name} baja a nivel ${r.nivel}.`, "info");
    return true;
  }

  async function aTodos(funcion: "dm_dar_xp" | "dm_cambiar_nivel", cantidad: number) {
    if (conPj.length === 0) return;
    setOcupado(true);
    let ok = 0;
    for (const j of conPj) if (await aplicar(j, funcion, cantidad)) ok++;
    setOcupado(false);
    if (ok > 0 && funcion === "dm_dar_xp") avisar(`${cantidad > 0 ? "+" : ""}${cantidad} XP para ${ok} personaje(s).`, "info");
    setXpTodos("");
    alCambiar();
  }

  async function aUno(j: JugadorPj, funcion: "dm_dar_xp" | "dm_cambiar_nivel", cantidad: number) {
    setOcupado(true);
    await aplicar(j, funcion, cantidad);
    setOcupado(false);
    setXpUno((x) => ({ ...x, [j.user_id]: "" }));
    alCambiar();
  }

  const nTodos = Math.trunc(Number(xpTodos));

  return (
    <Tarjeta titulo="Experiencia y niveles (solo tú lo ves)">
      <div className="seg mt-0!" role="radiogroup" aria-label="Cómo se sube de nivel">
        {(["xp", "hitos"] as Modo[]).map((m) => (
          <button key={m} type="button" role="radio" aria-checked={modo === m} className={modo === m ? "on" : ""} onClick={() => modo !== m && cambiarModo(m)}>
            {m === "xp" ? "Por XP" : "Por hitos"}
          </button>
        ))}
      </div>
      <p className="apagado text-sm">
        {modo === "xp"
          ? "Das puntos de experiencia tras cada combate o aventura; el nivel sube solo al llegar a 300, 900, 2.700…"
          : "Subes el nivel cuando el grupo logra algo importante (terminar una misión, derrotar al jefe…)."}
      </p>

      {conPj.length === 0 && <p className="apagado italic">Cuando los jugadores elijan personaje, aparecerán aquí.</p>}

      {conPj.length > 0 && modo === "xp" && (
        <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); if (nTodos) aTodos("dm_dar_xp", nTodos); }}>
          <input className="campo campo-chico numero flex-1" type="number" inputMode="numeric" placeholder="XP para cada uno"
            aria-label="XP para cada personaje" value={xpTodos} onChange={(e) => setXpTodos(e.target.value)} />
          <button type="submit" className="btn btn-oro w-auto! min-h-10! px-3! text-xs!" disabled={!nTodos || ocupado}>Dar a todos</button>
        </form>
      )}
      {conPj.length > 1 && modo === "hitos" && (
        <Boton cargando={ocupado} onClick={() => aTodos("dm_cambiar_nivel", 1)}>Subir de nivel a todos</Boton>
      )}

      {conPj.map((j) => {
        const nivel = j.character_level ?? 1, xp = j.character_experience ?? 0;
        const n = Math.trunc(Number(xpUno[j.user_id] ?? ""));
        const falta = xpParaSubir(nivel, xp);
        return (
          <div key={j.user_id} className="flex flex-col gap-2 border-t border-[var(--borde-suave)] pt-3">
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-lg font-bold">{j.character_name}</span>
              <span className="numero">Nivel {nivel}</span>
            </div>
            {modo === "xp" ? (
              <>
                <BarraXp nivel={nivel} xp={xp} />
                {falta !== null && <span className="apagado -mt-1 text-xs">Le faltan {falta.toLocaleString("es")} XP para nivel {nivel + 1}</span>}
                <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); if (n) aUno(j, "dm_dar_xp", n); }}>
                  <input className="campo campo-chico numero flex-1" type="number" inputMode="numeric" placeholder="XP (negativo para quitar)"
                    aria-label={`XP para ${j.character_name}`} value={xpUno[j.user_id] ?? ""}
                    onChange={(e) => setXpUno((x) => ({ ...x, [j.user_id]: e.target.value }))} />
                  <button type="submit" className="btn btn-piedra w-auto! min-h-10! px-3! text-xs!" disabled={!n || ocupado}>Dar</button>
                </form>
              </>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                <button type="button" className="btn btn-oro min-h-10! text-xs!" disabled={ocupado || nivel >= 20}
                  onClick={() => aUno(j, "dm_cambiar_nivel", 1)} aria-label={`Subir de nivel a ${j.character_name}`}>Subir nivel</button>
                <button type="button" className="btn btn-piedra min-h-10! text-xs!" disabled={ocupado || nivel <= 1}
                  onClick={() => aUno(j, "dm_cambiar_nivel", -1)} aria-label={`Bajar de nivel a ${j.character_name}`}>Bajar</button>
              </div>
            )}
          </div>
        );
      })}
    </Tarjeta>
  );
}
