"use client";

import { useState } from "react";
import { useAviso } from "@/components/Avisos";
import Boton from "@/components/Boton";
import Tarjeta from "@/components/Tarjeta";
import { useProgresoTutorial } from "@/lib/tutorial/progreso";

// Tarjeta de "La Senda del Aventurero" para Perfil: avance, Continuar y Empezar de cero.
export default function TarjetaSenda() {
  const avisar = useAviso();
  const { progreso, porcentaje, siguiente, reiniciarProgreso } = useProgresoTutorial();
  const [confirmando, setConfirmando] = useState(false);
  const hechas = progreso.hechas.length;
  const completa = progreso.estado === "completado" || !siguiente;

  const estado = completa ? "¡Completada! Puedes repasar cualquier lección cuando quieras."
    : progreso.estado === "omitido" && hechas === 0 ? "La saltaste al crear tu cuenta. Está aquí para cuando te apetezca."
    : hechas === 0 ? "Aprende a jugar paso a paso: lecciones cortas con dados de verdad y un combate de práctica."
    : `Vas por «${siguiente!.leccion.titulo}» (${siguiente!.capitulo.titulo}).`;

  function empezarDeCero() {
    reiniciarProgreso();
    setConfirmando(false);
    avisar("Listo: la Senda vuelve a empezar desde la primera lección.", "exito");
  }

  return (
    <Tarjeta titulo={<><span className="runa mr-2" aria-hidden>ᛊ</span>La Senda del Aventurero</>} extra={<span className="numero resaltado">{porcentaje} %</span>}>
      <div className="senda-progreso" role="progressbar" aria-label="Avance en la Senda" aria-valuemin={0} aria-valuemax={100} aria-valuenow={porcentaje}>
        <span style={{ width: `${porcentaje}%` }} />
      </div>
      <p className="apagado text-sm">{estado}</p>

      {completa
        ? <Boton href="/aprender" variante="piedra">Volver a verla</Boton>
        : <Boton href={`/aprender/${siguiente!.leccion.id}`}>{hechas === 0 ? "Empezar" : "Continuar"}</Boton>}

      {(hechas > 0 || progreso.estado === "completado") && !confirmando && (
        <button type="button" className="apagado toque self-center text-sm" onClick={() => setConfirmando(true)}>
          Empezar de cero
        </button>
      )}
      {confirmando && (
        <div className="flex flex-col gap-2" role="alert">
          <p className="text-sm">¿Seguro? Se borra tu avance ({hechas} {hechas === 1 ? "lección hecha" : "lecciones hechas"}), también en tu cuenta.</p>
          <Boton variante="peligro" onClick={empezarDeCero}>Sí, empezar de cero</Boton>
          <Boton variante="piedra" onClick={() => setConfirmando(false)}>Cancelar</Boton>
        </div>
      )}
    </Tarjeta>
  );
}
