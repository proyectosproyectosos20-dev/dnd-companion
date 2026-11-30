"use client";

import { useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { leerHojaLocal, leerServidor, suscribir } from "@/lib/hojaLocal";
import BandejaDados from "@/components/BandejaDados";
import Boton from "@/components/Boton";
import Emblema from "@/components/Emblema";
import Encabezado from "@/components/Encabezado";
import Pantalla from "@/components/Pantalla";
import Tarjeta from "@/components/Tarjeta";

// Modo rápido: sin cuenta y sin internet. Dados y una hoja temporal guardada en este dispositivo.
export default function Rapido() {
  const router = useRouter();
  const pj = useSyncExternalStore(suscribir, leerHojaLocal, leerServidor);

  function crearOtra() {
    if (confirm(`Crear una hoja nueva reemplazará a ${pj?.name}. ¿Seguir?`)) router.push("/rapido/nuevo");
  }

  return (
    <Pantalla>
      <Encabezado volver={{ href: "/", texto: "Inicio" }} titulo="Jugar rápido" />
      <p className="apagado -mt-2">
        Sin cuenta y sin internet: perfecto para jugar en la misma mesa. Todo se guarda solo en este dispositivo.
      </p>

      <Tarjeta titulo="Tu hoja temporal">
        {pj ? (
          <>
            <Link href="/rapido/hoja" className="flex items-center gap-4">
              <Emblema nombre={pj.name} raza={pj.race} colorClave={pj.details?.color} emblema={pj.details?.emblema} />
              <span className="min-w-0 flex-1">
                <span className="titulo block truncate text-2xl">{pj.name}</span>
                <span className="apagado block">{[pj.race, pj.class].filter(Boolean).join(" · ")} · Vida {pj.hp_current}/{pj.hp_max}</span>
              </span>
            </Link>
            <Boton href="/rapido/hoja">Abrir hoja</Boton>
            <Boton variante="magia" onClick={crearOtra}>Crear otra</Boton>
          </>
        ) : (
          <>
            <p className="apagado text-sm">Crea un personaje en 5 pasos. Luego podrás guardarlo en una cuenta si quieres.</p>
            <Boton href="/rapido/nuevo">Crear hoja temporal</Boton>
          </>
        )}
      </Tarjeta>

      <Tarjeta titulo="Dados">
        <BandejaDados conHistorial />
      </Tarjeta>

      <p className="apagado text-center text-sm">
        ¿Quieres salas con tu grupo a distancia? <Link href="/login?modo=registro" className="resaltado">Crea una cuenta gratis</Link>.
      </p>
      <Link href="/aprender" className="resaltado toque self-center text-sm">¿Primera vez? Aprende a jugar paso a paso ›</Link>
    </Pantalla>
  );
}
