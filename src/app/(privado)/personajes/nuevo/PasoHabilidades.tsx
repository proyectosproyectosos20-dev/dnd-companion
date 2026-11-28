import { HABILIDADES, TRASFONDOS, type ClaveHabilidad } from "@/lib/reglas";
import { Campo } from "@/components/Campo";
import Opcion from "@/components/Opcion";
import { nombreAtributo, nombreHabilidad, Rasgos, type PropsPaso } from "./comun";

export default function PasoHabilidades({ b, k, cambiar }: PropsPaso) {
  const c = k.clase!;
  const nClase = c.habilidades.cantidad;
  const nRaza = k.raza?.habilidadesElegibles ?? 0;
  const acolito = TRASFONDOS[0];

  function elegirTrasfondo(clave: string) {
    // Si el trasfondo ya da una habilidad, se quita de las elegidas para no repetirla.
    const fijas = new Set([...(k.raza?.habilidades ?? []), ...(clave === acolito.clave ? acolito.habilidades : [])]);
    cambiar({
      trasfondo: clave,
      habilidadesClase: b.habilidadesClase.filter((h) => !fijas.has(h)),
      habilidadesRaza: b.habilidadesRaza.filter((h) => !fijas.has(h)),
    });
  }

  function alternar(lista: "habilidadesClase" | "habilidadesRaza", h: ClaveHabilidad, maximo: number) {
    const actual = b[lista];
    if (actual.includes(h)) cambiar({ [lista]: actual.filter((x) => x !== h) });
    else if (actual.length < maximo) cambiar({ [lista]: [...actual, h] });
  }

  function lista(opciones: ClaveHabilidad[], lista: "habilidadesClase" | "habilidadesRaza", maximo: number) {
    const otra = lista === "habilidadesClase" ? b.habilidadesRaza : b.habilidadesClase;
    return (
      <div className="flex flex-col gap-2">
        {/* Las que ya da la raza o el trasfondo no se repiten: se ven arriba. */}
        {HABILIDADES.filter((h) => opciones.includes(h.clave) && !k.habilidadesFijas.includes(h.clave)).map((h) => {
          const fija = otra.includes(h.clave);
          const on = b[lista].includes(h.clave);
          const lleno = b[lista].length >= maximo;
          return (
            <Opcion key={h.clave} tipo="checkbox" compacta elegida={on || fija} desactivada={fija || (lleno && !on)}
              titulo={h.nombre} extra={fija ? "Elegida en la otra lista" : nombreAtributo(h.attr).corto}
              onElegir={() => alternar(lista, h.clave, maximo)}>
              <span className="apagado block text-xs">{h.descripcion}</span>
            </Opcion>
          );
        })}
      </div>
    );
  }

  return (
    <>
      <div>
        <h2 className="etiqueta">Trasfondo</h2>
        <p className="apagado text-sm">Qué hacía tu personaje antes de ser aventurero.</p>
      </div>
      <div role="radiogroup" aria-label="Trasfondo" className="flex flex-col gap-3">
        <Opcion elegida={b.trasfondo === acolito.clave} titulo={acolito.nombre} onElegir={() => elegirTrasfondo(acolito.clave)}>
          <span className="apagado block text-sm">{acolito.resumen}</span>
          <span className="mt-1 block">{acolito.habilidades.map((h) => <span key={h} className="chip magia">{nombreHabilidad(h)}</span>)}</span>
          {b.trasfondo === acolito.clave && (
            <>
              <Rasgos lista={[acolito.rasgo]} />
              <span className="apagado mt-1 block text-sm">Idiomas: {acolito.idiomas}. Equipo: {acolito.equipo}.</span>
            </>
          )}
        </Opcion>
        <Opcion elegida={b.trasfondo === "otro"} titulo="Otro" onElegir={() => elegirTrasfondo("otro")}>
          <span className="apagado block text-sm">Escribe uno con tu DM (por ejemplo Soldado o Criminal). No da habilidades automáticas.</span>
        </Opcion>
        {b.trasfondo === "otro" && (
          <Campo aria-label="Nombre del trasfondo" maxLength={40} placeholder="Ej. Soldado" value={b.trasfondoTexto}
            onChange={(e) => cambiar({ trasfondoTexto: e.target.value })} />
        )}
        <Opcion elegida={b.trasfondo === ""} titulo="Por ahora ninguno" onElegir={() => elegirTrasfondo("")}>
          <span className="apagado block text-sm">Puedes decidirlo después.</span>
        </Opcion>
      </div>

      {k.habilidadesFijas.length > 0 && (
        <p className="text-sm">
          <span className="apagado">Ya tienes por tu raza o trasfondo: </span>
          {k.habilidadesFijas.map((h) => <span key={h} className="chip magia">{nombreHabilidad(h)}</span>)}
        </p>
      )}

      <div>
        <h2 className="etiqueta">Habilidades de {c.nombre} · {b.habilidadesClase.length} de {nClase}</h2>
        <p className="apagado text-sm">Las habilidades en las que eres competente suman tu bono de competencia (+2) a la tirada.</p>
      </div>
      {lista(c.habilidades.opciones, "habilidadesClase", nClase)}

      {nRaza > 0 && (
        <>
          <div>
            <h2 className="etiqueta">Habilidades de {k.raza?.nombre} · {b.habilidadesRaza.length} de {nRaza}</h2>
            <p className="apagado text-sm">Tu raza te deja elegir {nRaza} habilidades cualesquiera.</p>
          </div>
          {lista(HABILIDADES.map((h) => h.clave), "habilidadesRaza", nRaza)}
        </>
      )}
    </>
  );
}
