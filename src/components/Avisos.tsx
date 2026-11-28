"use client";

import { createContext, useCallback, useContext, useState, type ReactNode } from "react";

type Tipo = "info" | "exito" | "error";
type Aviso = { id: number; texto: string; tipo: Tipo };
type Avisar = (texto: string, tipo?: Tipo) => void;

const Contexto = createContext<Avisar>(() => {});

// Muestra mensajes cortos flotantes arriba de la pantalla.
// Uso: const avisar = useAviso(); avisar("Guardado", "exito");
export function useAviso() {
  return useContext(Contexto);
}

let siguiente = 1;

export function ProveedorAvisos({ children }: { children: ReactNode }) {
  const [avisos, setAvisos] = useState<Aviso[]>([]);

  const avisar = useCallback<Avisar>((texto, tipo = "info") => {
    if (!texto) return;
    const id = siguiente++;
    setAvisos((a) => [...a.filter((x) => x.texto !== texto), { id, texto, tipo }].slice(-3));
    setTimeout(() => setAvisos((a) => a.filter((x) => x.id !== id)), tipo === "error" ? 6000 : 3000);
  }, []);

  return (
    <Contexto.Provider value={avisar}>
      {children}
      <div className="avisos" aria-live="polite">
        {avisos.map((a) => (
          <button key={a.id} type="button" className={`aviso aviso-${a.tipo}`}
            onClick={() => setAvisos((l) => l.filter((x) => x.id !== a.id))}>
            {a.texto}
          </button>
        ))}
      </div>
    </Contexto.Provider>
  );
}
