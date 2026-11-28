"use client";

import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { useAviso } from "@/components/Avisos";
import Asistente from "@/components/creador/Asistente";

export default function NuevoPersonaje() {
  const router = useRouter();
  const avisar = useAviso();
  return (
    <Asistente titulo="Nuevo personaje" volver={{ href: "/personajes", texto: "Mis personajes" }}
      alCrear={async (fila) => {
        const { data, error } = await createClient().from("characters").insert(fila).select("id").single();
        if (error) { avisar("No se pudo guardar: " + error.message, "error"); return false; }
        avisar(`¡A la aventura, ${fila.name}!`, "exito");
        router.push(`/personajes/${data.id}`);
        return true;
      }} />
  );
}
