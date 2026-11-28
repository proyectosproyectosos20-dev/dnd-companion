import { ATRIBUTOS, COMPRA_PUNTOS, MATRIZ_ESTANDAR, modificador, texto, type ClaveAtributo } from "@/lib/reglas";
import Boton from "@/components/Boton";
import Opcion from "@/components/Opcion";
import { asignacionRecomendada, tirar4d6, type Metodo } from "./creador";
import type { PropsPaso } from "./comun";

const METODOS: { clave: Metodo; nombre: string; extra?: string; texto: string }[] = [
  { clave: "matriz", nombre: "Números fijos", extra: "Recomendado", texto: "Repartes 15, 14, 13, 12, 10 y 8 entre tus atributos. Rápido y equilibrado." },
  { clave: "puntos", nombre: "Compra por puntos", texto: "Tienes 27 puntos para subir cada atributo entre 8 y 15. Más control." },
  { clave: "tirar", nombre: "Tirar dados", texto: "Tiras 4d6 y sumas los 3 más altos, seis veces. Puedes salir muy fuerte o débil: pregunta a tu DM." },
];

export default function PasoAtributos({ b, k, cambiar }: PropsPaso) {
  const c = k.clase;
  const bonoRacial = (a: ClaveAtributo) => k.finales[a] - k.base[a];

  function elegirMetodo(m: Metodo) {
    if (m === b.metodo) return;
    if (m === "matriz") cambiar({ metodo: m, reserva: [...MATRIZ_ESTANDAR], asignacion: asignacionRecomendada(MATRIZ_ESTANDAR, c) });
    else if (m === "tirar" && b.tiradas) {
      const reserva = b.tiradas.map((t) => t.total);
      cambiar({ metodo: m, reserva, asignacion: asignacionRecomendada(reserva, c) });
    } else cambiar({ metodo: m });
  }

  function tirar() {
    const tiradas = Array.from({ length: 6 }, tirar4d6);
    const reserva = tiradas.map((t) => t.total);
    cambiar({ tiradas, reserva, asignacion: asignacionRecomendada(reserva, c) });
  }

  /** Pone el número `indice` de la reserva en el atributo; el que lo tenía se queda con el anterior. */
  function asignar(attr: ClaveAtributo, indice: number) {
    const nueva = { ...b.asignacion };
    const otro = ATRIBUTOS.find((a) => nueva[a.clave] === indice)?.clave;
    if (otro) nueva[otro] = nueva[attr];
    nueva[attr] = indice;
    cambiar({ asignacion: nueva });
  }

  function comprar(attr: ClaveAtributo, d: number) {
    const v = b.puntos[attr] + d;
    if (v < COMPRA_PUNTOS.minimo || v > COMPRA_PUNTOS.maximo) return;
    const nuevos = { ...b.puntos, [attr]: v };
    const gasto = ATRIBUTOS.reduce((s, a) => s + COMPRA_PUNTOS.coste[nuevos[a.clave]], 0);
    if (gasto <= COMPRA_PUNTOS.total) cambiar({ puntos: nuevos });
  }

  const usaReserva = b.metodo === "matriz" || (b.metodo === "tirar" && b.tiradas);
  const restantes = COMPRA_PUNTOS.total - k.puntosGastados;

  return (
    <>
      <div>
        <h2 className="etiqueta">Atributos</h2>
        <p className="apagado text-sm">Seis números que dicen en qué es bueno tu personaje. 10 es lo normal; 15 o más es excelente.</p>
      </div>

      <div role="radiogroup" aria-label="Método" className="flex flex-col gap-3">
        {METODOS.map((m) => (
          <Opcion key={m.clave} elegida={b.metodo === m.clave} titulo={m.nombre} extra={m.extra} onElegir={() => elegirMetodo(m.clave)}>
            <span className="apagado block text-sm">{m.texto}</span>
          </Opcion>
        ))}
      </div>

      {b.metodo === "tirar" && (
        <div className="tarjeta tarjeta-bloque">
          <div className="tarjeta-titulo">Tus tiradas (el dado tachado no cuenta)</div>
          {b.tiradas && (
            <div className="grid grid-cols-2 gap-x-4 gap-y-1">
              {b.tiradas.map((t, i) => (
                <div key={i} className="flex items-center justify-between">
                  <span className="numero flex gap-1.5 text-sm" aria-label={`Dados ${t.dados.join(", ")}; no cuenta el ${t.dados[3]}`}>
                    {t.dados.map((d, j) => <span key={j} className={j === 3 ? "peligro line-through opacity-60" : "apagado"}>{d}</span>)}
                  </span>
                  <b className="numero text-xl">{t.total}</b>
                </div>
              ))}
            </div>
          )}
          <Boton variante={b.tiradas ? "piedra" : "oro"} onClick={tirar}>{b.tiradas ? "Volver a tirar" : "Tirar los dados"}</Boton>
        </div>
      )}

      {b.metodo === "puntos" && (
        <p className={`numero text-center text-lg ${restantes === 0 ? "resaltado" : ""}`}>
          Puntos libres: {restantes} / {COMPRA_PUNTOS.total}
        </p>
      )}

      {(usaReserva || b.metodo === "puntos") && (
        <div className="tarjeta tarjeta-lista">
          <div className="tarjeta-titulo">
            <span>{b.metodo === "puntos" ? "Sube o baja cada atributo" : "Elige el número de cada atributo"}</span>
          </div>
          {ATRIBUTOS.map((a) => {
            const importante = c?.principales.includes(a.clave);
            const bono = bonoRacial(a.clave);
            const final = k.finales[a.clave];
            return (
              <div key={a.clave} className="fila fila-texto items-center! gap-3">
                <span className="runa resaltado w-5 text-center text-xl" aria-hidden>{a.runa}</span>
                <span className="min-w-0 flex-1">
                  <span className="block">
                    {a.nombre}{importante && <span className="chip magia ml-2">Clave para {c?.nombre}</span>}
                  </span>
                  <span className="apagado block text-xs">{a.descripcion}</span>
                  {bono > 0 && <span className="block text-xs text-[var(--gold)]">+{bono} de raza → {final} ({texto(modificador(final))})</span>}
                  {bono === 0 && <span className="apagado block text-xs">Modificador {texto(modificador(final))}</span>}
                </span>
                {b.metodo === "puntos" ? (
                  <span className="flex items-center gap-1">
                    <button type="button" className="mini" aria-label={`Bajar ${a.nombre}`} onClick={() => comprar(a.clave, -1)}>−</button>
                    <span className="numero w-8 text-center text-xl">{b.puntos[a.clave]}</span>
                    <button type="button" className="mini" aria-label={`Subir ${a.nombre}`} onClick={() => comprar(a.clave, 1)}>+</button>
                  </span>
                ) : (
                  <select aria-label={`Número para ${a.nombre}`} className="campo campo-chico numero w-20! text-center"
                    value={b.asignacion[a.clave]} onChange={(e) => asignar(a.clave, Number(e.target.value))}>
                    {b.reserva.map((v, i) => <option key={i} value={i}>{v}</option>)}
                  </select>
                )}
              </div>
            );
          })}
        </div>
      )}

      {usaReserva && c && (
        <Boton variante="magia" onClick={() => cambiar({ asignacion: asignacionRecomendada(b.reserva, c) })}>
          Repartir según mi clase
        </Boton>
      )}
    </>
  );
}
