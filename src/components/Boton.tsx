import Link from "next/link";
import type { ButtonHTMLAttributes, ReactNode } from "react";

export type Variante = "oro" | "piedra" | "magia" | "peligro";

type Props = {
  variante?: Variante;
  /** Si se da, el botón es un enlace a esa ruta. */
  href?: string;
  /** Muestra "Un momento..." y desactiva el botón. */
  cargando?: boolean;
  children: ReactNode;
} & ButtonHTMLAttributes<HTMLButtonElement>;

// Botón tallado en piedra. Variantes: oro (principal), piedra (secundario),
// magia (texto turquesa sin borde) y peligro (acciones que borran).
export default function Boton({ variante = "oro", href, cargando, className = "", children, type = "button", disabled, ...resto }: Props) {
  const clases = `btn btn-${variante} ${className}`.trim();
  if (href) return <Link href={href} className={clases}>{children}</Link>;
  return (
    <button type={type} className={clases} disabled={disabled || cargando} {...resto}>
      {cargando ? "Un momento..." : children}
    </button>
  );
}
