"use client";

import { createContext, useContext, useEffect, useRef, useState, type ButtonHTMLAttributes, type ReactNode } from "react";

export type TextoAyuda = { titulo: string; texto: string };

const Contexto = createContext<(a: TextoAyuda) => void>(() => {});

// Muestra una explicación corta en una hoja que sube desde abajo.
// Uso: envolver la pantalla en <ProveedorAyuda> y usar <Pulsable ayuda={...}> en los botones.
export function ProveedorAyuda({ children }: { children: ReactNode }) {
  const [ayuda, setAyuda] = useState<TextoAyuda | null>(null);
  const cerrar = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!ayuda) return;
    cerrar.current?.focus();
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
