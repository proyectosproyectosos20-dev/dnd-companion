import { Suspense } from "react";
import BarraNavegacion from "@/components/BarraNavegacion";
import Cargando from "@/components/Cargando";
import { Guardian } from "@/components/Sesion";
import SincronizarTutorial from "@/components/tutorial/SincronizarTutorial";

// Todas las páginas dentro de (privado) necesitan sesión y muestran la barra inferior.
export default function LayoutPrivado({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<Cargando />}>
      <Guardian>
        <div className="con-nav">{children}</div>
        <BarraNavegacion />
        <SincronizarTutorial />
      </Guardian>
    </Suspense>
  );
}
