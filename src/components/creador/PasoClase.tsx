import { CLASES } from "@/lib/reglas";
import Opcion from "@/components/Opcion";
import { asignacionRecomendada } from "./creador";
import { nombreAtributo, type PropsPaso } from "./comun";

const VIDA: Record<number, string> = { 6: "Vida baja", 8: "Vida media", 10: "Vida alta", 12: "Vida muy alta" };

export default function PasoClase({ b, cambiar }: PropsPaso) {
  return (
    <>
      <div>
        <h2 className="etiqueta">Clase</h2>
        <p className="apagado text-sm">Tu profesión de aventurero: define cómo luchas, qué sabes hacer y si usas magia.</p>
      </div>
      <div role="radiogroup" aria-label="Clase" className="flex flex-col gap-3">
        {CLASES.map((c) => {
          const elegida = b.clase === c.clave;
          return (
            <Opcion key={c.clave} elegida={elegida} titulo={c.nombre} extra={VIDA[c.dadoGolpe]}
              onElegir={() => !elegida && cambiar({
                clase: c.clave,
                habilidadesClase: [],
                // Si cambia la clase, reparte otra vez los números pensando en ella.
                asignacion: asignacionRecomendada(b.reserva, c),
              })}>
              <span className="apagado block">{c.resumen}</span>
              <span className="mt-1 block">
                <span className="chip">Importante: {c.principales.map((p) => nombreAtributo(p).nombre).join(" y ")}</span>
                <span className={`chip ${c.conjuros ? "magia" : ""}`}>
                  {c.conjuros
                    ? `Magia con ${nombreAtributo(c.conjuros.atributo).nombre}${c.conjuros.desdeNivel > 1 ? ` desde nivel ${c.conjuros.desdeNivel}` : ""}`
                    : "Sin magia"}
                </span>
              </span>
              {elegida && (
                <span className="mt-1 flex flex-col gap-1 text-sm">
                  <span><b className="resaltado">Dado de golpe:</b> <span className="apagado">d{c.dadoGolpe} (empiezas con {c.dadoGolpe} + tu Constitución)</span></span>
                  <span><b className="resaltado">Salvaciones:</b> <span className="apagado">{c.salvaciones.map((s) => nombreAtributo(s).nombre).join(" y ")}</span></span>
                  <span><b className="resaltado">Armaduras:</b> <span className="apagado">{c.armaduras}</span></span>
                  <span><b className="resaltado">Armas:</b> <span className="apagado">{c.armas}</span></span>
                  <span><b className="resaltado">Habilidades:</b> <span className="apagado">eliges {c.habilidades.cantidad}</span></span>
                </span>
              )}
            </Opcion>
          );
        })}
      </div>
    </>
  );
}
