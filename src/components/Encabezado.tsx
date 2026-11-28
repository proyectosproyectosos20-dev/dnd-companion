import Link from "next/link";
import type { ReactNode } from "react";

type Props = {
  titulo: ReactNode;
  /** Texto pequeño dorado sobre el título (por ejemplo "Elfo · Pícaro · Nivel 1"). */
  sobretitulo?: ReactNode;
  /** Enlace para volver, arriba a la izquierda. */
  volver?: { href: string; texto: string };
  /** Título grande centrado con adorno rúnico. */
  centrado?: boolean;
};

// Cabecera de cada pantalla: enlace para volver, sobretítulo y título.
export default function Encabezado({ titulo, sobretitulo, volver, centrado }: Props) {
  return (
    <header className={centrado ? "text-center" : ""}>
      {volver && (
        <Link href={volver.href} className="volver">
          <span aria-hidden>←</span> {volver.texto}
        </Link>
      )}
      {sobretitulo && <div className={`etiqueta ${volver ? "mt-3" : ""}`}>{sobretitulo}</div>}
      <h1 className={`titulo ${centrado ? "text-4xl" : "text-3xl"}`}>{titulo}</h1>
      {centrado && <div className="runas-adorno" aria-hidden>ᚢ ᚱ ᛁ ᚨ ᛞ ᚠ</div>}
    </header>
  );
}
