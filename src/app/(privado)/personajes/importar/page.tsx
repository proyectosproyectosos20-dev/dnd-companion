"use client";

import { useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { borrarHojaLocal, filaDesdeLocal, leerHojaLocal, leerServidor, suscribir } from "@/lib/hojaLocal";
import { useAviso } from "@/components/Avisos";
import Boton from "@/components/Boton";
import Emblema from "@/components/Emblema";
import Encabezado from "@/components/Encabezado";
import Pantalla from "@/components/Pantalla";
import Tarjeta from "@/components/Tarjeta";

// Pasa la hoja temporal del modo rápido a la cuenta. Si no hay sesión, el guardián manda a login y vuelve aquí.
export default function Importar() {
  const router = useRouter();
  const avisar = useAviso();
  const pj = useSyncExternalStore(suscribir, leerHojaLocal, leerServidor);
  const [guardando, setGuardando] = useState(false);

  async function importar() {
    if (!pj) return;
    setGuardando(true);
    const { data, error } = await createClient().from("characters").insert(filaDesdeLocal(pj)).select("id").single();
    if (error) { setGuardando(false); avisar("No se pudo guardar: " + error.message, "error"); return; }
    borrarHojaLocal();
    avisar(`${pj.name} ya está en tu cuenta. ¡Ahora puedes llevarlo a una sala!`, "exito");
    router.replace(`/personajes/${data.id}`);
  }

  return (
    <Pantalla>
      <Encabezado volver={{ href: "/personajes", texto: "Mis personajes" }} titulo="Guardar hoja temporal" />
      {!pj ? (
        <>
          <p className="apagado">No hay ninguna hoja temporal en este dispositivo.</p>
          <Boton href="/personajes" variante="piedra">Ir a mis personajes</Boton>
        </>
      ) : (
        <>
          <Tarjeta>
            <div className="flex items-center gap-4">
              <Emblema nombre={pj.name} raza={pj.race} colorClave={pj.details?.color} emblema={pj.details?.emblema} />
              <div className="min-w-0">
                <div className="titulo truncate text-2xl">{pj.name}</div>
                <div className="apagado">{[pj.race, pj.class].filter(Boolean).join(" · ")} · Nivel {pj.level}</div>
              </div>
            </div>
          </Tarjeta>
          <p>Se guardará en tu cuenta con todo lo que tiene (vida, ataques, conjuros, equipo, notas) y se quitará de este dispositivo.</p>
          <Boton onClick={importar} cargando={guardando}>Guardar en mi cuenta</Boton>
          <Boton variante="magia" href="/rapido/hoja">Ahora no</Boton>
        </>
      )}
    </Pantalla>
  );
}
