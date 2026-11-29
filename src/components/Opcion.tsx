import type { ReactNode } from "react";

type Props = {
  elegida: boolean;
  onElegir: () => void;
  titulo: ReactNode;
  /** Algo pequeño a la derecha del título (por ejemplo "Vida alta"). */
  extra?: ReactNode;
  children?: ReactNode;
  /** "radio" para elegir una sola opción; "checkbox" para marcar varias. */
  tipo?: "radio" | "checkbox";
  desactivada?: boolean;
  /** Versión pequeña para listas largas (por ejemplo habilidades). */
  compacta?: boolean;
  /** Imagen a la izquierda del título (por ejemplo el sello de una raza). */
  icono?: ReactNode;
};

// Tarjeta que se toca para elegirla; la elegida brilla en turquesa.
export default function Opcion({ elegida, onElegir, titulo, extra, children, tipo = "radio", desactivada, compacta, icono }: Props) {
  return (
    <button type="button" role={tipo} aria-checked={elegida} disabled={desactivada} onClick={onElegir}
      className={`tarjeta tarjeta-bloque opcion ${compacta ? "compacta" : ""} ${elegida ? "elegida" : ""}`}>
      <span className="flex items-start justify-between gap-3">
        <span className="flex items-center gap-3">
          <span className={`marca ${tipo === "checkbox" ? "cuadrada" : ""}`} aria-hidden />
          {icono}
          <span className={compacta ? "text-lg font-bold" : "titulo text-xl"}>{titulo}</span>
        </span>
        {extra && <span className="etiqueta shrink-0 pt-1">{extra}</span>}
      </span>
      {children && <span className="block">{children}</span>}
    </button>
  );
}
