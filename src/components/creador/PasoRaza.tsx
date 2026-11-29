import { ATRIBUTOS, RAZAS } from "@/lib/reglas";
import { Campo } from "@/components/Campo";
import Opcion from "@/components/Opcion";
import SelloRaza from "@/components/SelloRaza";
import { selloDeRaza } from "@/lib/razas/sellos";
import { Rasgos, textoBonos, type PropsPaso } from "./comun";

export default function PasoRaza({ b, k, cambiar }: PropsPaso) {
  const r = k.raza;
  const elegibles = r?.bonosElegibles;

  function alternarBono(clave: (typeof ATRIBUTOS)[number]["clave"]) {
    const ya = b.elegidosRaza.includes(clave);
    if (ya) cambiar({ elegidosRaza: b.elegidosRaza.filter((x) => x !== clave) });
    else if (b.elegidosRaza.length < (elegibles?.cantidad ?? 0)) cambiar({ elegidosRaza: [...b.elegidosRaza, clave] });
  }

  return (
    <>
      <Campo etiqueta="Nombre" required maxLength={60} value={b.nombre} autoFocus
        onChange={(e) => cambiar({ nombre: e.target.value })} placeholder="Ej. Kaelen Brightforge"
        ayuda="Cómo se llama tu héroe. Puedes cambiarlo después." />

      <div>
        <h2 className="etiqueta">Raza</h2>
        <p className="apagado text-sm">Tu pueblo de origen. Te da bonos a algunos atributos y habilidades especiales.</p>
      </div>

      <div role="radiogroup" aria-label="Raza" className="flex flex-col gap-3">
        {RAZAS.map((x) => {
          const sub = x.subrazas[0];
          const elegida = b.raza === x.clave;
          return (
            <Opcion key={x.clave} elegida={elegida} extra={`${x.velocidadM.toLocaleString("es")} m`}
              icono={<SelloRaza raza={x.clave} tam={64} decorativo />}
              titulo={<>{x.nombre}{selloDeRaza(x.clave) && <span className="runa resaltado ml-2 text-base" aria-hidden>{selloDeRaza(x.clave)!.runa}</span>}</>}
              onElegir={() => !elegida && cambiar({ raza: x.clave, elegidosRaza: [], habilidadesRaza: [] })}>
              <span className="apagado block">{x.resumen}</span>
              <span className="mt-1 block">
                <span className="chip">{textoBonos(x.bonos)}</span>
                {sub && <span className="chip">{textoBonos(sub.bonos)} ({sub.nombre})</span>}
                {x.bonosElegibles && <span className="chip magia">+1 a 2 atributos que elijas</span>}
                {x.tamano === "Pequeño" && <span className="chip">Pequeño</span>}
              </span>
              {elegida && (
                <>
                  <Rasgos lista={[...x.rasgos, ...(sub?.rasgos ?? [])]} />
                  <span className="apagado mt-1 block text-sm">Idiomas: {x.idiomas}.</span>
                </>
              )}
            </Opcion>
          );
        })}
      </div>

      {r && elegibles && (
        <div className="tarjeta tarjeta-bloque">
          <div className="tarjeta-titulo">Elige {elegibles.cantidad} atributos para tus +1</div>
          <div className="grid grid-cols-3 gap-2">
            {ATRIBUTOS.filter((a) => !elegibles.excepto.includes(a.clave)).map((a) => {
              const on = b.elegidosRaza.includes(a.clave);
              return (
                <button key={a.clave} type="button" role="checkbox" aria-checked={on} onClick={() => alternarBono(a.clave)}
                  className={`mini numero w-full! text-sm! ${on ? "brillo-on" : ""}`}>
                  {on ? "+1 " : ""}{a.corto}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </>
  );
}
