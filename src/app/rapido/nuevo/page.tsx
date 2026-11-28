"use client";

import { useRouter } from "next/navigation";
import { crearHojaLocal } from "@/lib/hojaLocal";
import { useAviso } from "@/components/Avisos";
import Asistente from "@/components/creador/Asistente";

export default function NuevaHojaTemporal() {
  const router = useRouter();
  const avisar = useAviso();
  return (
    <Asistente titulo="Hoja temporal" volver={{ href: "/rapido", texto: "Jugar rápido" }}
      nota="Se guarda solo en este dispositivo, sin cuenta."
      alCrear={async (fila) => {
        try {
          crearHojaLocal(fila);
        } catch {
          avisar("No se pudo guardar en este dispositivo (¿navegador en modo incógnito?).", "error");
          return false;
        }
        avisar(`¡A la aventura, ${fila.name}!`, "exito");
        router.push("/rapido/hoja");
        return true;
      }} />
  );
}
