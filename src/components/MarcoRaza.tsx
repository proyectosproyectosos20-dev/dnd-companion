import Image from "next/image";
import type { ReactNode } from "react";
import { selloDeRaza } from "@/lib/razas/sellos";
import SelloRaza from "./SelloRaza";

type Props = {
  /** Nombre o clave de la raza ("Enano", "Draconato"…). */
  raza: string | null | undefined;
  /** Tamaño del marco en píxeles (ancho = alto). */
  tam?: number;
  /** Lo que va dentro del marco. Por defecto, el sello de la raza al 55 % del tamaño. */
  children?: ReactNode;
  className?: string;
};

// Marco de retrato de la raza con el sello (u otro contenido) centrado encima.
// El marco es decorativo; el sello por defecto sí lleva su texto alternativo.
// Si la raza no tiene marco, se pinta un anillo dorado sencillo.
export default function MarcoRaza({ raza, tam = 160, children, className = "" }: Props) {
  const sello = selloDeRaza(raza);
  const interior = Math.round(tam * 0.55);
  return (
    // El tamaño va en la variable --marco para que una clase (con !important) pueda cambiarlo
    // según la pantalla; el centro mide siempre el 55 % y el sello lo llena.
    <div className={`marco-raza ${className}`.trim()} style={{ ["--marco" as string]: `${tam}px` }}>
      {sello ? (
        <Image src={sello.marco} alt="" width={tam} height={tam} unoptimized aria-hidden
          className="marco-raza-imagen" draggable={false} />
      ) : (
        <span className="marco-raza-anillo" aria-hidden />
      )}
      <div className="marco-raza-centro">
        {children ?? <SelloRaza raza={raza} tam={interior} respaldo={{ nombre: raza || "?" }} />}
      </div>
    </div>
  );
}
