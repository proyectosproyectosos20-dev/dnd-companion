import { useState } from "react";
import { CATALOGO, type Conjuro } from "@/lib/conjuros";
import { formulaValida } from "@/lib/dados";
import { ATRIBUTOS, type Clase } from "@/lib/reglas";
import Boton from "@/components/Boton";
import { AreaTexto, Campo, Selector } from "@/components/Campo";

type Props = { clase: Clase; inicial?: Conjuro; onGuardar: (c: Conjuro) => void; onCancelar: () => void; onBorrar?: () => void };

const VACIO: Omit<Conjuro, "id"> = { nombre: "", nivel: 0, descripcion: "", preparado: true, tipo: "otro" };

// Formulario para añadir o cambiar un conjuro; puede rellenarse desde el catálogo del SRD.
export default function EditorConjuro({ clase, inicial, onGuardar, onCancelar, onBorrar }: Props) {
  const [c, setC] = useState<Omit<Conjuro, "id">>(inicial ?? VACIO);
  const cambiar = (x: Partial<Conjuro>) => setC({ ...c, ...x });
  const formulaOk = !c.formula || formulaValida(c.formula.replace(/MOD/gi, "0"));
  const delCatalogo = CATALOGO.filter((x) => x.clases.includes(clase.clave));

  function plantilla(nombre: string) {
    const x = CATALOGO.find((s) => s.nombre === nombre);
    if (!x) return;
    const { clases: _clases, ...resto } = x;
    void _clases;
    setC({ ...resto, preparado: true });
  }

  function guardar(e: React.FormEvent) {
    e.preventDefault();
    if (!c.nombre.trim() || !formulaOk) return;
    onGuardar({ ...c, nombre: c.nombre.trim(), formula: c.formula?.trim() || undefined, id: inicial?.id ?? crypto.randomUUID() });
  }

  return (
    <form onSubmit={guardar} className="tarjeta tarjeta-bloque">
      <div className="tarjeta-titulo">{inicial ? "Cambiar conjuro" : "Nuevo conjuro"}</div>

      {!inicial && delCatalogo.length > 0 && (
        <Selector etiqueta={`Conjuros de ${clase.nombre}`} defaultValue="" onChange={(e) => plantilla(e.target.value)}
          ayuda="Elige uno y se rellena solo. También puedes escribir otro a mano.">
          <option value="" disabled>Elige un conjuro…</option>
          {[0, 1].map((n) => {
            const lista = delCatalogo.filter((x) => x.nivel === n);
            return lista.length > 0 && (
              <optgroup key={n} label={n === 0 ? "Trucos" : `Nivel ${n}`}>
                {lista.map((x) => <option key={x.nombre}>{x.nombre}</option>)}
              </optgroup>
            );
          })}
        </Selector>
      )}

      <Campo etiqueta="Nombre" required maxLength={50} value={c.nombre} onChange={(e) => cambiar({ nombre: e.target.value })} />

      <div className="grid grid-cols-2 gap-3">
        <Selector etiqueta="Nivel" value={c.nivel} onChange={(e) => cambiar({ nivel: Number(e.target.value) })}>
          <option value={0}>Truco</option>
          {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => <option key={n} value={n}>Nivel {n}</option>)}
        </Selector>
        <Selector etiqueta="Cómo funciona" value={c.tipo} onChange={(e) => cambiar({ tipo: e.target.value as Conjuro["tipo"] })}>
          <option value="ataque">Tirada de ataque</option>
          <option value="salvacion">Salvación del objetivo</option>
          <option value="otro">Otro efecto</option>
        </Selector>
      </div>

      {c.tipo === "salvacion" && (
        <Selector etiqueta="Salvación de" value={c.salvacion ?? "dex"} onChange={(e) => cambiar({ salvacion: e.target.value as Conjuro["salvacion"] })}>
          {ATRIBUTOS.map((a) => <option key={a.clave} value={a.clave}>{a.nombre}</option>)}
        </Selector>
      )}

      <Campo etiqueta="Daño o curación (opcional)" value={c.formula ?? ""} placeholder="Ej. 1d10 o 1d8+MOD"
        onChange={(e) => cambiar({ formula: e.target.value })} aria-invalid={!formulaOk}
        ayuda={formulaOk ? "MOD se cambia por tu modificador de lanzamiento." : <span className="peligro">Escribe algo como 2d6 o 1d8+MOD</span>} />

      <AreaTexto etiqueta="Qué hace" maxLength={300} rows={2} value={c.descripcion} placeholder="Una frase que te recuerde el efecto"
        onChange={(e) => cambiar({ descripcion: e.target.value })} />

      <Boton type="submit" disabled={!c.nombre.trim() || !formulaOk}>{inicial ? "Guardar" : "Añadir conjuro"}</Boton>
      <Boton variante="magia" onClick={onCancelar}>Cancelar</Boton>
      {onBorrar && <Boton variante="peligro" onClick={onBorrar}>Quitar este conjuro</Boton>}
    </form>
  );
}
