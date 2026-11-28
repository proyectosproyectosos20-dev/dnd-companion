import { ATRIBUTOS, HABILIDADES, texto } from "@/lib/reglas";
import { Pulsable } from "@/components/Ayuda";
import { AYUDA, ayudaAtributo, ayudaSalvacion, calculos, type PropsPestana } from "./hoja";

// Posición de las 6 piedras alrededor de la vida (lienzo de 330 × 330).
const POS = [[125, 0], [233, 62], [233, 187], [125, 250], [17, 187], [17, 62]];

function Dato({ etiqueta, valor, ayuda, onTocar }: { etiqueta: string; valor: string | number; ayuda: { titulo: string; texto: string }; onTocar?: () => void }) {
  return (
    <Pulsable ayuda={ayuda} onTocar={onTocar} className="tarjeta tarjeta-bloque items-center gap-0! p-2.5! text-center!">
      <span className="etiqueta">{etiqueta}</span>
      <span className={`numero text-2xl ${onTocar ? "resaltado" : ""}`}>{valor}</span>
    </Pulsable>
  );
}

export default function PestanaPrincipal({ pj, guardar, tirar, irA }: PropsPestana & { irA: (p: string) => void }) {
  const c = calculos(pj);

  function alternar(tipo: "saves" | "skills", clave: string) {
    const actual = pj.proficiencies[tipo];
    const nuevo = actual.includes(clave) ? actual.filter((x) => x !== clave) : [...actual, clave];
    guardar({ proficiencies: { ...pj.proficiencies, [tipo]: nuevo } });
  }

  return (
    <>
      <div className="relative mx-auto h-[330px] w-[330px] flex-none">
        <Pulsable ayuda={AYUDA.vida} onTocar={() => irA("combate")} className="vida" aria-label={`Vida ${pj.hp_current} de ${pj.hp_max}. Toca para ir a Combate`}>
          <span>
            <span className="etiqueta resaltado">Vida</span>
            <b className="numero text-3xl">{pj.hp_current}<small className="apagado text-base"> / {pj.hp_max}</small></b>
          </span>
        </Pulsable>
        {ATRIBUTOS.map((a, i) => (
          <Pulsable key={a.clave} ayuda={ayudaAtributo(a)} onTocar={() => tirar(a.nombre, c.mod(a.clave))}
            className={`piedra ${i % 2 ? "pb" : "pa"}`} style={{ left: POS[i][0], top: POS[i][1] }}
            aria-label={`${a.nombre} ${texto(c.mod(a.clave))}. Toca para tirar`}>
            <span>
              <span className="runa resaltado text-sm leading-none" aria-hidden>{a.runa}</span>
              <b className="mod">{texto(c.mod(a.clave))}</b>
              <small>{a.corto} {pj.abilities[a.clave]}</small>
            </span>
          </Pulsable>
        ))}
      </div>

      <div className="grid grid-cols-3 gap-2">
        <Dato etiqueta="CA" valor={pj.armor_class} ayuda={AYUDA.ca} />
        <Dato etiqueta="Iniciativa" valor={texto(c.mod("dex"))} ayuda={AYUDA.iniciativa} onTocar={() => tirar("Iniciativa", c.mod("dex"))} />
        <Dato etiqueta="Compet." valor={texto(c.prof)} ayuda={AYUDA.competencia} />
      </div>
      <div className="grid grid-cols-2 gap-2">
        <Dato etiqueta="Percepción pasiva" valor={c.percepcionPasiva} ayuda={AYUDA.pasiva} />
        <Dato etiqueta="Velocidad" valor={`${Number(pj.speed_m).toLocaleString("es")} m`} ayuda={AYUDA.velocidad} />
      </div>

      <p className="apagado -mb-2 text-center text-sm">Toca para tirar · mantén pulsado para saber qué es</p>

      <div className="flex flex-col gap-2">
        {ATRIBUTOS.map((a) => {
          const habs = HABILIDADES.filter((h) => h.attr === a.clave);
          const competentes = habs.filter((h) => pj.proficiencies.skills.includes(h.clave));
          const salvaComp = pj.proficiencies.saves.includes(a.clave);
          return (
            <details key={a.clave} className="tarjeta tarjeta-lista grupo-attr">
              <summary>
                <span className="runa resaltado w-5 text-center text-lg" aria-hidden>{a.runa}</span>
                <span className="flex-1">
                  <span className="block text-lg">{a.nombre}</span>
                  <span className="apagado block text-xs">
                    {competentes.length + (salvaComp ? 1 : 0) > 0
                      ? [salvaComp && "Salvación", ...competentes.map((h) => h.nombre)].filter(Boolean).join(" · ")
                      : `${habs.length === 0 ? "Sin habilidades" : habs.length === 1 ? "1 habilidad" : `${habs.length} habilidades`} · salvación`}
                  </span>
                </span>
                <b className="numero resaltado text-xl">{texto(c.mod(a.clave))}</b>
                <span className="flecha" aria-hidden />
              </summary>

              <div className="fila">
                <Pulsable ayuda={AYUDA.rombo} onTocar={() => alternar("saves", a.clave)}
                  className={`rombo ${salvaComp ? "on" : ""}`} aria-label={`Competencia en salvación de ${a.nombre}`} aria-pressed={salvaComp}>
                  <i />
                </Pulsable>
                <Pulsable ayuda={ayudaSalvacion(a.nombre)} onTocar={() => tirar(`Salvación de ${a.nombre}`, c.salvacion(a.clave))} className="dado">
                  <span>Salvación</span><b>{texto(c.salvacion(a.clave))}</b>
                </Pulsable>
              </div>
              {habs.map((h) => {
                const on = pj.proficiencies.skills.includes(h.clave);
                return (
                  <div key={h.clave} className="fila">
                    <Pulsable ayuda={AYUDA.rombo} onTocar={() => alternar("skills", h.clave)}
                      className={`rombo ${on ? "on" : ""}`} aria-label={`Competencia en ${h.nombre}`} aria-pressed={on}>
                      <i />
                    </Pulsable>
                    <Pulsable ayuda={{ titulo: h.nombre, texto: h.descripcion }} onTocar={() => tirar(h.nombre, c.habilidad(h))} className="dado">
                      <span>{h.nombre}</span><b>{texto(c.habilidad(h))}</b>
                    </Pulsable>
                  </div>
                );
              })}
            </details>
          );
        })}
      </div>
    </>
  );
}
