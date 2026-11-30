import { useState } from "react";
import AprendeMas from "@/components/tutorial/AprendeMas";
import { aprende } from "@/lib/tutorial/enlaces";
import { AGOTAMIENTO, CONDICIONES, type Ataque } from "@/lib/combate";
import { texto } from "@/lib/reglas";
import { useAviso } from "@/components/Avisos";
import { Pulsable } from "@/components/Ayuda";
import Boton from "@/components/Boton";
import Tarjeta from "@/components/Tarjeta";
import EditorAtaque from "./EditorAtaque";
import Descansos from "./Descansos";
import { AYUDA, ajuste, calculos, type EstadoCombate, type PropsPestana } from "./hoja";

type Accion = "dano" | "curar" | "temp";

const ACCIONES: Record<Accion, { titulo: string; boton: string; ayuda: string }> = {
  dano: { titulo: "¿Cuánto daño recibes?", boton: "Recibir daño", ayuda: "Primero se gastan los puntos temporales." },
  curar: { titulo: "¿Cuánto te curas?", boton: "Curar", ayuda: "No puedes pasar de tu vida máxima." },
  temp: { titulo: "¿Cuántos puntos temporales?", boton: "Poner temporales", ayuda: "No se suman: te quedas con el número más alto." },
};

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

/** Fila de 3 rombos para éxitos o fallos de salvación contra muerte. */
function Marcas({ etiqueta, valor, clase, onCambio }: { etiqueta: string; valor: number; clase: string; onCambio: (n: number) => void }) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-sm">{etiqueta}</span>
      <span className="flex gap-1">
        {[1, 2, 3].map((n) => (
          <button key={n} type="button" className={`rombo ${clase} ${valor >= n ? "on" : ""}`}
            aria-label={`${etiqueta} ${n}`} aria-pressed={valor >= n} onClick={() => onCambio(valor >= n ? n - 1 : n)}><i /></button>
        ))}
      </span>
    </div>
  );
}

export default function PestanaCombate({ pj, guardar, tirar, tirarDados }: PropsPestana) {
  const c = calculos(pj);
  const avisar = useAviso();
  const [accion, setAccion] = useState<Accion | null>(null);
  const [cantidad, setCantidad] = useState("");
  const [editando, setEditando] = useState<string | null>(null); // id del ataque o "nuevo"
  const [critDe, setCritDe] = useState<string | null>(null);

  const combate: EstadoCombate = pj.details?.combate ?? {};
  const muerte = combate.muerte ?? { exitos: 0, fallos: 0 };
  const condiciones = combate.condiciones ?? [];
  const agotamiento = combate.agotamiento ?? 0;
  const ataques = pj.attacks ?? [];
  const pct = pj.hp_max > 0 ? Math.min(100, (pj.hp_current / pj.hp_max) * 100) : 0;
  const caido = pj.hp_current === 0;

  const guardarCombate = (cambios: Partial<EstadoCombate>, extra: Partial<typeof pj> = {}) =>
    guardar({ ...extra, details: { ...(pj.details ?? {}), combate: { ...combate, ...cambios } } });

  // ----- Vida -----
  function aplicar(e: React.FormEvent) {
    e.preventDefault();
    const n = Math.floor(Number(cantidad));
    if (!accion || !(n > 0)) return;
    if (accion === "dano") {
      const absorbe = Math.min(pj.hp_temp, n);
      const nueva = Math.max(0, pj.hp_current - (n - absorbe));
      if (caido) {
        // A 0 de vida, cada golpe es un fallo de salvación contra muerte.
        guardarCombate({ muerte: { ...muerte, fallos: Math.min(3, muerte.fallos + 1) } }, { hp_temp: pj.hp_temp - absorbe });
        avisar("Recibes daño estando a 0: un fallo de salvación contra muerte.", "error");
      } else {
        guardar({ hp_temp: pj.hp_temp - absorbe, hp_current: nueva });
        if (nueva === 0) avisar("¡Caes a 0 de vida! Haz salvaciones contra muerte en tu turno.", "error");
      }
    } else if (accion === "curar") {
      const nueva = Math.min(pj.hp_max, pj.hp_current + n);
      if (caido) guardarCombate({ muerte: { exitos: 0, fallos: 0 } }, { hp_current: nueva });
      else guardar({ hp_current: nueva });
    } else {
      guardar({ hp_temp: Math.max(pj.hp_temp, n) });
    }
    setAccion(null);
    setCantidad("");
  }

  function cambiarMax(d: number) {
    const max = Math.max(1, pj.hp_max + d);
    const actual = pj.hp_current === pj.hp_max ? max : Math.min(pj.hp_current, max);
    guardar({ hp_max: max, hp_current: actual });
  }

  // ----- Salvación contra muerte -----
  function salvacionMuerte() {
    const nat = tirar("Salvación contra muerte", 0);
    if (nat === 20) {
      guardarCombate({ muerte: { exitos: 0, fallos: 0 } }, { hp_current: 1 });
      avisar("¡20 natural! Recuperas 1 punto de golpe y despiertas.", "exito");
    } else if (nat === 1) {
      guardarCombate({ muerte: { ...muerte, fallos: Math.min(3, muerte.fallos + 2) } });
    } else if (nat >= 10) {
      guardarCombate({ muerte: { ...muerte, exitos: Math.min(3, muerte.exitos + 1) } });
    } else {
      guardarCombate({ muerte: { ...muerte, fallos: Math.min(3, muerte.fallos + 1) } });
    }
  }

  // ----- Ataques -----
  const modAtaque = (a: Ataque) => (a.atributo === "mejor" ? Math.max(c.mod("str"), c.mod("dex")) : c.mod(a.atributo));
  const bonoAtaque = (a: Ataque) => modAtaque(a) + (a.competente ? c.prof : 0) + a.extra;
  function formulaDano(a: Ataque) {
    const m = modAtaque(a) + a.extra;
    return m === 0 ? a.dano : `${a.dano}${m > 0 ? "+" : ""}${m}`;
  }

  function atacar(a: Ataque) {
    const nat = tirar(`Ataque: ${a.nombre}`, bonoAtaque(a));
    setCritDe(nat === 20 ? a.id : null);
  }

  function danar(a: Ataque) {
    tirarDados(`Daño: ${a.nombre}`, formulaDano(a), critDe === a.id);
    setCritDe(null);
  }

  function guardarAtaque(a: Ataque) {
    const existe = ataques.some((x) => x.id === a.id);
    guardar({ attacks: existe ? ataques.map((x) => (x.id === a.id ? a : x)) : [...ataques, a] });
    setEditando(null);
  }

  function alternarCondicion(clave: string) {
    guardarCombate({ condiciones: condiciones.includes(clave) ? condiciones.filter((x) => x !== clave) : [...condiciones, clave] });
  }

  return (
    <>
      {/* ===== Vida ===== */}
      <Tarjeta titulo="Puntos de golpe" extra={pj.hp_temp > 0 ? <span className="resaltado">+{pj.hp_temp} temporales</span> : undefined}>
        <Pulsable ayuda={AYUDA.vida} className="flex items-baseline justify-center gap-2 bg-transparent">
          <span className={`numero text-6xl ${caido ? "peligro" : ""}`}>{pj.hp_current}</span>
          <span className="numero apagado text-2xl">/ {pj.hp_max}</span>
        </Pulsable>
        <div className="barra-vida h-2!" role="img" aria-label={`Vida ${pj.hp_current} de ${pj.hp_max}`}>
          <span style={{ width: `${pct}%`, background: pct > 50 ? "var(--teal)" : pct > 25 ? "var(--gold)" : "var(--danger)" }} />
        </div>

        {accion ? (
          <form onSubmit={aplicar} className="flex flex-col gap-3">
            <label htmlFor="cantidad" className="text-center text-lg">{ACCIONES[accion].titulo}</label>
            <input id="cantidad" className="campo numero text-center text-2xl" type="number" inputMode="numeric" min={1} max={999}
              autoFocus value={cantidad} onChange={(e) => setCantidad(e.target.value)} />
            <p className="apagado -mt-1 text-center text-sm">{ACCIONES[accion].ayuda}</p>
            <div className="grid grid-cols-2 gap-2">
              <Boton variante="magia" onClick={() => { setAccion(null); setCantidad(""); }}>Cancelar</Boton>
              <Boton type="submit" disabled={!(Number(cantidad) > 0)}>{ACCIONES[accion].boton}</Boton>
            </div>
          </form>
        ) : (
          <div className="grid grid-cols-3 gap-2">
            <button type="button" className="btn btn-piedra boton-dano" aria-label="Recibir daño" onClick={() => setAccion("dano")}>Daño</button>
            <button type="button" className="btn btn-piedra boton-curar" aria-label="Curarme" onClick={() => setAccion("curar")}>Curar</button>
            <button type="button" className="btn btn-piedra text-xs!" aria-label="Poner vida temporal" onClick={() => setAccion("temp")}>Temporal</button>
          </div>
        )}
      </Tarjeta>

      <Descansos pj={pj} guardar={guardar} tirar={tirar} tirarDados={tirarDados} />

      {/* ===== Salvaciones contra muerte ===== */}
      {(caido || muerte.exitos > 0 || muerte.fallos > 0) && (
        <Tarjeta titulo={<span className={caido ? "peligro" : ""}>Salvaciones contra muerte</span>} className={caido ? "border-[var(--danger)]!" : ""}>
          <p className="apagado text-sm">
            A 0 de vida, en tu turno tira un d20: 10 o más es éxito. 3 éxitos: te estabilizas. 3 fallos: mueres. Un 20 te despierta con 1 de vida; un 1 cuenta como 2 fallos.
          </p>
          <AprendeMas tema="muerte" className="-my-2" />
          <Marcas etiqueta="Éxitos" valor={muerte.exitos} clase="exito" onCambio={(n) => guardarCombate({ muerte: { ...muerte, exitos: n } })} />
          <Marcas etiqueta="Fallos" valor={muerte.fallos} clase="fallo" onCambio={(n) => guardarCombate({ muerte: { ...muerte, fallos: n } })} />
          {muerte.exitos >= 3 && <p className="resaltado text-center">Estás estable: inconsciente pero fuera de peligro.</p>}
          {muerte.fallos >= 3 && <p className="peligro text-center">Tu personaje ha muerto… Habla con tu DM: a veces la magia puede traerlo de vuelta.</p>}
          {caido && muerte.exitos < 3 && muerte.fallos < 3 && <Boton onClick={salvacionMuerte}>Tirar salvación contra muerte</Boton>}
          {!caido && <Boton variante="magia" onClick={() => guardarCombate({ muerte: { exitos: 0, fallos: 0 } })}>Borrar marcas</Boton>}
        </Tarjeta>
      )}

      {/* ===== Datos rápidos ===== */}
      <div className="grid grid-cols-3 gap-2">
        <Pulsable ayuda={{ ...AYUDA.iniciativa, ajuste: ajuste(pj, guardar, "iniciativa", c.iniciativaAuto) }}
          onTocar={() => tirar("Iniciativa", c.iniciativa)}
          className="tarjeta tarjeta-bloque items-center gap-0! p-2.5! text-center!">
          <span className="etiqueta">Iniciativa</span>
          <span className={`numero resaltado text-2xl ${c.manual("iniciativa") ? "manual" : ""}`}>{texto(c.iniciativa)}</span>
        </Pulsable>
        <Pulsable ayuda={AYUDA.ca} className="tarjeta tarjeta-bloque items-center gap-0! p-2.5! text-center!">
          <span className="etiqueta">CA</span>
          <span className="numero text-2xl">{pj.armor_class}</span>
        </Pulsable>
        <Pulsable ayuda={AYUDA.velocidad} className="tarjeta tarjeta-bloque items-center gap-0! p-2.5! text-center!">
          <span className="etiqueta">Velocidad</span>
          <span className="numero text-2xl">{Number(pj.speed_m).toLocaleString("es")}<small className="text-sm"> m</small></span>
        </Pulsable>
      </div>

      <Pulsable onTocar={() => guardar({ inspiration: !pj.inspiration })}
        ayuda={{ titulo: "Inspiración", texto: "El DM te la da por jugar bien tu personaje. Gástala para tener ventaja en una tirada. Toca para marcarla o gastarla." }}
        className={`tarjeta tarjeta-bloque opcion flex-row! items-center justify-between ${pj.inspiration ? "elegida" : ""}`}
        aria-pressed={pj.inspiration}>
        <span className="flex items-center gap-3">
          <span className="runa resaltado text-2xl" aria-hidden>ᚷ</span>
          <span className="text-left">
            <span className="block text-lg">Inspiración</span>
            <span className="apagado block text-xs">{pj.inspiration ? "¡La tienes! Toca para gastarla" : "No la tienes"}</span>
          </span>
        </span>
        <span className="marca" aria-hidden />
      </Pulsable>

      {/* ===== Ataques ===== */}
      <Tarjeta lista titulo="Ataques" extra={!editando && <button type="button" className="resaltado toque -my-3" onClick={() => setEditando("nuevo")}>+ Añadir</button>}>
        {ataques.length === 0 && editando !== "nuevo" && (
          <div className="fila fila-texto flex-col items-start! gap-2">
            <p className="apagado text-sm">Aún no tienes ataques. Añade tu arma para tirar ataque y daño con un toque.</p>
          </div>
        )}
        {ataques.map((a) => editando === a.id ? (
          <div key={a.id} className="fila p-2!">
            <EditorAtaque inicial={a} onGuardar={guardarAtaque} onCancelar={() => setEditando(null)}
              onBorrar={() => { guardar({ attacks: ataques.filter((x) => x.id !== a.id) }); setEditando(null); }} />
          </div>
        ) : (
          <div key={a.id} className="fila fila-texto flex-col items-stretch! gap-2">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="text-lg font-bold">{a.nombre}</div>
                <div className="apagado text-xs">{formulaDano(a)} {a.tipo}{a.notas ? ` · ${a.notas}` : ""}</div>
              </div>
              <button type="button" className="etiqueta resaltado toque -mt-2 shrink-0" onClick={() => setEditando(a.id)}>Cambiar</button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button type="button" className="btn btn-piedra min-h-11! text-sm!" aria-label={`Atacar con ${a.nombre} ${texto(bonoAtaque(a))}`} onClick={() => atacar(a)}>
                Atacar {texto(bonoAtaque(a))}
              </button>
              <button type="button" className={`btn min-h-11! text-sm! ${critDe === a.id ? "btn-oro" : "btn-piedra"}`}
                aria-label={`Tirar daño de ${a.nombre}${critDe === a.id ? " (crítico)" : ""}`} onClick={() => danar(a)}>
                {critDe === a.id ? "¡Daño crítico!" : "Daño"}
              </button>
            </div>
          </div>
        ))}
        {editando === "nuevo" && (
          <div className="fila p-2!">
            <EditorAtaque onGuardar={guardarAtaque} onCancelar={() => setEditando(null)} />
          </div>
        )}
      </Tarjeta>

      {/* ===== Condiciones ===== */}
      <Tarjeta titulo="Condiciones" extra={condiciones.length > 0 ? <span className="peligro">{condiciones.length} activas</span> : undefined}>
        <p className="apagado -mt-1 text-xs">Toca para activar · mantén pulsado para ver qué hace</p>
        <div className="flex flex-wrap gap-2">
          {CONDICIONES.map((x) => {
            const on = condiciones.includes(x.clave);
            return (
              <Pulsable key={x.clave} ayuda={{ titulo: x.nombre, texto: x.texto, aprende: aprende("condiciones") }} onTocar={() => alternarCondicion(x.clave)}
                aria-pressed={on} className={`condicion ${on ? "on" : ""}`}>
                {x.nombre}
              </Pulsable>
            );
          })}
        </div>
        <div className="flex items-center justify-between gap-3 border-t border-[var(--borde-suave)] pt-3">
          <span>
            <span className="block">Agotamiento {agotamiento > 0 && <b className="numero peligro">{agotamiento}</b>}</span>
            <span className="apagado block text-xs">{AGOTAMIENTO[agotamiento]}{agotamiento > 1 ? " (y lo anterior)" : ""}</span>
          </span>
          <span className="flex items-center gap-2">
            <button type="button" className="mini" aria-label="Bajar agotamiento" onClick={() => guardarCombate({ agotamiento: Math.max(0, agotamiento - 1) })}>−</button>
            <button type="button" className="mini" aria-label="Subir agotamiento" onClick={() => guardarCombate({ agotamiento: Math.min(6, agotamiento + 1) })}>+</button>
          </span>
        </div>
      </Tarjeta>

      {/* ===== Ajustes ===== */}
      <details className="tarjeta tarjeta-lista grupo-attr">
        <summary>
          <span className="flex-1">
            <span className="block">Ajustar vida máxima y CA</span>
            <span className="apagado block text-xs">Por ejemplo al ponerte una armadura o subir de nivel</span>
          </span>
          <span className="flecha" aria-hidden />
        </summary>
        <div className="flex flex-col gap-3 p-4 pt-0">
          <Contador etiqueta="Vida máxima" valor={pj.hp_max} onCambio={cambiarMax} />
          <Contador etiqueta="Clase de armadura" valor={pj.armor_class} onCambio={(d) => guardar({ armor_class: Math.max(0, pj.armor_class + d) })} />
        </div>
      </details>
    </>
  );
}
