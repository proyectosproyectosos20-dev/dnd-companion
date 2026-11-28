import { texto } from "@/lib/reglas";
import { Pulsable } from "@/components/Ayuda";
import Tarjeta from "@/components/Tarjeta";
import { AYUDA, calculos, type PropsPestana } from "./hoja";

function Contador({ etiqueta, valor, onCambio }: { etiqueta: string; valor: number; onCambio: (d: number) => void }) {
  return (
    <div className="flex items-center justify-between">
      <span className="etiqueta">{etiqueta}</span>
      <div className="flex items-center gap-3">
        <button type="button" className="mini" aria-label={`Bajar ${etiqueta}`} onClick={() => onCambio(-1)}>−</button>
        <span className="numero w-10 text-center text-xl">{valor}</span>
        <button type="button" className="mini" aria-label={`Subir ${etiqueta}`} onClick={() => onCambio(1)}>+</button>
      </div>
    </div>
  );
}

export default function PestanaCombate({ pj, guardar, tirar }: PropsPestana) {
  const c = calculos(pj);

  function cambiarMax(d: number) {
    const max = Math.max(0, pj.hp_max + d);
    const actual = pj.hp_current === pj.hp_max ? max : Math.min(pj.hp_current, max);
    guardar({ hp_max: max, hp_current: actual });
  }

  return (
    <>
      <div className="grid grid-cols-2 gap-2">
        <Pulsable ayuda={AYUDA.iniciativa} onTocar={() => tirar("Iniciativa", c.mod("dex"))}
          className="tarjeta tarjeta-bloque items-center gap-0! text-center!">
          <span className="etiqueta">Iniciativa</span>
          <span className="numero resaltado text-3xl">{texto(c.mod("dex"))}</span>
          <span className="apagado text-xs">Toca para tirar</span>
        </Pulsable>
        <Pulsable ayuda={AYUDA.ca} className="tarjeta tarjeta-bloque items-center gap-0! text-center!">
          <span className="etiqueta">Clase de armadura</span>
          <span className="numero text-3xl">{pj.armor_class}</span>
          <span className="apagado text-xs">{Number(pj.speed_m).toLocaleString("es")} m de velocidad</span>
        </Pulsable>
      </div>

      <Tarjeta titulo="Puntos de golpe">
        <Contador etiqueta="Vida actual" valor={pj.hp_current}
          onCambio={(d) => guardar({ hp_current: Math.min(pj.hp_max, Math.max(0, pj.hp_current + d)) })} />
        <Contador etiqueta="Vida máxima" valor={pj.hp_max} onCambio={cambiarMax} />
        <Contador etiqueta="Clase de armadura" valor={pj.armor_class}
          onCambio={(d) => guardar({ armor_class: Math.max(0, pj.armor_class + d) })} />
      </Tarjeta>

      <p className="apagado text-center text-sm">
        Muy pronto aquí: daño y curación rápidos, ataques con sus dados, salvaciones contra muerte y condiciones.
      </p>
    </>
  );
}
