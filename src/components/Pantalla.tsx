import type { ReactNode } from "react";

type Props = {
  children: ReactNode;
  /** Centra el contenido a lo alto de la pantalla (inicio, login, errores). */
  centrada?: boolean;
  /** Deja espacio abajo para una barra fija (por ejemplo la de dados). */
  espacioAbajo?: boolean;
  className?: string;
};

// Columna principal de cada página, pensada para celular.
export default function Pantalla({ children, centrada, espacioAbajo, className = "" }: Props) {
  return (
    <main className={`pantalla ${centrada ? "pantalla-centrada" : ""} ${espacioAbajo ? "pantalla-con-barra" : ""} ${className}`.trim()}>
      {children}
    </main>
  );
}
