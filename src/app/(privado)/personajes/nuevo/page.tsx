"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { useAviso } from "@/components/Avisos";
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

export default function NuevoPersonaje() {
  const router = useRouter();
  const avisar = useAviso();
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
    const { data, error } = await createClient().from("characters").insert(filaPersonaje(b, k)).select("id").single();
    if (error) {
      setGuardando(false);
      avisar(error.message.includes("integer")
        ? "Falta ejecutar supabase/velocidad_decimal.sql en Supabase (velocidad de 7,5 m)."
        : "No se pudo guardar: " + error.message, "error");
      return;
    }
    avisar(`¡${b.nombre.trim()} está listo para la aventura!`, "exito");
    router.push(`/personajes/${data.id}`);
  }

  return (
    <Pantalla>
      <Encabezado volver={{ href: "/personajes", texto: "Mis personajes" }}
        sobretitulo={`Paso ${paso + 1} de ${PASOS.length} · ${PASOS[paso].nombre}`} titulo="Nuevo personaje" />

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
          : <Boton variante="magia" href="/personajes">Cancelar</Boton>}
      </div>
    </Pantalla>
  );
}
