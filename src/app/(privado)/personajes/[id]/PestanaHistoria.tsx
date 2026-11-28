import Boton from "@/components/Boton";
import Tarjeta from "@/components/Tarjeta";
import type { PropsPestana } from "./hoja";

function Linea({ etiqueta, valor }: { etiqueta: string; valor: string }) {
  return (
    <div className="flex justify-between gap-3">
      <span className="apagado">{etiqueta}</span>
      <span className="text-right">{valor || <i className="apagado">Sin decidir</i>}</span>
    </div>
  );
}

export default function PestanaHistoria({ pj }: PropsPestana) {
  return (
    <>
      <Tarjeta titulo="Quién es">
        <Linea etiqueta="Raza" valor={pj.race} />
        <Linea etiqueta="Clase" valor={pj.class} />
        <Linea etiqueta="Trasfondo" valor={pj.background} />
        <Linea etiqueta="Alineamiento" valor={pj.alignment} />
      </Tarjeta>
      <Boton variante="piedra" href={`/personajes/${pj.id}/editar`}>Editar estos datos</Boton>
      <p className="apagado text-center text-sm">
        Muy pronto aquí: rasgos de personalidad, ideales, vínculos, defectos, equipo y monedas.
      </p>
    </>
  );
}
