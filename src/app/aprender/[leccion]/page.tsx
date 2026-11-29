import { Suspense } from "react";
import Cargando from "@/components/Cargando";
import Pantalla from "@/components/Pantalla";
import VisorLeccion from "@/components/tutorial/VisorLeccion";
import { CAPITULOS } from "@/lib/tutorial/contenido";

type Props = { params: Promise<{ leccion: string }> };

// Todas las lecciones se generan de antemano (también sirven sin conexión).
export function generateStaticParams() {
  return CAPITULOS.flatMap((c) => c.lecciones.map((l) => ({ leccion: l.id })));
}

export async function generateMetadata({ params }: Props) {
  const { leccion } = await params;
  const l = CAPITULOS.flatMap((c) => c.lecciones).find((x) => x.id === leccion);
  return { title: `${l ? l.titulo : "Lección"} · La Senda · Dicehall` };
}

async function Leccion({ params }: Props) {
  const { leccion } = await params;
  // La lección se busca en el navegador: sus bloques interactivos llevan funciones.
  return <VisorLeccion id={leccion} />;
}

export default function PaginaLeccion({ params }: Props) {
  return (
    <Pantalla>
      <Suspense fallback={<Cargando />}>
        <Leccion params={params} />
      </Suspense>
    </Pantalla>
  );
}
