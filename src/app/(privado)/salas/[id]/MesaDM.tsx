"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { CONDICIONES } from "@/lib/combate";
import Emblema from "@/components/Emblema";
import Tarjeta from "@/components/Tarjeta";
import type { Detalles } from "@/components/hoja/hoja";

type Resumen = {
  id: string; name: string; race: string; class: string; level: number;
  hp_current: number; hp_max: number; hp_temp: number; armor_class: number;
  inspiration: boolean; details: Detalles | null;
};

const COLUMNAS = "id, name, race, class, level, hp_current, hp_max, hp_temp, armor_class, inspiration, details";

function colorVida(actual: number, max: number) {
  const p = max > 0 ? actual / max : 0;
  return p > 0.5 ? "var(--teal)" : p > 0.25 ? "var(--gold)" : "var(--danger)";
}

// Solo DM: vida, CA y estado de todos los personajes de la sala, actualizado en tiempo real.
export default function MesaDM({ salaId, idsPersonajes }: { salaId: string; idsPersonajes: string[] }) {
  const [supabase] = useState(createClient);
  const [lista, setLista] = useState<Resumen[]>([]);
  const [cargado, setCargado] = useState(false);
  const clave = [...idsPersonajes].sort().join(",");

  useEffect(() => {
    if (!clave) return;
    const ids = clave.split(",");
    let vivo = true;
    supabase.from("characters").select(COLUMNAS).in("id", ids).then(({ data }) => {
      if (!vivo) return;
      setLista(((data ?? []) as Resumen[]).sort((a, b) => a.name.localeCompare(b.name)));
      setCargado(true);
    });
    // Cada cambio en una hoja (vida, condiciones…) llega al momento.
    const canal = supabase
      .channel(`mesa-${salaId}`)
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "characters", filter: `id=in.(${ids.join(",")})` },
        (p) => setLista((l) => l.map((x) => (x.id === (p.new as Resumen).id ? { ...x, ...(p.new as Resumen) } : x))))
      .subscribe();
    return () => { vivo = false; supabase.removeChannel(canal); };
  }, [clave, salaId, supabase]);

  if (!clave) return null;

  return (
    <Tarjeta lista titulo="La mesa de un vistazo (solo tú)">
      {cargado && lista.length === 0 && (
        <p className="fila fila-texto peligro text-sm">No se pueden leer las hojas. Falta ejecutar supabase/panel_dm.sql en Supabase.</p>
      )}
      {lista.map((p) => {
        const combate = p.details?.combate ?? {};
        const condiciones = (combate.condiciones ?? []).map((c) => CONDICIONES.find((x) => x.clave === c)?.nombre ?? c);
        const pct = p.hp_max > 0 ? Math.max(0, Math.min(100, (p.hp_current / p.hp_max) * 100)) : 0;
        const caido = p.hp_current === 0;
        return (
          <Link key={p.id} href={`/salas/${salaId}/jugador/${p.id}`} className="fila fila-texto flex-col items-stretch! gap-1.5 hover:bg-[#241f36]">
            <div className="flex items-center gap-3">
              <Emblema nombre={p.name} raza={p.race} colorClave={p.details?.color} emblema={p.details?.emblema} tam={40} />
              <div className="min-w-0 flex-1">
                <div className="truncate font-bold">{p.name} {p.inspiration && <span className="runa resaltado" title="Tiene inspiración">ᚷ</span>}</div>
                <div className="apagado text-xs">{p.class} · Nivel {p.level}</div>
              </div>
              <div className="text-center">
                <div className="etiqueta">CA</div>
                <div className="numero text-xl leading-none">{p.armor_class}</div>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <span className="barra-vida flex-1" role="img" aria-label={`Vida ${p.hp_current} de ${p.hp_max}`}>
                <span style={{ width: `${pct}%`, background: colorVida(p.hp_current, p.hp_max) }} />
              </span>
              <span className={`numero text-sm ${caido ? "peligro" : ""}`}>
                {p.hp_current}/{p.hp_max}{p.hp_temp > 0 && <span className="resaltado"> +{p.hp_temp}</span>}
              </span>
            </div>
            {(caido || condiciones.length > 0 || (combate.agotamiento ?? 0) > 0) && (
              <div className="flex flex-wrap gap-1 text-xs">
                {caido && <span className="condicion on min-h-0! px-2! py-0.5! text-xs!">
                  A 0 · éxitos {combate.muerte?.exitos ?? 0} · fallos {combate.muerte?.fallos ?? 0}</span>}
                {condiciones.map((c) => <span key={c} className="chip">{c}</span>)}
                {(combate.agotamiento ?? 0) > 0 && <span className="chip">Agotamiento {combate.agotamiento}</span>}
              </div>
            )}
          </Link>
        );
      })}
      <p className="fila fila-texto apagado text-xs">Toca un personaje para ver su hoja completa (solo lectura).</p>
    </Tarjeta>
  );
}
