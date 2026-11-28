"use client";

import { Suspense, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { compartirTirada } from "@/lib/dados";
import { modificador } from "@/lib/reglas";
import { useAviso } from "@/components/Avisos";
import Boton from "@/components/Boton";
import Cargando from "@/components/Cargando";
import Pantalla from "@/components/Pantalla";
import { useUsuario } from "@/components/Sesion";
import { COLUMNAS_PJ, type Pj } from "@/components/hoja/hoja";
import HojaPersonaje, { type SalaPj } from "@/components/hoja/HojaPersonaje";

export default function Pagina() {
  return (
    <Suspense fallback={<Cargando />}>
      <HojaConCuenta />
    </Suspense>
  );
}

// Hoja de un personaje guardado en la cuenta (Supabase), con tiradas compartidas en sus salas.
function HojaConCuenta() {
  const { id } = useParams<{ id: string }>();
  const yo = useUsuario().id;
  const [supabase] = useState(createClient);
  const avisar = useAviso();
  const [pj, setPj] = useState<Pj | null>(null);
  const [salas, setSalas] = useState<SalaPj[] | null>(null);
  const [noEncontrado, setNoEncontrado] = useState(false);

  useEffect(() => {
    async function cargar() {
      const { data: m } = await supabase.from("campaign_members")
        .select("campaign_id, campaigns(name)").eq("user_id", yo).eq("character_id", id);
      setSalas((m ?? []).map((x) => {
        const c = x.campaigns as unknown as { name: string } | { name: string }[] | null;
        return { campaign_id: x.campaign_id as string, nombre: (Array.isArray(c) ? c[0]?.name : c?.name) ?? "Sala" };
      }));
      const { data, error } = await supabase.from("characters").select(COLUMNAS_PJ).eq("id", id).single();
      if (error) setNoEncontrado(true);
      else setPj(data as Pj);
    }
    cargar();
  }, [id, yo, supabase]);

  async function guardar(campos: Partial<Pj>) {
    // Forma funcional: si llegan dos cambios seguidos, el segundo no borra el primero.
    setPj((x) => (x ? { ...x, ...campos } : x));
    const { error } = await supabase.from("characters").update(campos).eq("id", id);
    if (error) avisar("No se pudo guardar: " + error.message, "error");
    return !error;
  }

  if (noEncontrado) return (
    <Pantalla centrada>
      <p className="resaltado text-center">No se encontró este personaje.</p>
      <Boton href="/personajes" variante="piedra">Volver</Boton>
    </Pantalla>
  );
  if (!pj || !salas) return <Cargando />;

  return (
    <HojaPersonaje pj={pj} guardar={guardar} salas={salas}
      volver={{ href: "/personajes", texto: "Mis personajes" }}
      enlaceEditar={`/personajes/${pj.id}/editar`}
      compartir={(sala, r) => {
        compartirTirada(supabase, {
          campaign_id: sala, user_id: yo, character_name: pj.name, label: r.etiqueta,
          detail: r.modo === "normal" ? r.detalle : `${r.detalle} (${r.modo})`, total: r.total, natural_roll: r.nat,
        }).then((e) => avisar(e, "error"));
        // La iniciativa tirada desde la hoja entra sola en el orden de combate de la sala.
        if (r.etiqueta === "Iniciativa") {
          supabase.rpc("ini_entrar", {
            p_campaign: sala, p_nombre: pj.name, p_total: r.total,
            p_des: modificador(pj.abilities.dex ?? 10), p_character: pj.id,
          }).then(({ error }) => { if (!error) avisar("Iniciativa anotada en la sala.", "exito"); });
        }
      }} />
  );
}
