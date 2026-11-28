import { useEffect, useRef, useState } from "react";
import { ALINEAMIENTOS, MONEDAS, TRASFONDOS, type Monedas } from "@/lib/reglas";
import Boton from "@/components/Boton";
import { AreaTexto, Campo, Selector } from "@/components/Campo";
import Tarjeta from "@/components/Tarjeta";
import type { Pj, PropsPestana } from "./hoja";

type Estado = "listo" | "pendiente" | "guardando" | "guardado" | "error";

const PERSONALIDAD = [
  { clave: "traits", nombre: "Rasgos de personalidad", ayuda: "Cómo se comporta: manías, gestos, forma de hablar.", ejemplo: "Ej. Hago bromas cuando estoy nervioso." },
  { clave: "ideals", nombre: "Ideales", ayuda: "En qué cree y qué le mueve.", ejemplo: "Ej. Libertad: nadie debería vivir encadenado." },
  { clave: "bonds", nombre: "Vínculos", ayuda: "Personas, lugares u objetos que le importan.", ejemplo: "Ej. Protegeré a mi hermana pequeña cueste lo que cueste." },
  { clave: "flaws", nombre: "Defectos", ayuda: "Sus debilidades. ¡Dan mucho juego!", ejemplo: "Ej. No puedo resistirme a una apuesta." },
] as const;

const TEXTO_ESTADO: Record<Estado, string> = {
  listo: "",
  pendiente: "Cambios sin guardar…",
  guardando: "Guardando…",
  guardado: "✓ Guardado",
  error: "No se pudo guardar",
};

export default function PestanaHistoria({ pj, guardar }: PropsPestana) {
  // Copias locales: se escribe sin esperar a la base de datos y se guarda solo al parar de escribir.
  const [personalidad, setPersonalidad] = useState(pj.personality ?? {});
  const [equipo, setEquipo] = useState(pj.equipment ?? "");
  const [notas, setNotas] = useState(pj.details?.notas ?? "");
  const [trasfondo, setTrasfondo] = useState(pj.background ?? "");
  const [alineamiento, setAlineamiento] = useState(pj.alignment ?? "");
  const [monedas, setMonedas] = useState<Partial<Monedas>>(pj.coins ?? {});
  const [estado, setEstado] = useState<Estado>("listo");

  const pendientes = useRef<Partial<Pj>>({});
  const temporizador = useRef<ReturnType<typeof setTimeout> | null>(null);
  const guardarRef = useRef(guardar);
  useEffect(() => { guardarRef.current = guardar; }, [guardar]);

  async function enviar() {
    const cambios = pendientes.current;
    pendientes.current = {};
    if (Object.keys(cambios).length === 0) return;
    setEstado("guardando");
    const ok = await guardarRef.current(cambios);
    setEstado(ok ? "guardado" : "error");
  }

  /** Junta cambios y los guarda 0,7 s después de la última tecla. */
  function programar(cambios: Partial<Pj>) {
    Object.assign(pendientes.current, cambios);
    setEstado("pendiente");
    if (temporizador.current) clearTimeout(temporizador.current);
    temporizador.current = setTimeout(enviar, 700);
  }

  // Al cambiar de pestaña o salir, se guarda lo que quedara pendiente.
  useEffect(() => () => {
    if (temporizador.current) clearTimeout(temporizador.current);
    if (Object.keys(pendientes.current).length > 0) guardarRef.current(pendientes.current);
  }, []);

  function cambiarPersonalidad(clave: string, valor: string) {
    const nueva = { ...personalidad, [clave]: valor };
    setPersonalidad(nueva);
    programar({ personality: nueva });
  }

  function cambiarMoneda(clave: keyof Monedas, valor: number) {
    const nuevas = { ...monedas, [clave]: Math.max(0, Math.min(999999, Math.floor(valor) || 0)) };
    setMonedas(nuevas);
    programar({ coins: nuevas });
  }

  const totalPo = MONEDAS.reduce((s, m) => s + (monedas[m.clave] ?? 0) * m.valorPo, 0);
  const acolito = TRASFONDOS.find((t) => t.nombre === trasfondo);

  return (
    <>
      <div className={`indicador-guardado ${estado}`} role="status" aria-live="polite">{TEXTO_ESTADO[estado]}</div>

      <Tarjeta titulo="Quién es">
        <div className="flex justify-between gap-3">
          <span className="apagado">Raza y clase</span>
          <span className="text-right">{[pj.race, pj.class].filter(Boolean).join(" · ") || "Sin decidir"}</span>
        </div>
        <Campo etiqueta="Trasfondo" maxLength={40} value={trasfondo} placeholder="Ej. Acólito, Soldado"
          onChange={(e) => { setTrasfondo(e.target.value); programar({ background: e.target.value.trim() }); }} />
        <Selector etiqueta="Alineamiento" value={alineamiento}
          onChange={(e) => { setAlineamiento(e.target.value); programar({ alignment: e.target.value }); }}>
          <option value="">Sin decidir</option>
          {ALINEAMIENTOS.map((a) => <option key={a}>{a}</option>)}
        </Selector>
      </Tarjeta>

      <Tarjeta titulo="Personalidad">
        <p className="apagado -mt-1 text-sm">Te ayuda a interpretar a tu personaje. Escribe una o dos frases en cada una.</p>
        {PERSONALIDAD.map((p) => (
          <AreaTexto key={p.clave} etiqueta={p.nombre} ayuda={p.ayuda} placeholder={p.ejemplo} maxLength={500}
            value={personalidad[p.clave] ?? ""} onChange={(e) => cambiarPersonalidad(p.clave, e.target.value)} />
        ))}
      </Tarjeta>

      <Tarjeta titulo="Monedas" extra={<span className="apagado">Total ≈ {totalPo.toLocaleString("es", { maximumFractionDigits: 2 })} po</span>}>
        {MONEDAS.map((m) => {
          const v = monedas[m.clave] ?? 0;
          return (
            <div key={m.clave} className="flex items-center gap-3">
              <span className="moneda" style={{ background: m.color }} aria-hidden />
              <label htmlFor={`moneda-${m.clave}`} className="flex-1">
                {m.nombre} <span className="apagado text-sm">({m.corto})</span>
              </label>
              <button type="button" className="mini" aria-label={`Quitar 1 de ${m.nombre}`} onClick={() => cambiarMoneda(m.clave, v - 1)}>−</button>
              <input id={`moneda-${m.clave}`} type="number" inputMode="numeric" min={0} className="campo campo-chico numero w-20! px-1! text-center"
                value={v} onChange={(e) => cambiarMoneda(m.clave, Number(e.target.value))} />
              <button type="button" className="mini" aria-label={`Añadir 1 de ${m.nombre}`} onClick={() => cambiarMoneda(m.clave, v + 1)}>+</button>
            </div>
          );
        })}
        <p className="apagado text-xs">1 po = 10 pp = 100 pc · 1 pe = 5 pp · 1 ppt = 10 po</p>
      </Tarjeta>

      <Tarjeta titulo="Equipo">
        <AreaTexto aria-label="Equipo" rows={5} maxLength={3000} value={equipo}
          placeholder={"Una cosa por línea, por ejemplo:\nEspada larga\nCota de malla\nMochila, cuerda (15 m), antorcha ×5"}
          onChange={(e) => { setEquipo(e.target.value); programar({ equipment: e.target.value }); }} />
        {acolito && !equipo.trim() && (
          <Boton variante="piedra" onClick={() => {
            const texto = acolito.equipo.replace(/ y una bolsa con 15 po$/, "").split(", ").join("\n") + "\nBolsa";
            setEquipo(texto);
            const nuevas = { ...monedas, po: (monedas.po ?? 0) + 15 };
            setMonedas(nuevas);
            programar({ equipment: texto, coins: nuevas });
          }}>
            Añadir el equipo del Acólito (+15 po)
          </Boton>
        )}
      </Tarjeta>

      <Tarjeta titulo="Notas">
        <AreaTexto aria-label="Notas" rows={4} maxLength={5000} value={notas}
          placeholder="Lo que quieras recordar: nombres, pistas, misiones, deudas…"
          onChange={(e) => { setNotas(e.target.value); programar({ details: { ...(pj.details ?? {}), notas: e.target.value } }); }} />
      </Tarjeta>
    </>
  );
}
