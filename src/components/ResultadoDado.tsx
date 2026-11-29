"use client";

import { useEffect, useState } from "react";
import { explicar, type Resultado } from "@/lib/dados";

// Forma de cada dado (lienzo de 100 × 100).
const FORMAS: Record<number, string> = {
  4: "50,8 94,88 6,88",
  6: "14,14 86,14 86,86 14,86",
  8: "50,4 94,50 50,96 6,50",
  10: "50,4 92,42 50,96 8,42",
  12: "50,4 95,37 78,92 22,92 5,37",
  20: "50,3 93,27 93,73 50,97 7,73 7,27",
};
const forma = (caras: number) => FORMAS[caras] ?? (caras === 100 ? FORMAS[10] : FORMAS[20]);

/** Dibujo de un dado con un número dentro. */
export function Dado({ caras, valor, estado, tam = 64 }: { caras: number; valor: number | string; estado?: "critico" | "pifia" | "rodando"; tam?: number }) {
  return (
    <svg width={tam} height={tam} viewBox="0 0 100 100" className={`dado-svg ${estado ?? ""}`} aria-hidden>
      <polygon points={forma(caras)} className="cara" />
      {caras === 20 && <polygon points="50,24 76,68 24,68" className="arista" />}
      <text x="50" y={caras === 4 ? 68 : 54} textAnchor="middle" dominantBaseline="middle" className="numero-dado"
        fontSize={String(valor).length > 2 ? 26 : 34}>{valor}</text>
    </svg>
  );
}

const sinMovimiento = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * Muestra una tirada: el dado gira con números al azar medio segundo y luego enseña el resultado.
 * Los 20 naturales brillan en turquesa y los 1 naturales tiemblan en rojo.
 */
// claro: para la barra de la hoja. Más bajo y con la explicación en palabras ("Sacaste 12 + 2 de bono").
export default function ResultadoDado({ r, compacto, vacio, claro }: { r: Resultado | null; compacto?: boolean; vacio?: string; claro?: boolean }) {
  // `listo` guarda el id de la última tirada que ya terminó de girar.
  const [falso, setFalso] = useState(1);
  const [listo, setListo] = useState<number | null>(null);

  useEffect(() => {
    if (!r || sinMovimiento()) return;
    let n = 0;
    const intervalo = setInterval(() => {
      n++;
      setFalso(1 + Math.floor(Math.random() * r.caras));
      if (n >= 9) { clearInterval(intervalo); setListo(r.id); }
    }, 50);
    return () => clearInterval(intervalo);
  }, [r]);

  if (!r) return <p className={`apagado text-center ${claro ? "resultado-vacio" : "py-2"}`}>{vacio ?? "Toca un dado para tirar"}</p>;

  const rodando = listo !== r.id && !sinMovimiento();
  const critico = !rodando && r.nat === 20;
  const pifia = !rodando && r.nat === 1;
  const valorDado = rodando ? falso : (r.nat ?? r.total);

  return (
    <div className={`resultado ${compacto ? "compacto" : ""} ${claro ? "claro" : ""}`} aria-live="polite" aria-atomic="true">
      <Dado caras={r.caras} valor={valorDado} tam={claro ? 44 : compacto ? 52 : 76} estado={rodando ? "rodando" : critico ? "critico" : pifia ? "pifia" : undefined} />
      <div className="min-w-0 flex-1">
        <div className="etiqueta truncate">{r.etiqueta}</div>
        <div className="apagado text-sm">
          {rodando ? "…" : claro ? explicar(r) : r.detalle}
          {r.modo !== "normal" && !rodando && !(claro && r.nat !== null) ? ` · ${r.modo}` : ""}
        </div>
        {critico && <div className="resaltado font-bold">¡20 natural!</div>}
        {pifia && <div className="peligro font-bold">Pifia (1 natural)</div>}
      </div>
      <div className={`numero ${claro ? "text-4xl" : compacto ? "text-5xl" : "text-6xl"} ${critico ? "brillo" : pifia ? "peligro" : ""} ${rodando ? "opacity-30" : ""}`}>
        {rodando ? "?" : r.total}
      </div>
    </div>
  );
}
