"use client";

import { useState } from "react";
import { dado } from "@/lib/dados";
import DadosRapidos from "@/components/DadosRapidos";
import Encabezado from "@/components/Encabezado";
import Pantalla from "@/components/Pantalla";
import Tarjeta from "@/components/Tarjeta";

type Tirada = { id: number; caras: number; valor: number; hora: string };

let siguiente = 1;

export default function Dados() {
  const [tiradas, setTiradas] = useState<Tirada[]>([]);
  const ultima = tiradas[0];

  function tirar(caras: number) {
    const t = { id: siguiente++, caras, valor: dado(caras), hora: new Date().toLocaleTimeString("es", { hour: "2-digit", minute: "2-digit" }) };
    setTiradas((l) => [t, ...l].slice(0, 20));
  }

  const critico = ultima?.caras === 20 && ultima.valor === 20;
  const pifia = ultima?.caras === 20 && ultima.valor === 1;

  return (
    <Pantalla>
      <Encabezado centrado titulo="Dados" />

      <Tarjeta className="items-center text-center!">
        <div className="etiqueta">{ultima ? `d${ultima.caras}` : "Elige un dado"}</div>
        <div className={`numero text-7xl ${critico ? "resaltado" : pifia ? "peligro" : ""}`} aria-live="polite">
          {ultima ? ultima.valor : "–"}
        </div>
        <div className="apagado h-6">{critico ? "¡20 natural!" : pifia ? "Pifia (1 natural)" : ""}</div>
      </Tarjeta>

      <DadosRapidos onTirar={tirar} />
      <p className="apagado text-center text-sm">
        Estas tiradas son solo para ti. Para que las vea tu grupo, tira desde tu hoja o desde la sala.
      </p>

      {tiradas.length > 1 && (
        <Tarjeta lista titulo="Anteriores">
          {tiradas.slice(1).map((t) => (
            <div key={t.id} className="fila fila-texto justify-between py-2!">
              <span>d{t.caras} <span className="apagado text-sm">· {t.hora}</span></span>
              <b className="numero text-xl">{t.valor}</b>
            </div>
          ))}
        </Tarjeta>
      )}
    </Pantalla>
  );
}
