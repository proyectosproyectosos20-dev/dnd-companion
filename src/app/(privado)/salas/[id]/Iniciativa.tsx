"use client";

import { useEffect, useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { conBono, tirada, type Resultado } from "@/lib/dados";
import { registrar } from "@/lib/bandeja";
import { texto } from "@/lib/reglas";
import { useAviso } from "@/components/Avisos";
import Boton from "@/components/Boton";
import Tarjeta from "@/components/Tarjeta";

export type Entrada = {
  id: string; nombre: string; total: number; des: number;
  tipo: "jugador" | "monstruo"; user_id?: string; character_id?: string | null;
};
export type EstadoIniciativa = { ronda: number; turno: string | null; entradas: Entrada[] };

export const INICIATIVA_VACIA: EstadoIniciativa = { ronda: 0, turno: null, entradas: [] };

type Props = {
  salaId: string;
  yo: string;
  soyDm: boolean;
  estado: EstadoIniciativa | null | undefined;
  /** Mi personaje en la sala (para tirar con su bono de iniciativa). */
  miPj: { id: string; nombre: string; bono: number; des: number } | null;
  /** Se llama con el estado nuevo tras cada cambio (Realtime también lo actualiza). */
  alCambiar: (e: EstadoIniciativa) => void;
  /** Comparte la tirada en el historial de la sala. */
  compartir: (r: Resultado) => void;
};

const amigable = (m: string) =>
  /ini_|Could not find the function|schema cache|iniciativa/i.test(m) && /function|column|schema/i.test(m)
    ? "Falta ejecutar supabase/iniciativa.sql en Supabase."
    : m;

// Orden de iniciativa compartido: los jugadores tiran, el DM añade monstruos y pasa los turnos.
export default function Iniciativa({ salaId, yo, soyDm, estado, miPj, alCambiar, compartir }: Props) {
  const [supabase] = useState(createClient);
  const avisar = useAviso();
  const [monstruo, setMonstruo] = useState("");
  const [bonoMonstruo, setBonoMonstruo] = useState("0");
  const [ocupado, setOcupado] = useState(false);
  const e = estado ?? INICIATIVA_VACIA;
  const enCombate = e.ronda > 0;
  const actual = e.entradas.find((x) => x.id === e.turno);
  const mia = e.entradas.find((x) => x.tipo === "jugador" && x.user_id === yo);

  // Aviso y vibración cuando llega tu turno.
  const turnoAnterior = useRef(e.turno);
  useEffect(() => {
    if (e.turno && e.turno !== turnoAnterior.current && actual?.user_id === yo && actual.tipo === "jugador") {
      avisar("¡Es tu turno!", "exito");
      if (typeof navigator !== "undefined" && "vibrate" in navigator) navigator.vibrate([80, 60, 80]);
    }
    turnoAnterior.current = e.turno;
  }, [e.turno, actual, yo, avisar]);

  async function llamar(funcion: string, args: Record<string, unknown>) {
    setOcupado(true);
    const { data, error } = await supabase.rpc(funcion, { p_campaign: salaId, ...args });
    setOcupado(false);
    if (error) { avisar(amigable(error.message), "error"); return false; }
    alCambiar(data as EstadoIniciativa);
    return true;
  }

  async function tirarMia() {
    if (!miPj) return;
    const r = tirada("Iniciativa", conBono("1d20", miPj.bono))!;
    registrar(r);
    compartir(r);
    await llamar("ini_entrar", { p_nombre: miPj.nombre, p_total: r.total, p_des: miPj.des, p_character: miPj.id });
  }

  async function agregarMonstruo(ev: React.FormEvent) {
    ev.preventDefault();
    const bono = Math.trunc(Number(bonoMonstruo)) || 0;
    const nombre = monstruo.trim() || "Monstruo";
    const r = tirada(`Iniciativa: ${nombre}`, conBono("1d20", bono))!;
    registrar(r);
    if (await llamar("ini_monstruo", { p_nombre: nombre, p_total: r.total, p_des: bono })) {
      avisar(`${nombre}: ${r.detalle} = ${r.total}`, "info");
      setMonstruo("");
    }
  }

  async function corregir(x: Entrada) {
    const v = prompt(`Iniciativa de ${x.nombre}:`, String(x.total));
    if (v === null) return;
    const n = Math.trunc(Number(v));
    if (Number.isFinite(n)) await llamar("ini_cambiar_total", { p_id: x.id, p_total: n });
  }

  return (
    <Tarjeta lista titulo="Iniciativa"
      extra={<span className={enCombate ? "resaltado" : "apagado"}>{enCombate ? `Ronda ${e.ronda}` : "Sin combate"}</span>}>
      {enCombate && actual && (
        <div className={`fila fila-texto turno-actual ${actual.user_id === yo ? "mio" : ""}`} aria-live="polite">
          <span className="runa text-xl" aria-hidden>ᛏ</span>
          <span className="flex-1">
            {actual.user_id === yo && actual.tipo === "jugador" ? <b>¡Es tu turno!</b> : <>Turno de <b>{actual.nombre}</b></>}
          </span>
        </div>
      )}

      {e.entradas.length === 0 && (
        <p className="fila fila-texto apagado text-sm">
          {soyDm ? "Cuando empiece un combate, pide a todos que tiren iniciativa y añade a los monstruos."
            : "Cuando el DM diga «¡tirad iniciativa!», toca el botón de abajo."}
        </p>
      )}

      <ol className="m-0 list-none p-0">
        {e.entradas.map((x, i) => {
          const esTurno = x.id === e.turno;
          const esMia = x.tipo === "jugador" && x.user_id === yo;
          return (
            <li key={x.id} className={`fila fila-texto gap-3 py-2! ${esTurno ? "en-turno" : ""}`}>
              <span className="numero apagado w-5 text-center text-sm">{i + 1}</span>
              <span className="min-w-0 flex-1">
                <span className="block truncate font-bold">
                  {x.nombre}{esMia && <span className="apagado font-normal"> (tú)</span>}
                </span>
                <span className="apagado block text-xs">{x.tipo === "monstruo" ? "Monstruo / PNJ" : "Jugador"}{esTurno ? " · actuando" : ""}</span>
              </span>
              {soyDm ? (
                <button type="button" className="numero text-2xl" onClick={() => corregir(x)} aria-label={`Cambiar iniciativa de ${x.nombre} (${x.total})`}>{x.total}</button>
              ) : (
                <span className="numero text-2xl">{x.total}</span>
              )}
              {(soyDm || esMia) && (
                <button type="button" className="mini h-9! w-9! text-base!" disabled={ocupado}
                  onClick={() => llamar("ini_quitar", { p_id: x.id })} aria-label={`Quitar a ${x.nombre} de la iniciativa`}>×</button>
              )}
            </li>
          );
        })}
      </ol>

      <div className="fila fila-texto flex-col items-stretch! gap-2">
        {miPj && !soyDm && (
          <Boton variante={mia ? "piedra" : "oro"} cargando={ocupado} onClick={tirarMia}>
            {mia ? "Volver a tirar iniciativa" : `Tirar iniciativa (${texto(miPj.bono)})`}
          </Boton>
        )}
        {!miPj && !soyDm && <p className="apagado text-sm">Elige tu personaje en la sala para poder tirar iniciativa.</p>}

        {soyDm && (
          <>
            <form className="flex gap-2" onSubmit={agregarMonstruo}>
              <input className="campo campo-chico flex-1" placeholder="Monstruo (ej. Goblin)" aria-label="Nombre del monstruo"
                maxLength={40} value={monstruo} onChange={(ev) => setMonstruo(ev.target.value)} />
              <input className="campo campo-chico numero w-16! text-center" type="number" aria-label="Bono de iniciativa del monstruo"
                title="Bono de iniciativa (su modificador de Destreza)" value={bonoMonstruo} onChange={(ev) => setBonoMonstruo(ev.target.value)} />
              <button type="submit" className="btn btn-piedra w-auto! min-h-10! px-3! text-xs!" disabled={ocupado}>Añadir</button>
            </form>
            <p className="apagado -mt-1 text-xs">El número es su bono (modificador de Destreza); la app tira el d20 por ti.</p>
            {e.entradas.length > 0 && !enCombate && (
              <Boton cargando={ocupado} onClick={() => llamar("ini_avanzar", { p_paso: 1 })}>Empezar combate</Boton>
            )}
            {enCombate && (
              <div className="grid grid-cols-3 gap-2">
                <button type="button" className="btn btn-piedra min-h-11! text-xs!" disabled={ocupado} onClick={() => llamar("ini_avanzar", { p_paso: -1 })}>◀ Atrás</button>
                <button type="button" className="btn btn-oro col-span-2 min-h-11! text-xs!" disabled={ocupado} onClick={() => llamar("ini_avanzar", { p_paso: 1 })}>Siguiente turno ▶</button>
              </div>
            )}
            {e.entradas.length > 0 && (
              <Boton variante="peligro" onClick={() => confirm("¿Terminar el combate y vaciar la iniciativa?") && llamar("ini_terminar", {})}>
                Terminar combate
              </Boton>
            )}
          </>
        )}
      </div>
    </Tarjeta>
  );
}
