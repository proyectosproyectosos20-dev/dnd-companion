import Link from "next/link";
import type { ReactNode } from "react";

type Props = {
  /** Encabezado pequeño en dorado. */
  titulo?: ReactNode;
  /** Algo a la derecha del encabezado (por ejemplo "● En vivo"). */
  extra?: ReactNode;
  /** Sin relleno interior: para listas con filas que tocan el borde. */
  lista?: boolean;
  /** Hace la tarjeta entera tocable como enlace. */
  href?: string;
  /** Hace la tarjeta entera tocable como botón. */
  onClick?: () => void;
  className?: string;
  children?: ReactNode;
};

// Panel con marco dorado doble. Puede ser un bloque, un enlace o un botón.
export default function Tarjeta({ titulo, extra, lista, href, onClick, className = "", children }: Props) {
  const clases = `tarjeta ${lista ? "tarjeta-lista" : "tarjeta-bloque"} ${href || onClick ? "tocable" : ""} ${className}`.trim();
  const cabeza = (titulo || extra) && (
    <div className="tarjeta-titulo">
      <span>{titulo}</span>
      {extra && <span>{extra}</span>}
    </div>
  );
  if (href) return <Link href={href} className={clases}>{cabeza}{children}</Link>;
  if (onClick) return <button type="button" onClick={onClick} className={clases}>{cabeza}{children}</button>;
  return <div className={clases}>{cabeza}{children}</div>;
}
