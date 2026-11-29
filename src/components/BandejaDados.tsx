"use client";

import { useState, useSyncExternalStore } from "react";
import { tirada, type Modo, type Resultado } from "@/lib/dados";
import {
  borrarHistorial, cambiarVibrar, historial, historialServidor, puedeVibrar, registrar,
  suscribir, vibrarActivo, vibrarServidor,
} from "@/lib/bandeja";
import { useAviso } from "./Avisos";
import { Dado } from "./ResultadoDado";
import ResultadoDado from "./ResultadoDado";

export const CARAS = [4, 6, 8, 10, 12, 20, 100];

/** Selector Desventaja / Normal / Ventaja (afecta a las tiradas de un solo d20). */
export function SelectorModo({ modo, cambiar }: { modo: Modo; cambiar: (m: Modo) => void }) {
  return (
    <div className="seg" role="radiogroup" aria-label="Ventaja o desventaja">
      {(["desventaja", "normal", "ventaja"] as Modo[]).map((m) => (
        <button key={m} type="button" role="radio" aria-checked={modo === m} className={modo === m ? "on" : ""} onClick={() => cambiar(m)}>
          {m.toUpperCase()}
        </button>
      ))}
    </div>
  );
}

type Props = {
  /** Se llama con cada tirada (por ejemplo para compartirla en la sala). */
  onTirada?: (r: Resultado) => void;
  /** Muestra la lista de tiradas anteriores. */
  conHistorial?: boolean;
  /** Ventaja/desventaja controlado desde fuera (por ejemplo la hoja); si no, la bandeja lleva el suyo. */
  modo?: Modo;
  cambiarModo?: (m: Modo) => void;
};

// Bandeja de dados: dados rápidos, fórmulas libres, ventaja, resultado animado, vibración e historial.
export default function BandejaDados({ onTirada, conHistorial, modo: modoFuera, cambiarModo }: Props) {
  const avisar = useAviso();
  const [modoPropio, setModoPropio] = useState<Modo>("normal");
  const modo = modoFuera ?? modoPropio;
  const setModo = cambiarModo ?? setModoPropio;
  const [formula, setFormula] = useState("");
  const [ultima, setUltima] = useState<Resultado | null>(null);
  const lista = useSyncExternalStore(suscribir, historial, historialServidor);
  const vibrar = useSyncExternalStore(suscribir, vibrarActivo, vibrarServidor);
  const hayVibracion = useSyncExternalStore(suscribir, puedeVibrar, () => false);
  const recientes = [...new Set(lista.map((r) => r.formula).filter((f) => !/^1d\d+$/.test(f)))].slice(0, 4);

  function tirar(f: string, etiqueta = f) {
    const r = tirada(etiqueta, f, { modo });
    if (!r) { avisar(`No entiendo "${f}". Prueba algo como 2d6+3.`, "error"); return; }
    setUltima(r);
    registrar(r);
    onTirada?.(r);
  }

  /** Toque en un dado: si estás escribiendo una fórmula, lo añade; si no, lo tira. */
  function dado(c: number) {
    if (formula.trim()) {
      const m = formula.match(/(?:^|\+)(\d*)d(\d+)$/);
      if (m && Number(m[2]) === c) setFormula(formula.replace(/(\d*)d(\d+)$/, `${Number(m[1] || 1) + 1}d${c}`));
      else setFormula(`${formula}+1d${c}`);
    } else tirar(`1d${c}`, `d${c}`);
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="bandeja-resultado">
        <ResultadoDado r={ultima} vacio="Toca un dado para tirarlo" />
      </div>

      <div className="grid grid-cols-4 gap-2">
        {CARAS.map((c) => (
          <button key={c} type="button" className="boton-dado" onClick={() => dado(c)}
            aria-label={formula.trim() ? `Añadir 1d${c} a la fórmula` : `Tirar d${c}`}>
            <Dado caras={c} valor={c} tam={40} />
            <span className="numero text-xs">d{c}</span>
          </button>
        ))}
      </div>

      <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); if (formula.trim()) tirar(formula.trim()); }}>
        <input className="campo campo-chico numero flex-1" aria-label="Fórmula de dados" placeholder="Fórmula: 2d6+3"
          autoComplete="off" autoCapitalize="none" value={formula} onChange={(e) => setFormula(e.target.value)} />
        {formula && <button type="button" className="mini" aria-label="Borrar fórmula" onClick={() => setFormula("")}>×</button>}
        <button type="submit" className="btn btn-oro w-auto! min-h-11! px-4! text-sm!" disabled={!formula.trim()}>Tirar</button>
      </form>
      {formula.trim()
        ? <p className="apagado -mt-1 text-xs">Toca un dado para añadirlo a la fórmula. Ejemplo: 1d8+1d6+2.</p>
        : recientes.length > 0 && (
          <div className="-mt-1 flex flex-wrap items-center gap-1">
            <span className="apagado text-xs">Repetir:</span>
            {recientes.map((f) => <button key={f} type="button" className="chip magia" onClick={() => tirar(f)}>{f}</button>)}
          </div>
        )}

      <SelectorModo modo={modo} cambiar={setModo} />

      {hayVibracion && (
        <label className="apagado flex min-h-11 items-center gap-2 text-sm">
          <input type="checkbox" className="h-4 w-4 accent-[var(--teal)]" checked={vibrar} onChange={(e) => cambiarVibrar(e.target.checked)} />
          Vibrar al tirar (más fuerte con críticos y pifias)
        </label>
      )}

      {conHistorial && lista.length > 0 && (
        <div className="tarjeta tarjeta-lista">
          <div className="tarjeta-titulo">
            <span>Mis últimas tiradas</span>
            <button type="button" className="apagado" onClick={borrarHistorial}>Borrar</button>
          </div>
          {lista.map((t) => (
            <div key={t.id} className="fila fila-texto justify-between gap-3 py-2!">
              <div className="min-w-0">
                <div className="truncate">{t.etiqueta}</div>
                <div className="apagado truncate text-xs">{t.detalle} · {t.hora}</div>
              </div>
              <b className={`numero text-xl ${t.nat === 20 ? "resaltado" : t.nat === 1 ? "peligro" : ""}`}>{t.total}</b>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
