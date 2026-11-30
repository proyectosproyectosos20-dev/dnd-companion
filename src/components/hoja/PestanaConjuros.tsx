import { useState } from "react";
import AprendeMas from "@/components/tutorial/AprendeMas";
import { aprende } from "@/lib/tutorial/enlaces";
import { cuantosConjuros, espacios, formulaConNivel, type Conjuro, type DatosConjuros } from "@/lib/conjuros";
import { ATRIBUTOS, clase, conjuros, modificador, texto, type Atributos } from "@/lib/reglas";
import { useAviso } from "@/components/Avisos";
import { Pulsable } from "@/components/Ayuda";
import Boton from "@/components/Boton";
import Tarjeta from "@/components/Tarjeta";
import EditorConjuro from "./EditorConjuro";
import { ajuste, calculos, type PropsPestana } from "./hoja";

const nombreAttr = (k: string) => ATRIBUTOS.find((a) => a.clave === k)!.nombre;

function SinMagia({ titulo, texto: t }: { titulo: string; texto: string }) {
  return (
    <div className="flex flex-col items-center gap-3 py-8 text-center">
      <span className="runa resaltado text-5xl" aria-hidden>ᛉ</span>
      <p className="text-lg">{titulo}</p>
      <p className="apagado">{t}</p>
    </div>
  );
}

export default function PestanaConjuros({ pj, guardar, tirar, tirarDados }: PropsPestana) {
  const avisar = useAviso();
  const [editando, setEditando] = useState<string | null>(null);
  const c = clase(pj.class);
  const datos = c ? conjuros(c, pj.abilities as Atributos, pj.level) : null;

  if (!c?.conjuros) return (
    <SinMagia titulo={c ? `Los ${c.nombre.toLowerCase()}s no lanzan conjuros.` : "Tu clase no lanza conjuros."}
      texto="Tu fuerza está en otras cosas: revisa la pestaña Combate. Si algún objeto o rasgo te da magia, tu DM te dirá cómo usarla." />
  );
  if (!datos) return (
    <SinMagia titulo={`Tu magia despierta en el nivel ${c.conjuros.desdeNivel}.`}
      texto="Cuando subas de nivel aparecerán aquí tu CD, tu ataque, tus espacios y tus conjuros." />
  );

  const mod = modificador(pj.abilities[datos.atributo] ?? 10);
  const calc = calculos(pj);
  const cd = calc.valor("cd_conjuros", datos.cd);
  const atq = calc.valor("ataque_conjuros", datos.ataque);
  const attr = nombreAttr(datos.atributo);
  const pacto = c.conjuros.tipo === "pacto";
  const tabla = espacios(c, pj.level);
  const s: DatosConjuros = pj.spells ?? {};
  const lista = [...(s.lista ?? [])].sort((a, b) => a.nivel - b.nivel || a.nombre.localeCompare(b.nombre));
  const usados = s.usados ?? {};
  const limite = cuantosConjuros(c, pj.level, mod);
  const trucos = lista.filter((x) => x.nivel === 0).length;
  const deNivel = lista.filter((x) => x.nivel > 0);
  const cuenta = limite.prepara ? deNivel.filter((x) => x.preparado).length : deNivel.length;
  const niveles = [...new Set(lista.map((x) => x.nivel))];

  const guardarDatos = (cambios: Partial<DatosConjuros>) => guardar({ spells: { ...s, ...cambios } });
  const libres = (n: number) => (tabla[n] ?? 0) - (usados[n] ?? 0);

  function marcar(nivel: number, cantidadUsada: number) {
    guardarDatos({ usados: { ...usados, [nivel]: Math.max(0, Math.min(tabla[nivel] ?? 0, cantidadUsada)) } });
  }

  /** Gasta un espacio del nivel del conjuro (o el más bajo disponible por encima). */
  function lanzar(x: Conjuro) {
    const candidatos = Object.keys(tabla).map(Number).filter((n) => n >= x.nivel && libres(n) > 0).sort((a, b) => a - b);
    if (candidatos.length === 0) { avisar(`No te quedan espacios para un conjuro de nivel ${x.nivel}. Descansa para recuperarlos.`, "error"); return; }
    const n = candidatos[0];
    marcar(n, (usados[n] ?? 0) + 1);
    avisar(n === x.nivel ? `Lanzas ${x.nombre}: gastas un espacio de nivel ${n}.` : `Lanzas ${x.nombre} con un espacio de nivel ${n}.`, "info");
    if (x.tipo === "salvacion" && x.salvacion) avisar(`Los objetivos tiran salvación de ${nombreAttr(x.salvacion)} contra CD ${cd}.`, "info");
  }

  function guardarConjuro(x: Conjuro) {
    const existe = (s.lista ?? []).some((y) => y.id === x.id);
    guardarDatos({ lista: existe ? (s.lista ?? []).map((y) => (y.id === x.id ? x : y)) : [...(s.lista ?? []), x] });
    setEditando(null);
  }

  return (
    <>
      <div className="grid grid-cols-2 gap-2">
        <Pulsable className="tarjeta tarjeta-bloque items-center gap-0! text-center!"
          ayuda={{
            titulo: "CD de salvación de conjuros", texto: `Lo que tus enemigos deben igualar o superar para resistir tus conjuros. Es 8 + competencia + modificador de ${attr}.`,
            aprende: aprende("cdConjuros"),
            ajuste: ajuste(pj, guardar, "cd_conjuros", datos.cd, false),
          }}>
          <span className="etiqueta">CD de conjuros</span>
          <span className={`numero text-3xl ${calc.manual("cd_conjuros") ? "manual" : ""}`}>{cd}</span>
        </Pulsable>
        <Pulsable className="tarjeta tarjeta-bloque items-center gap-0! text-center!"
          onTocar={() => tirar("Ataque de conjuro", atq)}
          ayuda={{
            titulo: "Ataque de conjuro", texto: "Lo que sumas al d20 cuando un conjuro pide tirada de ataque. Toca para tirarlo.",
            aprende: aprende("cdConjuros"),
            ajuste: ajuste(pj, guardar, "ataque_conjuros", datos.ataque),
          }}>
          <span className="etiqueta">Ataque</span>
          <span className={`numero resaltado text-3xl ${calc.manual("ataque_conjuros") ? "manual" : ""}`}>{texto(atq)}</span>
        </Pulsable>
      </div>

      <p className="apagado text-center text-sm">
        Lanzas con <b className="resaltado">{attr}</b> ·{" "}
        {limite.prepara ? `preparas ${limite.cantidad} conjuros cada día` : `conoces ${limite.cantidad} conjuros`}
        {limite.trucos > 0 && ` y ${limite.trucos} trucos`}
      </p>

      {/* ===== Espacios ===== */}
      {Object.keys(tabla).length > 0 && (
        <Tarjeta titulo={pacto ? "Espacios de pacto" : "Espacios de conjuro"}>
          <p className="apagado -mt-1 text-xs">
            Cada gema brillante es un espacio libre; toca una para marcarla como gastada.
            Vuelven con un descanso {pacto ? "corto o largo" : "largo"}.
          </p>
          <AprendeMas tema="conjuros" className="-my-2" />
          {Object.entries(tabla).map(([n, total]) => {
            const nivel = Number(n);
            const gastados = usados[nivel] ?? 0;
            return (
              <div key={n} className="flex items-center justify-between gap-3">
                <span>Nivel {n} <span className="apagado text-sm">· {total - gastados} de {total}</span></span>
                <span className="flex flex-wrap justify-end gap-1">
                  {Array.from({ length: total }, (_, i) => {
                    const libre = i < total - gastados;
                    return (
                      <button key={i} type="button" className={`gema ${libre ? "on" : ""}`}
                        aria-label={`Espacio ${i + 1} de nivel ${n}: ${libre ? "libre" : "gastado"}`}
                        onClick={() => marcar(nivel, libre ? gastados + 1 : gastados - 1)}><i /></button>
                    );
                  })}
                </span>
              </div>
            );
          })}
          {Object.values(usados).some((v) => v > 0) && (
            <Boton variante="magia" onClick={() => guardarDatos({ usados: {} })}>Recuperar todos los espacios</Boton>
          )}
        </Tarjeta>
      )}

      {/* ===== Lista ===== */}
      <Tarjeta lista titulo="Mis conjuros"
        extra={!editando && <button type="button" className="resaltado toque -my-3" onClick={() => setEditando("nuevo")}>+ Añadir</button>}>
        <p className="apagado -mt-1 px-[18px] pb-2 text-xs">
          {limite.prepara ? "Preparados" : "Conocidos"}: <b className={cuenta > limite.cantidad ? "peligro" : "resaltado"}>{cuenta} de {limite.cantidad}</b>
          {limite.trucos > 0 && <> · Trucos: <b className={trucos > limite.trucos ? "peligro" : "resaltado"}>{trucos} de {limite.trucos}</b></>}
        </p>
        {lista.length === 0 && editando !== "nuevo" && (
          <p className="fila fila-texto apagado text-sm">
            Aún no tienes conjuros. Toca «+ Añadir» y elige de la lista de {c.nombre}: se rellenan solos.
          </p>
        )}
        {niveles.map((nivel) => (
          <div key={nivel}>
            <div className="fila fila-texto etiqueta py-1.5!">{nivel === 0 ? "Trucos" : `Nivel ${nivel}`}</div>
            {lista.filter((x) => x.nivel === nivel).map((x) => editando === x.id ? (
              <div key={x.id} className="fila p-2!">
                <EditorConjuro clase={c} inicial={x} onGuardar={guardarConjuro} onCancelar={() => setEditando(null)}
                  onBorrar={() => { guardarDatos({ lista: (s.lista ?? []).filter((y) => y.id !== x.id) }); setEditando(null); }} />
              </div>
            ) : (
              <div key={x.id} className={`fila fila-texto flex-col items-stretch! gap-2 ${limite.prepara && x.nivel > 0 && !x.preparado ? "opacity-55" : ""}`}>
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-lg font-bold">{x.nombre}</div>
                    <div className="apagado text-xs">
                      {x.tipo === "ataque" && `Ataque ${texto(atq)}`}
                      {x.tipo === "salvacion" && x.salvacion && `Salvación de ${nombreAttr(x.salvacion)} CD ${cd}`}
                      {x.formula && `${x.tipo !== "otro" ? " · " : ""}${formulaConNivel(x.formula, x.nivel === 0, pj.level, mod)}`}
                    </div>
                    {x.descripcion && <div className="mt-0.5 text-sm">{x.descripcion}</div>}
                  </div>
                  <button type="button" className="etiqueta resaltado toque -mt-2 shrink-0" onClick={() => setEditando(x.id)}>Cambiar</button>
                </div>
                {limite.prepara && x.nivel > 0 && (
                  <label className="flex items-center gap-2 text-sm">
                    <input type="checkbox" className="h-5 w-5 accent-[var(--teal)]" checked={x.preparado}
                      onChange={(e) => guardarConjuro({ ...x, preparado: e.target.checked })} />
                    Preparado hoy
                  </label>
                )}
                <div className="flex flex-wrap gap-2">
                  {x.nivel > 0 && (
                    <button type="button" className="btn btn-oro min-h-11! w-auto! flex-1 text-xs!" onClick={() => lanzar(x)}
                      aria-label={`Lanzar ${x.nombre} gastando un espacio`}>Lanzar</button>
                  )}
                  {x.tipo === "ataque" && (
                    <button type="button" className="btn btn-piedra min-h-11! w-auto! flex-1 text-xs!"
                      aria-label={`Tirar ataque de ${x.nombre}`} onClick={() => tirar(`Ataque: ${x.nombre}`, atq)}>Ataque</button>
                  )}
                  {x.formula && (
                    <button type="button" className="btn btn-piedra min-h-11! w-auto! flex-1 text-xs!"
                      aria-label={`Tirar ${formulaConNivel(x.formula, x.nivel === 0, pj.level, mod)} de ${x.nombre}`}
                      onClick={() => tirarDados(x.nombre, formulaConNivel(x.formula!, x.nivel === 0, pj.level, mod))}>
                      {formulaConNivel(x.formula, x.nivel === 0, pj.level, mod)}
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        ))}
        {editando === "nuevo" && (
          <div className="fila p-2!">
            <EditorConjuro clase={c} onGuardar={guardarConjuro} onCancelar={() => setEditando(null)} />
          </div>
        )}
      </Tarjeta>
    </>
  );
}
