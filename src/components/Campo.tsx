"use client";

import { useId, useState, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from "react";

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

// Campo de contraseña con un botón para mostrar u ocultar lo escrito.
export function CampoContrasena({ etiqueta, ayuda, className = "", id, ...resto }: ConEtiqueta & Omit<InputHTMLAttributes<HTMLInputElement>, "type">) {
  const auto = useId();
  const clave = id ?? auto;
  const [visible, setVisible] = useState(false);
  return (
    <Envoltura id={clave} etiqueta={etiqueta} ayuda={ayuda}>
      <div className="relative">
        <input id={clave} type={visible ? "text" : "password"} className={`campo pr-24 ${className}`.trim()} {...resto} />
        <button type="button" className="ojo" onClick={() => setVisible(!visible)}
          aria-label={visible ? "Ocultar contraseña" : "Mostrar contraseña"} aria-pressed={visible}>
          {visible ? "Ocultar" : "Ver"}
        </button>
      </div>
    </Envoltura>
  );
}

// Texto de varias líneas que crece con lo escrito.
export function AreaTexto({ etiqueta, ayuda, className = "", id, ...resto }: ConEtiqueta & TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const auto = useId();
  const clave = id ?? auto;
  return (
    <Envoltura id={clave} etiqueta={etiqueta} ayuda={ayuda}>
      <textarea id={clave} rows={3} className={`campo area ${className}`.trim()} {...resto} />
    </Envoltura>
  );
}
