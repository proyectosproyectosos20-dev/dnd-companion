import { ATRIBUTOS, HABILIDADES, type Atributos, type ClaveAtributo, type ClaveHabilidad } from "@/lib/reglas";
import type { Borrador, Calculo } from "./creador";

export type PropsPaso = { b: Borrador; k: Calculo; cambiar: (c: Partial<Borrador>) => void };

export const nombreAtributo = (k: ClaveAtributo) => ATRIBUTOS.find((a) => a.clave === k)!;
export const nombreHabilidad = (k: ClaveHabilidad) => HABILIDADES.find((h) => h.clave === k)!.nombre;

/** "+2 CON · +1 SAB" */
export function textoBonos(bonos: Partial<Atributos>) {
  return Object.entries(bonos).map(([k, v]) => `+${v} ${nombreAtributo(k as ClaveAtributo).corto}`).join(" · ");
}

export function Rasgos({ lista }: { lista: { nombre: string; descripcion: string }[] }) {
  return (
    <span className="mt-1 flex flex-col gap-1.5">
      {lista.map((r) => (
        <span key={r.nombre} className="block text-sm">
          <b className="resaltado">{r.nombre}.</b> <span className="apagado">{r.descripcion}</span>
        </span>
      ))}
    </span>
  );
}
