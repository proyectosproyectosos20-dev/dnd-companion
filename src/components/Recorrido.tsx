"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";

export type PasoRecorrido = {
  /** Elemento a iluminar: [data-recorrido="…"]. Sin él, la explicación sale en el centro. */
  objetivo?: string;
  titulo: string;
  texto: string;
};

const nada = () => () => {};

/** Si el recorrido con esta clave ya se vio en este dispositivo. */
export function useRecorridoVisto(clave: string) {
  return useSyncExternalStore(nada, () => localStorage.getItem(`dicehall:recorrido:${clave}`) === "visto", () => true);
}

export function olvidarRecorrido(clave: string) {
  localStorage.removeItem(`dicehall:recorrido:${clave}`);
}

type Caja = { top: number; left: number; width: number; height: number };

// Recorrido guiado: oscurece la pantalla, ilumina cada parte y explica qué es.
export default function Recorrido({ clave, pasos, onTerminar }: { clave: string; pasos: PasoRecorrido[]; onTerminar: () => void }) {
  const [i, setI] = useState(0);
  const [caja, setCaja] = useState<Caja | null>(null);
  const tarjeta = useRef<HTMLDivElement>(null);
  const paso = pasos[i];
  const ultimo = i === pasos.length - 1;

  const terminar = useCallback(() => {
    localStorage.setItem(`dicehall:recorrido:${clave}`, "visto");
    onTerminar();
  }, [clave, onTerminar]);

  // Coloca el foco sobre el elemento del paso actual (y lo sigue si se mueve la pantalla).
  useLayoutEffect(() => {
    const el = paso.objetivo ? document.querySelector<HTMLElement>(`[data-recorrido="${paso.objetivo}"]`) : null;
    if (el) el.scrollIntoView({ block: "center", behavior: "instant" as ScrollBehavior });
    const medir = () => {
      const r = el?.getBoundingClientRect();
      setCaja(r ? { top: r.top - 6, left: r.left - 6, width: r.width + 12, height: r.height + 12 } : null);
    };
    medir();
    window.addEventListener("resize", medir);
    window.addEventListener("scroll", medir, true);
    return () => { window.removeEventListener("resize", medir); window.removeEventListener("scroll", medir, true); };
  }, [paso]);

  useEffect(() => {
    tarjeta.current?.focus();
    const tecla = (e: KeyboardEvent) => {
      if (e.key === "Escape") terminar();
      if (e.key === "ArrowRight" && !ultimo) setI((x) => x + 1);
      if (e.key === "ArrowLeft" && i > 0) setI((x) => x - 1);
    };
    window.addEventListener("keydown", tecla);
    return () => window.removeEventListener("keydown", tecla);
  }, [i, ultimo, terminar]);

  // La explicación va debajo del elemento si está en la mitad de arriba; si no, encima.
  const alto = typeof window !== "undefined" ? window.innerHeight : 800;
  const abajo = caja ? caja.top + caja.height / 2 < alto / 2 : true;
  const posicion = !caja
    ? { top: "50%", transform: "translate(-50%, -50%)" }
    : abajo ? { top: Math.min(caja.top + caja.height + 12, alto - 220) } : { bottom: Math.max(alto - caja.top + 12, 12) };

  return (
    <div className="recorrido" role="dialog" aria-modal="true" aria-labelledby="recorrido-titulo">
      {caja ? <div className="recorrido-foco" style={caja} /> : <div className="recorrido-fondo" />}
      <div ref={tarjeta} tabIndex={-1} className="recorrido-tarjeta" style={posicion}>
        <div className="etiqueta">Paso {i + 1} de {pasos.length}</div>
        <h2 id="recorrido-titulo" className="titulo text-2xl">{paso.titulo}</h2>
        <p>{paso.texto}</p>
        {ultimo && <Link href="/como-jugar" className="resaltado toque -mx-2 self-start" onClick={terminar}>Leer la guía completa ›</Link>}
        <div className="flex items-center gap-2">
          {!ultimo && <button type="button" className="apagado toque" onClick={terminar}>Saltar</button>}
          <span className="flex-1" />
          {i > 0 && <button type="button" className="btn btn-piedra w-auto! min-h-11! px-4! text-xs!" onClick={() => setI(i - 1)}>Atrás</button>}
          <button type="button" className="btn btn-oro w-auto! min-h-11! px-4! text-xs!" onClick={() => (ultimo ? terminar() : setI(i + 1))}>
            {ultimo ? "¡A jugar!" : "Siguiente"}
          </button>
        </div>
      </div>
    </div>
  );
}
