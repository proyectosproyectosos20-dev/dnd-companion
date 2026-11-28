"use client";

import { Suspense, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import Boton from "@/components/Boton";
import Cargando from "@/components/Cargando";
import Pantalla from "@/components/Pantalla";
import { COLUMNAS_PJ, type Pj } from "@/components/hoja/hoja";
import HojaPersonaje from "@/components/hoja/HojaPersonaje";

export default function Pagina() {
  return (
    <Suspense fallback={<Cargando />}>
      <HojaDelJugador />
    </Suspense>
  );
}

// El DM ve la hoja completa de un jugador de su sala, en solo lectura y actualizada al momento.
function HojaDelJugador() {
  const { id, pj: pjId } = useParams<{ id: string; pj: string }>();
  const [supabase] = useState(createClient);
  const [pj, setPj] = useState<Pj | null>(null);
  const [noVisible, setNoVisible] = useState(false);

  useEffect(() => {
    supabase.from("characters").select(COLUMNAS_PJ).eq("id", pjId).maybeSingle().then(({ data }) => {
      if (data) setPj(data as Pj); else setNoVisible(true);
    });
    const canal = supabase
      .channel(`hoja-dm-${pjId}`)
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "characters", filter: `id=eq.${pjId}` },
        (p) => setPj((x) => (x ? { ...x, ...(p.new as Pj) } : x)))
      .subscribe();
    return () => { supabase.removeChannel(canal); };
  }, [pjId, supabase]);

  if (noVisible) return (
    <Pantalla centrada>
      <p className="text-center">No puedes ver esta hoja. Solo el DM de la sala ve las hojas de sus jugadores.</p>
      <Boton href={`/salas/${id}`} variante="piedra">Volver a la sala</Boton>
    </Pantalla>
  );
  if (!pj) return <Cargando />;

  return (
    <HojaPersonaje pj={pj} guardar={async () => false} soloLectura
      volver={{ href: `/salas/${id}`, texto: "Volver a la sala" }}
      aviso={<div className="aviso-temporal"><span><b>Solo lectura:</b> estás viendo la hoja de un jugador. Se actualiza sola.</span></div>} />
  );
}
