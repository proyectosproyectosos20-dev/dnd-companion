"use client";

import { useState } from "react";
import Boton from "@/components/Boton";
import Encabezado from "@/components/Encabezado";
import Pantalla from "@/components/Pantalla";
import { borradorInicial, calcular, faltaEnPaso, filaPersonaje, type Borrador } from "./creador";
import PasoRaza from "./PasoRaza";
import PasoClase from "./PasoClase";
import PasoAtributos from "./PasoAtributos";
import PasoHabilidades from "./PasoHabilidades";
import PasoResumen from "./PasoResumen";

const PASOS = [
  { nombre: "Nombre y raza", Componente: PasoRaza },
  { nombre: "Clase", Componente: PasoClase },
  { nombre: "Atributos", Componente: PasoAtributos },
  { nombre: "Habilidades", Componente: PasoHabilidades },
  { nombre: "Resumen", Componente: PasoResumen },
];

export type FilaNueva = ReturnType<typeof filaPersonaje>;

type Props = {
  titulo: string;
  volver: { href: string; texto: string };
  /** Qué hacer con el personaje terminado. Devuelve false si no se pudo guardar. */
  alCrear: (fila: FilaNueva) => Promise<boolean>;
  /** Texto pequeño bajo el título (por ejemplo para avisar que es una hoja temporal). */
  nota?: string;
};

// Asistente de creación en 5 pasos. Se usa con cuenta (guarda en Supabase) y sin cuenta (guarda en el dispositivo).
export default function Asistente({ titulo, volver, alCrear, nota }: Props) {
  const [b, setB] = useState<Borrador>(borradorInicial);
  const [paso, setPaso] = useState(0);
  const [intento, setIntento] = useState(false);
  const [guardando, setGuardando] = useState(false);

  const k = calcular(b);
  const falta = faltaEnPaso(paso, b, k);
  const { Componente } = PASOS[paso];
  const ultimo = paso === PASOS.length - 1;

  const cambiar = (c: Partial<Borrador>) => setB((x) => ({ ...x, ...c }));

  function ir(n: number) {
    setPaso(n);
    setIntento(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function siguiente() {
    if (falta) { setIntento(true); return; }
    if (!ultimo) { ir(paso + 1); return; }
    setGuardando(true);
    const ok = await alCrear(filaPersonaje(b, k));
    if (!ok) setGuardando(false);
  }

  return (
    <Pantalla>
      <Encabezado volver={volver} sobretitulo={`Paso ${paso + 1} de ${PASOS.length} · ${PASOS[paso].nombre}`} titulo={titulo} />
      {nota && paso === 0 && <p className="apagado -mt-3 text-sm">{nota}</p>}

      <div className="progreso" aria-hidden>
        <ol style={{ "--pasos": PASOS.length } as React.CSSProperties}>
          {PASOS.map((p, i) => <li key={p.nombre} className={i < paso ? "hecho" : i === paso ? "actual" : ""} />)}
        </ol>
      </div>

      <Componente b={b} k={k} cambiar={cambiar} />

      <div className="flex flex-col gap-3">
        {intento && falta && <p className="peligro text-center" role="alert">{falta}</p>}
        <Boton onClick={siguiente} cargando={guardando}>{ultimo ? "Crear personaje" : "Siguiente"}</Boton>
        {paso > 0
          ? <Boton variante="magia" onClick={() => ir(paso - 1)}>Atrás</Boton>
          : <Boton variante="magia" href={volver.href}>Cancelar</Boton>}
      </div>
    </Pantalla>
  );
}
