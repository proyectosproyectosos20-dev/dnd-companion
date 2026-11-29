"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import type { Apariencia } from "@/lib/apariencia";
import Boton from "@/components/Boton";
import Cargando from "@/components/Cargando";
import Emblema from "@/components/Emblema";
import Encabezado from "@/components/Encabezado";
import Pantalla from "@/components/Pantalla";
import Tarjeta from "@/components/Tarjeta";
import { useUsuario } from "@/components/Sesion";

type Personaje = {
  id: string; name: string; race: string; class: string; level: number;
  hp_current: number; hp_max: number; details: Apariencia | null;
};

/** Turquesa con buena vida, oro a media vida, rojo si está grave. */
function colorVida(actual: number, max: number) {
  const p = max > 0 ? actual / max : 0;
  return p > 0.5 ? "var(--teal)" : p > 0.25 ? "var(--gold)" : "var(--danger)";
}

export default function Personajes() {
  const yo = useUsuario().id;
  const supabase = createClient();
  const [lista, setLista] = useState<Personaje[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function cargar() {
      const { data, error } = await supabase
        .from("characters")
        .select("id, name, race, class, level, hp_current, hp_max, details")
        // Solo los míos: como DM también puedo ver (no editar) los de mis jugadores.
        .eq("owner_id", yo)
        .order("created_at", { ascending: false });
      if (error) setError("No se pudieron cargar tus personajes: " + error.message);
      else setLista(data ?? []);
      setCargando(false);
    }
    cargar();
  }, []);

  if (cargando) return <Cargando />;

  return (
    <Pantalla>
      <Encabezado centrado titulo="Mis personajes" />

      {error && <p className="resaltado text-center">{error}</p>}

      {!error && lista.length === 0 && (
        <p className="apagado text-center text-lg italic">Aún no tienes personajes. ¡Crea el primero!</p>
      )}

      {lista.map((p) => {
        const pct = p.hp_max > 0 ? Math.max(0, Math.min(100, (p.hp_current / p.hp_max) * 100)) : 0;
        return (
          <Tarjeta key={p.id} href={`/personajes/${p.id}`}>
            <div className="flex items-center gap-4">
              <Emblema nombre={p.name} raza={p.race} colorClave={p.details?.color} emblema={p.details?.emblema} />
              <div className="min-w-0 flex-1">
                <div className="titulo truncate text-2xl">{p.name}</div>
                <div className="apagado truncate">
                  {[p.race, p.class].filter(Boolean).join(" · ") || "Sin raza ni clase"}
                </div>
                <div className="mt-2 flex items-center gap-2">
                  <div className="barra-vida flex-1" role="img" aria-label={`Vida ${p.hp_current} de ${p.hp_max}`}>
                    <span style={{ width: `${pct}%`, background: colorVida(p.hp_current, p.hp_max) }} />
                  </div>
                  <span className="numero text-xs">{p.hp_current}/{p.hp_max}</span>
                </div>
              </div>
              <div className="flex flex-col items-center">
                <span className="etiqueta">Nivel</span>
                <span className="numero text-3xl leading-none">{p.level}</span>
              </div>
            </div>
          </Tarjeta>
        );
      })}

      <Boton href="/personajes/nuevo">Crear personaje</Boton>
    </Pantalla>
  );
}
