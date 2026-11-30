import { ATRIBUTOS, HABILIDADES, texto } from "@/lib/reglas";
import { Pulsable, useAyuda, type TextoAyuda } from "@/components/Ayuda";
import Tarjeta from "@/components/Tarjeta";
import { selloDeRaza } from "@/lib/razas/sellos";
import SeparadorRuna from "./SeparadorRuna";
import { aprende } from "@/lib/tutorial/enlaces";
import { AYUDA, ajuste, ayudaAtributo, ayudaSalvacion, calculos, type PropsPestana } from "./hoja";

// Posición de las 6 piedras alrededor de la vida (lienzo de 330 × 330).
const POS = [[125, 0], [233, 62], [233, 187], [125, 250], [17, 187], [17, 62]];

function Dato({ etiqueta, valor, ayuda, onTocar, manual }: { etiqueta: string; valor: string | number; ayuda: TextoAyuda; onTocar?: () => void; manual?: boolean }) {
  return (
    <Pulsable ayuda={ayuda} onTocar={onTocar} className="tarjeta tarjeta-bloque items-center gap-0! p-2.5! text-center!">
      <span className="etiqueta">{etiqueta}</span>
      <span className={`numero text-2xl ${onTocar ? "resaltado" : ""} ${manual ? "manual" : ""}`}>{valor}</span>
    </Pulsable>
  );
}

export default function PestanaPrincipal({ pj, guardar, tirar, irA }: PropsPestana & { irA: (p: string) => void }) {
  const c = calculos(pj);
  // Los datos que no se tiran explican qué son con un toque (no hace falta mantener pulsado).
  const explicar = useAyuda();
  const ayudaComp: TextoAyuda = { ...AYUDA.competencia, ajuste: ajuste(pj, guardar, "competencia", c.profAuto) };
  const ayudaPasiva: TextoAyuda = { ...AYUDA.pasiva, ajuste: ajuste(pj, guardar, "pasiva", c.pasivaAuto, false) };

  // Salvaciones y habilidades con competencia, de mayor a menor bono: lo que más se pide en la mesa.
  const fuertes = [
    ...ATRIBUTOS.filter((a) => pj.proficiencies.saves.includes(a.clave)).map((a) => ({
      clave: `salv:${a.clave}`, runa: a.runa, nombre: `Salvación de ${a.nombre}`, bono: c.salvacion(a.clave), ayuda: ayudaSalvacion(a.nombre),
    })),
    ...HABILIDADES.filter((h) => pj.proficiencies.skills.includes(h.clave)).map((h) => ({
      clave: `hab:${h.clave}`, runa: ATRIBUTOS.find((a) => a.clave === h.attr)?.runa ?? "", nombre: h.nombre, bono: c.habilidad(h),
      ayuda: { titulo: h.nombre, texto: h.descripcion, aprende: aprende("habilidades") } as TextoAyuda,
    })),
  ].sort((x, y) => y.bono - x.bono);

  function alternar(tipo: "saves" | "skills", clave: string) {
    const actual = pj.proficiencies[tipo];
    const nuevo = actual.includes(clave) ? actual.filter((x) => x !== clave) : [...actual, clave];
    guardar({ proficiencies: { ...pj.proficiencies, [tipo]: nuevo } });
  }

  return (
    <>
      <div className="relative mx-auto h-[330px] w-[330px] flex-none" data-recorrido="piedras">
        {selloDeRaza(pj.race) && <span className="anillo-runa runa" aria-hidden>{selloDeRaza(pj.race)!.runa}</span>}
        <Pulsable ayuda={AYUDA.vida} onTocar={() => irA("combate")} className="vida" data-recorrido="vida" aria-label={`Vida ${pj.hp_current} de ${pj.hp_max}. Toca para ir a Combate`}>
          <span>
            <span className="etiqueta resaltado">Vida</span>
            <b className="numero text-3xl">{pj.hp_current}<small className="apagado text-base"> / {pj.hp_max}</small></b>
          </span>
        </Pulsable>
        {ATRIBUTOS.map((a, i) => (
          <Pulsable key={a.clave} onTocar={() => tirar(a.nombre, c.mod(a.clave))}
            ayuda={{
              ...ayudaAtributo(a),
              // La puntuación se cambia directamente (por ejemplo al subir de nivel o con un objeto mágico).
              ajuste: {
                calculado: pj.abilities[a.clave] ?? 10, conSigno: false,
                guardar: (v) => (v === null ? undefined : guardar({ abilities: { ...pj.abilities, [a.clave]: Math.max(1, Math.min(30, v)) } })),
              },
            }}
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

      <SeparadorRuna raza={pj.race} />

      {/* Solo los 3 datos que más se usan en la mesa; el resto, plegado en "Más datos". */}
      <div className="grid grid-cols-3 gap-2">
        <Dato etiqueta="Defensa" valor={pj.armor_class} ayuda={AYUDA.ca} onTocar={() => explicar(AYUDA.ca)} />
        <Dato etiqueta="Iniciativa" valor={texto(c.iniciativa)} manual={c.manual("iniciativa")} onTocar={() => tirar("Iniciativa", c.iniciativa)}
          ayuda={{ ...AYUDA.iniciativa, ajuste: ajuste(pj, guardar, "iniciativa", c.iniciativaAuto) }} />
        <Dato etiqueta="Velocidad" valor={`${Number(pj.speed_m).toLocaleString("es")} m`} ayuda={AYUDA.velocidad} onTocar={() => explicar(AYUDA.velocidad)} />
      </div>
      <details className="tarjeta tarjeta-lista grupo-attr">
        <summary>
          <span className="flex-1">
            <span className="block">Más datos</span>
            <span className="apagado block text-xs">Bono de competencia y percepción pasiva</span>
          </span>
          <span className="flecha" aria-hidden />
        </summary>
        <div className="fila pl-[18px]">
          <Pulsable className="dado" ayuda={ayudaComp} onTocar={() => explicar(ayudaComp)}>
            <span>Bono de competencia</span><b className={c.manual("competencia") ? "manual" : ""}>{texto(c.prof)}</b>
          </Pulsable>
        </div>
        <div className="fila pl-[18px]">
          <Pulsable className="dado" ayuda={ayudaPasiva} onTocar={() => explicar(ayudaPasiva)}>
            <span>Percepción pasiva</span><b className={c.manual("pasiva") ? "manual" : ""}>{c.percepcionPasiva}</b>
          </Pulsable>
        </div>
      </details>

      <SeparadorRuna raza={pj.race} />

      <p className="apagado -mb-2 text-center text-sm">Toca para tirar · mantén pulsado para saber qué es</p>

      <Tarjeta lista titulo="Lo que se te da bien">
        {fuertes.length === 0 ? (
          <p className="fila fila-texto apagado text-sm">Marca el rombo ◆ de una salvación o habilidad (abajo) y aparecerá aquí.</p>
        ) : fuertes.map((f) => (
          <div key={f.clave} className="fila">
            <span className="runa resaltado w-5 text-center" aria-hidden>{f.runa}</span>
            <Pulsable onTocar={() => tirar(f.nombre, f.bono)} className="dado" ayuda={f.ayuda}>
              <span>{f.nombre}</span><b>{texto(f.bono)}</b>
            </Pulsable>
          </div>
        ))}
      </Tarjeta>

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
                      ? `Bueno en: ${[salvaComp && "Salvación", ...competentes.map((h) => h.nombre)].filter(Boolean).join(", ")}`
                      : `${habs.length === 0 ? "Solo salvación" : `Salvación y ${habs.length === 1 ? "1 habilidad" : `${habs.length} habilidades`}`}, sin competencia`}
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
                <Pulsable onTocar={() => tirar(`Salvación de ${a.nombre}`, c.salvacion(a.clave))} className="dado"
                  ayuda={{ ...ayudaSalvacion(a.nombre), ajuste: ajuste(pj, guardar, `salv:${a.clave}`, c.salvacionAuto(a.clave)) }}>
                  <span>Salvación</span><b className={c.manual(`salv:${a.clave}`) ? "manual" : ""}>{texto(c.salvacion(a.clave))}</b>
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
                    <Pulsable onTocar={() => tirar(h.nombre, c.habilidad(h))} className="dado"
                      ayuda={{ titulo: h.nombre, texto: h.descripcion, aprende: aprende("habilidades"), ajuste: ajuste(pj, guardar, `hab:${h.clave}`, c.habilidadAuto(h)) }}>
                      <span>{h.nombre}</span><b className={c.manual(`hab:${h.clave}`) ? "manual" : ""}>{texto(c.habilidad(h))}</b>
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
