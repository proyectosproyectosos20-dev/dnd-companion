"use client";

import BandejaDados from "@/components/BandejaDados";
import Encabezado from "@/components/Encabezado";
import Pantalla from "@/components/Pantalla";

export default function Dados() {
  return (
    <Pantalla>
      <Encabezado centrado titulo="Dados" />
      <BandejaDados conHistorial />
      <p className="apagado text-center text-sm">
        Estas tiradas son solo para ti y funcionan sin internet. Para que las vea tu grupo, tira desde tu hoja o desde la sala.
      </p>
    </Pantalla>
  );
}
