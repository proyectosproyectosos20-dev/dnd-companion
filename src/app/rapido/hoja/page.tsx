"use client";

import { useSyncExternalStore } from "react";
import Link from "next/link";
import { actualizarHojaLocal, leerHojaLocal, leerServidor, suscribir } from "@/lib/hojaLocal";
import { useAviso } from "@/components/Avisos";
import Boton from "@/components/Boton";
import Cargando from "@/components/Cargando";
import Pantalla from "@/components/Pantalla";
import HojaPersonaje from "@/components/hoja/HojaPersonaje";
import { useMontado } from "@/components/useMontado";

// La hoja temporal del modo rápido: la misma hoja completa, guardada en el dispositivo.
export default function HojaTemporal() {
  const avisar = useAviso();
  const montado = useMontado();
  const pj = useSyncExternalStore(suscribir, leerHojaLocal, leerServidor);

  if (!montado) return <Cargando />;
  if (!pj) return (
    <Pantalla centrada>
      <p className="text-center">Todavía no tienes una hoja temporal en este dispositivo.</p>
      <Boton href="/rapido/nuevo">Crear hoja temporal</Boton>
      <Boton variante="magia" href="/rapido">Volver</Boton>
    </Pantalla>
  );

  return (
    <HojaPersonaje pj={pj} volver={{ href: "/rapido", texto: "Jugar rápido" }}
      guardar={async (campos) => {
        const ok = actualizarHojaLocal(campos);
        if (!ok) avisar("No se pudo guardar en este dispositivo.", "error");
        return ok;
      }}
      aviso={
        <div className="aviso-temporal">
          <span><b>Hoja temporal:</b> solo está en este dispositivo.</span>
          <Link href="/personajes/importar" className="resaltado shrink-0 font-bold">Guardar en mi cuenta ›</Link>
        </div>
      } />
  );
}
