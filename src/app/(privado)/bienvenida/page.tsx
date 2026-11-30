"use client";

import { Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Cargando from "@/components/Cargando";
import Encabezado from "@/components/Encabezado";
import Pantalla from "@/components/Pantalla";
import Tarjeta from "@/components/Tarjeta";
import { guardarProgreso, leerProgreso, omitir } from "@/lib/tutorial/progreso";

export default function Pagina() {
  return (
    <Suspense fallback={<Cargando />}>
      <Bienvenida />
    </Suspense>
  );
}

// Bienvenida justo después de crear la cuenta: aprender a jugar, ver solo la app o saltarlo.
function Bienvenida() {
  const router = useRouter();
  const s = useSearchParams().get("siguiente");
  // Si venía de un enlace (por ejemplo a una sala), se respeta. Solo rutas internas.
  const destino = s && s.startsWith("/") && !s.startsWith("//") ? s : "/personajes";

  function aprender() {
    guardarProgreso({ ...leerProgreso(), estado: "en_curso" });
    router.push("/aprender");
  }
  function yaSe() {
    omitir();
    router.push(destino);
  }

  const opcion = (runa: string, titulo: string, texto: string) => (
    <span className="flex items-center gap-4 text-left">
      <span className="runa resaltado bienvenida-runa" aria-hidden>{runa}</span>
      <span className="flex flex-col gap-1">
        <span className="titulo text-xl">{titulo}</span>
        <span className="apagado text-sm">{texto}</span>
      </span>
    </span>
  );

  return (
    <Pantalla centrada>
      <Encabezado titulo="¡Te damos la bienvenida!" centrado />
      <p className="apagado -mt-2 text-center">Tu cuenta está lista. ¿Cómo quieres empezar?</p>
      <Tarjeta onClick={aprender} className="bienvenida-opcion">
        {opcion("ᛊ", "Aprender a jugar D&D", "La Senda del Aventurero: lecciones cortas con dados de verdad y un combate de práctica.")}
      </Tarjeta>
      <Tarjeta onClick={() => router.push(destino)} className="bienvenida-opcion">
        {opcion("ᛖ", "Solo enséñame la app", "Vas a tus personajes; la primera vez que abras una hoja, te la enseñamos en medio minuto.")}
      </Tarjeta>
      <Tarjeta onClick={yaSe} className="bienvenida-opcion">
        {opcion("ᚷ", "Ya sé jugar", "Directo a tus personajes. Si cambias de idea, la Senda sigue en «Cómo jugar» y en Perfil.")}
      </Tarjeta>
    </Pantalla>
  );
}
