"use client";

import Link from "next/link";
import { createContext, useContext, useEffect, useRef, useState, type ButtonHTMLAttributes, type ReactNode } from "react";

/** Ajuste manual opcional: el valor calculado, el fijado a mano (si hay) y cómo guardarlo (null = volver a automático). */
export type Ajuste = { calculado: number; actual?: number; conSigno?: boolean; guardar: (v: number | null) => Promise<boolean> | void };
/** aprende: dirección de la lección de la Senda que lo explica (enlace "Aprende más"). */
export type TextoAyuda = { titulo: string; texto: string; ajuste?: Ajuste; aprende?: string };

const conSigno = (n: number, signo = true) => (signo && n >= 0 ? `+${n}` : `${n}`);

function PanelAjuste({ ajuste, cerrar }: { ajuste: Ajuste; cerrar: () => void }) {
  const [valor, setValor] = useState(String(ajuste.actual ?? ajuste.calculado));
  const n = Number(valor);
  const valido = valor.trim() !== "" && Number.isInteger(n) && Math.abs(n) <= 99;
  return (
    <form className="mt-4 flex flex-col gap-2 border-t border-[var(--borde-suave)] pt-4"
      onSubmit={(e) => { e.preventDefault(); if (valido) { ajuste.guardar(n); cerrar(); } }}>
      <p className="text-sm">
        <span className="apagado">Automático: </span><b className="numero">{conSigno(ajuste.calculado, ajuste.conSigno)}</b>
        {ajuste.actual !== undefined && <> · <span className="text-[var(--gold)]">ahora a mano: <b className="numero">{conSigno(ajuste.actual, ajuste.conSigno)}</b> ✎</span></>}
      </p>
      <label htmlFor="ajuste-manual" className="etiqueta">Ajustar a mano (si tu DM lo indica o tienes un objeto mágico)</label>
      <div className="flex gap-2">
        <input id="ajuste-manual" type="number" inputMode="numeric" className="campo numero w-24! text-center"
          value={valor} onChange={(e) => setValor(e.target.value)} />
        <button type="submit" className="btn btn-oro flex-1" disabled={!valido}>Fijar</button>
      </div>
      {ajuste.actual !== undefined && (
        <button type="button" className="btn btn-magia" onClick={() => { ajuste.guardar(null); cerrar(); }}>Volver a automático</button>
      )}
    </form>
  );
}

const Contexto = createContext<(a: TextoAyuda) => void>(() => {});

// Muestra una explicación corta en una hoja que sube desde abajo.
// Uso: envolver la pantalla en <ProveedorAyuda> y usar <Pulsable ayuda={...}> en los botones.
export function ProveedorAyuda({ children }: { children: ReactNode }) {
  const [ayuda, setAyuda] = useState<TextoAyuda | null>(null);
  const cerrar = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!ayuda) return;
    if (!ayuda.ajuste) cerrar.current?.focus();
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setAyuda(null);
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [ayuda]);

  return (
    <Contexto.Provider value={setAyuda}>
      {children}
      {ayuda && (
        <div className="ayuda-fondo" onClick={() => setAyuda(null)}>
          <div className="ayuda" role="dialog" aria-modal="true" aria-labelledby="ayuda-titulo" onClick={(e) => e.stopPropagation()}>
            <h2 id="ayuda-titulo" className="titulo text-2xl">{ayuda.titulo}</h2>
            <p className="mt-2">{ayuda.texto}</p>
            {ayuda.aprende && (
              <Link href={ayuda.aprende} className="resaltado toque" onClick={() => setAyuda(null)}>
                Aprende más en la Senda ›
              </Link>
            )}
            {ayuda.ajuste && <PanelAjuste ajuste={ayuda.ajuste} cerrar={() => setAyuda(null)} />}
            <button ref={cerrar} type="button" className="btn btn-piedra mt-4" onClick={() => setAyuda(null)}>Entendido</button>
          </div>
        </div>
      )}
    </Contexto.Provider>
  );
}

export const useAyuda = () => useContext(Contexto);

type PropsPulsable = { ayuda: TextoAyuda; onTocar?: () => void } & Omit<ButtonHTMLAttributes<HTMLButtonElement>, "onClick">;

// Botón con dos gestos: tocar hace la acción normal; mantener pulsado medio segundo muestra la ayuda.
export function Pulsable({ ayuda, onTocar, className = "", children, ...resto }: PropsPulsable) {
  const mostrar = useAyuda();
  const temporizador = useRef<ReturnType<typeof setTimeout> | null>(null);
  const mostrada = useRef(false);

  const cancelar = () => { if (temporizador.current) clearTimeout(temporizador.current); temporizador.current = null; };

  return (
    <button type="button" {...resto}
      className={`pulsable ${className}`.trim()}
      title={ayuda.texto}
      onPointerDown={() => {
        mostrada.current = false;
        cancelar();
        temporizador.current = setTimeout(() => { mostrada.current = true; mostrar(ayuda); }, 500);
      }}
      onPointerUp={cancelar}
      onPointerLeave={cancelar}
      onPointerCancel={cancelar}
      onContextMenu={(e) => e.preventDefault()}
      onClick={() => {
        // Si se mostró la ayuda, soltar el dedo no debe tirar el dado.
        if (mostrada.current) { mostrada.current = false; return; }
        onTocar?.();
      }}>
      {children}
    </button>
  );
}
