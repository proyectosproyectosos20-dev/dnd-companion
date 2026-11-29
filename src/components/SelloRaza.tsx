import Image from "next/image";
import { raza as buscarRaza } from "@/lib/reglas";
import { selloDeRaza } from "@/lib/razas/sellos";
import Emblema from "./Emblema";

type Props = {
  /** Nombre o clave de la raza ("Enano", "Draconato"…). */
  raza: string | null | undefined;
  /** Tamaño en píxeles (ancho = alto). */
  tam?: number;
  /** Si la raza no tiene sello, se muestra el Emblema del personaje con estos datos. */
  respaldo?: { nombre: string; colorClave?: string; emblema?: string };
  className?: string;
  /** Decorativo: sin texto alternativo (cuando el nombre de la raza ya está escrito al lado). */
  decorativo?: boolean;
};

// Sello dorado de la raza. Las imágenes son pequeñas (300 px) y ya están optimizadas,
// así que no pasan por el optimizador de Vercel (unoptimized): también funcionan sin conexión.
export default function SelloRaza({ raza, tam = 56, respaldo, className = "", decorativo }: Props) {
  const sello = selloDeRaza(raza);
  if (!sello) {
    // Sin sello: el emblema de siempre (nunca "raza", para no volver aquí).
    const emblema = respaldo?.emblema === "raza" ? "inicial" : respaldo?.emblema;
    return <Emblema nombre={respaldo?.nombre ?? raza ?? "?"} colorClave={respaldo?.colorClave} emblema={emblema} tam={tam} />;
  }
  const nombre = buscarRaza(raza ?? "")?.nombre ?? raza;
  return (
    <Image src={sello.archivo} alt={decorativo ? "" : `Sello de ${nombre}`} width={tam} height={tam} unoptimized
      className={`sello-raza ${className}`.trim()} draggable={false} />
  );
}
