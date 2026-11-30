"use client";

import { useEffect, useState } from "react";
import Boton from "@/components/Boton";
import Encabezado from "@/components/Encabezado";
import { CAPITULOS } from "@/lib/tutorial/contenido";
import { useProgresoTutorial } from "@/lib/tutorial/progreso";
import Bloques from "./Bloques";

/** Todas las lecciones en orden, con su capítulo y su posición. */
const TODAS = CAPITULOS.flatMap((capitulo, nCap) =>
  capitulo.lecciones.map((leccion, nLec) => ({ capitulo, nCap, leccion, nLec })));

// Una lección de la Senda: título, bloques y "Lección completada" al final.
export default function VisorLeccion({ id }: { id: string }) {
  const { progreso, montado, marcarHecha, abrirLeccion } = useProgresoTutorial();
  const [recienHecha, setRecienHecha] = useState(false);
  const pos = TODAS.findIndex((x) => x.leccion.id === id);

  // Recuerda esta lección como la última abierta (para "Continuar").
  useEffect(() => { if (pos >= 0) abrirLeccion(id); }, [id, pos, abrirLeccion]);

  if (pos < 0) {
    return (
      <>
        <Encabezado volver={{ href: "/aprender", texto: "La Senda" }} titulo="Lección no encontrada" />
        <p className="apagado">Esta lección no existe o cambió de nombre.</p>
        <Boton href="/aprender">Volver a la Senda</Boton>
      </>
    );
  }

  const { capitulo, nCap, leccion, nLec } = TODAS[pos];
  const siguiente = TODAS[pos + 1];
  const hecha = recienHecha || (montado && progreso.hechas.includes(id));
  const finDeCapitulo = nLec === capitulo.lecciones.length - 1;

  function completar() {
    marcarHecha(id);
    setRecienHecha(true);
  }

  return (
    <>
      <Encabezado volver={{ href: "/aprender", texto: "La Senda" }}
        sobretitulo={<><span className="runa mr-1" aria-hidden>{capitulo.runa}</span>Capítulo {nCap + 1} · {capitulo.titulo} · {leccion.minutos} min</>}
        titulo={leccion.titulo} />

      <Bloques bloques={leccion.bloques} runa={capitulo.runa} leccionId={leccion.id} />

      <div className="tarjeta tarjeta-bloque flex flex-col gap-3" aria-live="polite">
        {!hecha ? (
          <Boton onClick={completar}>Lección completada</Boton>
        ) : (
          <>
            {finDeCapitulo && recienHecha ? (
              <div className="text-center">
                <span className="runa resaltado leccion-fin-runa" aria-hidden>{capitulo.runa}</span>
                <p className="titulo text-xl">¡Capítulo «{capitulo.titulo}» terminado!</p>
                <p className="apagado text-sm">Su piedra ya brilla en la Senda.</p>
              </div>
            ) : (
              <p className="resaltado text-center">{recienHecha ? "¡Lección completada!" : "Ya completaste esta lección."}</p>
            )}
            {siguiente ? (
              <Boton href={`/aprender/${siguiente.leccion.id}`}>Siguiente lección</Boton>
            ) : (
              <p className="resaltado text-center">¡Es la última lección de la Senda!</p>
            )}
            <Boton href="/aprender" variante="piedra">Volver a la Senda</Boton>
          </>
        )}
      </div>
    </>
  );
}
