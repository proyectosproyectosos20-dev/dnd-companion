import { useId, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes } from "react";

type ConEtiqueta = { etiqueta?: ReactNode; ayuda?: ReactNode };

function Envoltura({ id, etiqueta, ayuda, children }: ConEtiqueta & { id: string; children: ReactNode }) {
  if (!etiqueta && !ayuda) return <>{children}</>;
  return (
    <div className="flex flex-col gap-1.5">
      {etiqueta && <label htmlFor={id} className="etiqueta">{etiqueta}</label>}
      {children}
      {ayuda && <p className="apagado text-sm">{ayuda}</p>}
    </div>
  );
}

// Caja de texto con etiqueta opcional arriba y ayuda opcional abajo.
export function Campo({ etiqueta, ayuda, className = "", id, ...resto }: ConEtiqueta & InputHTMLAttributes<HTMLInputElement>) {
  const auto = useId();
  const clave = id ?? auto;
  return (
    <Envoltura id={clave} etiqueta={etiqueta} ayuda={ayuda}>
      <input id={clave} className={`campo ${className}`.trim()} {...resto} />
    </Envoltura>
  );
}

// Lista desplegable con el mismo estilo que Campo.
export function Selector({ etiqueta, ayuda, className = "", id, children, ...resto }: ConEtiqueta & SelectHTMLAttributes<HTMLSelectElement>) {
  const auto = useId();
  const clave = id ?? auto;
  return (
    <Envoltura id={clave} etiqueta={etiqueta} ayuda={ayuda}>
      <select id={clave} className={`campo ${className}`.trim()} {...resto}>{children}</select>
    </Envoltura>
  );
}
