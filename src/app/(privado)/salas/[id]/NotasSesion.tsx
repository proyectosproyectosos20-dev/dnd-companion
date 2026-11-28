"use client";

import { useEffect, useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { AreaTexto } from "@/components/Campo";
import Tarjeta from "@/components/Tarjeta";

type Props = { salaId: string; soyDm: boolean; notas: string | undefined };

// Notas de la sesión: el DM las escribe (se guardan solas) y los jugadores las leen en vivo.
export default function NotasSesion({ salaId, soyDm, notas }: Props) {
  const [supabase] = useState(createClient);
  const [texto, setTexto] = useState(notas ?? "");
  const [estado, setEstado] = useState<"" | "pendiente" | "guardado" | "error">("");
  const temporizador = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Al salir, si quedaba algo sin guardar, se guarda.
  const pendiente = useRef<string | null>(null);
  useEffect(() => () => {
    if (temporizador.current) clearTimeout(temporizador.current);
    if (pendiente.current !== null) supabase.from("campaigns").update({ notas: pendiente.current }).eq("id", salaId).then(() => {});
  }, [salaId, supabase]);

  if (notas === undefined) return null; // columna aún no creada (SQL sin ejecutar)

  function cambiar(v: string) {
    setTexto(v);
    setEstado("pendiente");
    pendiente.current = v;
    if (temporizador.current) clearTimeout(temporizador.current);
    temporizador.current = setTimeout(async () => {
      const valor = pendiente.current;
      pendiente.current = null;
      const { error } = await supabase.from("campaigns").update({ notas: valor }).eq("id", salaId);
      setEstado(error ? "error" : "guardado");
    }, 800);
  }

  if (!soyDm) {
    if (!notas.trim()) return null;
    return (
      <Tarjeta titulo="Notas de la sesión (del DM)">
        <p className="whitespace-pre-wrap break-words">{notas}</p>
      </Tarjeta>
    );
  }

  return (
    <Tarjeta titulo="Notas de la sesión (todos las leen)"
      extra={estado === "pendiente" ? <span className="apagado">Guardando…</span> : estado === "guardado" ? <span className="resaltado">✓ Guardado</span> : estado === "error" ? <span className="peligro">Error</span> : undefined}>
      <AreaTexto aria-label="Notas de la sesión" rows={4} maxLength={10000} value={texto}
        placeholder={"Resumen, misión actual, nombres importantes…\nEj.: Hay que encontrar al herrero desaparecido en Villaroble."}
        onChange={(e) => cambiar(e.target.value)} />
    </Tarjeta>
  );
}
