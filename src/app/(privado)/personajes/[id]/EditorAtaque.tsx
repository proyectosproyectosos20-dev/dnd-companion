import { useState } from "react";
import { ARMAS, ataqueDesdeArma, type Ataque } from "@/lib/combate";
import { formulaValida } from "@/lib/dados";
import { ATRIBUTOS } from "@/lib/reglas";
import Boton from "@/components/Boton";
import { Campo, Selector } from "@/components/Campo";

const TIPOS_DANO = [
  "contundente", "cortante", "perforante", "ácido", "frío", "fuego", "fuerza",
  "necrótico", "psíquico", "radiante", "relámpago", "trueno", "veneno",
];

const SIN_ARMAS: Omit<Ataque, "id"> = { nombre: "Golpe sin armas", atributo: "str", competente: true, dano: "1", tipo: "contundente", extra: 0 };

type Props = { inicial?: Ataque; onGuardar: (a: Ataque) => void; onCancelar: () => void; onBorrar?: () => void };

// Formulario para crear o cambiar un ataque.
export default function EditorAtaque({ inicial, onGuardar, onCancelar, onBorrar }: Props) {
  const [a, setA] = useState<Omit<Ataque, "id">>(inicial ?? { nombre: "", atributo: "str", competente: true, dano: "1d6", tipo: "cortante", extra: 0 });
  const cambiar = (c: Partial<Ataque>) => setA({ ...a, ...c });
  const danoOk = formulaValida(a.dano);

  function plantilla(valor: string) {
    if (valor === "sin-armas") setA(SIN_ARMAS);
    const arma = ARMAS.find((x) => x.nombre === valor);
    if (arma) setA(ataqueDesdeArma(arma));
  }

  function guardar(e: React.FormEvent) {
    e.preventDefault();
    if (!a.nombre.trim() || !danoOk) return;
    onGuardar({ ...a, nombre: a.nombre.trim(), id: inicial?.id ?? crypto.randomUUID() });
  }

  return (
    <form onSubmit={guardar} className="tarjeta tarjeta-bloque">
      <div className="tarjeta-titulo">{inicial ? "Cambiar ataque" : "Nuevo ataque"}</div>

      {!inicial && (
        <Selector etiqueta="Rellenar con un arma" defaultValue="" onChange={(e) => plantilla(e.target.value)}
          ayuda="Elige tu arma y se completan solos el daño y el atributo.">
          <option value="" disabled>Elige un arma…</option>
          <option value="sin-armas">Golpe sin armas</option>
          <optgroup label="Armas sencillas">
            {ARMAS.filter((x) => x.categoria === "sencilla").map((x) => <option key={x.nombre}>{x.nombre}</option>)}
          </optgroup>
          <optgroup label="Armas marciales">
            {ARMAS.filter((x) => x.categoria === "marcial").map((x) => <option key={x.nombre}>{x.nombre}</option>)}
          </optgroup>
        </Selector>
      )}

      <Campo etiqueta="Nombre" required maxLength={40} value={a.nombre} placeholder="Ej. Espada larga"
        onChange={(e) => cambiar({ nombre: e.target.value })} />

      <div className="grid grid-cols-2 gap-3">
        <Campo etiqueta="Daño" required value={a.dano} placeholder="1d8"
          onChange={(e) => cambiar({ dano: e.target.value })}
          aria-invalid={!danoOk} ayuda={danoOk ? "Sin tu modificador: se suma solo." : <span className="peligro">Escribe algo como 1d8 o 2d6</span>} />
        <Selector etiqueta="Tipo" value={a.tipo} onChange={(e) => cambiar({ tipo: e.target.value })}>
          {TIPOS_DANO.map((t) => <option key={t}>{t}</option>)}
        </Selector>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <Selector etiqueta="Atributo" value={a.atributo} onChange={(e) => cambiar({ atributo: e.target.value as Ataque["atributo"] })}>
          <option value="mejor">Fue o Des (la mejor)</option>
          {ATRIBUTOS.map((x) => <option key={x.clave} value={x.clave}>{x.nombre}</option>)}
        </Selector>
        <Campo etiqueta="Bono mágico" type="number" min={-5} max={5} value={a.extra}
          onChange={(e) => cambiar({ extra: Number(e.target.value) || 0 })} />
      </div>

      <label className="flex min-h-11 items-center gap-3">
        <input type="checkbox" className="h-5 w-5 accent-[var(--teal)]" checked={a.competente}
          onChange={(e) => cambiar({ competente: e.target.checked })} />
        <span>Soy competente con esta arma <span className="apagado text-sm">(suma tu competencia al ataque)</span></span>
      </label>

      <Campo etiqueta="Notas (opcional)" maxLength={80} value={a.notas ?? ""} placeholder="Ej. alcance 24/96 m"
        onChange={(e) => cambiar({ notas: e.target.value || undefined })} />

      <Boton type="submit" disabled={!a.nombre.trim() || !danoOk}>{inicial ? "Guardar" : "Añadir ataque"}</Boton>
      <Boton variante="magia" onClick={onCancelar}>Cancelar</Boton>
      {onBorrar && <Boton variante="peligro" onClick={onBorrar}>Quitar este ataque</Boton>}
    </form>
  );
}
