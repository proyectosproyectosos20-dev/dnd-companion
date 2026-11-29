import Encabezado from "@/components/Encabezado";
import Pantalla from "@/components/Pantalla";
import CreditoSrd from "@/components/tutorial/CreditoSrd";
import MapaSenda from "@/components/tutorial/MapaSenda";

export const metadata = { title: "La Senda del Aventurero · Dicehall" };

// Tutorial para aprender a jugar. Pública: funciona sin cuenta (el progreso queda en el
// dispositivo) y con cuenta (el progreso pasa a otros dispositivos).
export default function Aprender() {
  return (
    <Pantalla>
      <Encabezado volver={{ href: "/", texto: "Inicio" }} titulo="La Senda del Aventurero" centrado />
      <p className="apagado -mt-2 text-center">
        Aprende a jugar paso a paso: cada piedra es una lección corta, con dados de verdad.
      </p>
      <MapaSenda />
      <CreditoSrd />
    </Pantalla>
  );
}
