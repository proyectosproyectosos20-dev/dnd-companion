"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import Boton from "@/components/Boton";
import Emblema from "@/components/Emblema";
import Opcion from "@/components/Opcion";
import ResultadoDado from "@/components/ResultadoDado";
import { COLUMNAS_PJ, type Pj } from "@/components/hoja/hoja";
import { registrar } from "@/lib/bandeja";
import { tirada, type Modo, type Resultado } from "@/lib/dados";
import { createClient } from "@/lib/supabase/client";

// Bloques de la Senda en los que el jugador hace algo: tirar, responder o ver a su personaje.

const sinMovimiento = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const NOMBRE_MODO: Record<Modo, string> = { normal: "", ventaja: "con ventaja", desventaja: "con desventaja" };

/** "Pruébalo": tira dados de verdad y explica qué significa el resultado. */
export function BloquePruebalo({ formula, etiqueta, modo = "normal", explicar }:
  { formula: string; etiqueta: string; modo?: Modo; explicar: (r: Resultado) => string }) {
  const [r, setR] = useState<Resultado | null>(null);
  const [listo, setListo] = useState(false);

  // La explicación sale cuando el dado deja de girar (~0,5 s), para no adelantar el resultado.
  useEffect(() => {
    if (!r) return;
    const t = setTimeout(() => setListo(true), sinMovimiento() ? 0 : 550);
    return () => clearTimeout(t);
  }, [r]);

  function tirar() {
    const nueva = tirada(etiqueta, formula, { modo });
    if (!nueva) return;
    registrar(nueva); // historial de tiradas y vibración, como la bandeja de dados
    setListo(false);
    setR(nueva);
  }

  return (
    <div className="leccion-pruebalo">
      <div className="flex items-baseline justify-between gap-2">
        <span className="etiqueta resaltado">Pruébalo</span>
        <span className="numero apagado text-sm">{formula}{modo !== "normal" ? ` · ${NOMBRE_MODO[modo]}` : ""}</span>
      </div>
      {r && <div className="bandeja-resultado"><ResultadoDado r={r} /></div>}
      {r && listo && <p className="leccion-explicacion" aria-live="polite">{explicar(r)}</p>}
      <Boton onClick={tirar} variante={r ? "piedra" : "oro"}>{r ? "Tirar otra vez" : `Tirar: ${etiqueta}`}</Boton>
    </div>
  );
}

/** Pregunta de opción múltiple: dice si acertaste y por qué. Nunca impide seguir. */
export function BloquePregunta({ pregunta, opciones, correcta, porque }:
  { pregunta: string; opciones: string[]; correcta: number; porque: string }) {
  const [elegida, setElegida] = useState<number | null>(null);
  const acierto = elegida === correcta;
  return (
    <div className="leccion-pregunta" role="group" aria-label={pregunta}>
      <span className="etiqueta resaltado">Pregunta</span>
      <p className="font-bold">{pregunta}</p>
      <div className="flex flex-col gap-2">
        {opciones.map((o, i) => (
          <Opcion key={i} compacta elegida={elegida === i} onElegir={() => setElegida(i)} titulo={o} />
        ))}
      </div>
      <div aria-live="polite">
        {elegida !== null && (
          <p className={acierto ? "leccion-acierto" : "leccion-fallo"}>
            <b>{acierto ? "¡Correcto! " : `Casi. La respuesta es «${opciones[correcta]}». `}</b>{porque}
          </p>
        )}
      </div>
    </div>
  );
}

// ----- Personajes del jugador para "Tu personaje" (se cargan una vez y se comparten) -----
const CLAVE_PJ = "dicehall:tutorial:pj";
type EstadoPjs = { cargado: boolean; lista: Pj[] };
let pjs: EstadoPjs = { cargado: false, lista: [] };
const VACIO: EstadoPjs = { cargado: false, lista: [] };
const oyentes = new Set<() => void>();
let pedido = false;

function cargarPjs() {
  if (pedido) return;
  pedido = true;
  const supabase = createClient();
  supabase.auth.getSession().then(async ({ data }) => {
    let lista: Pj[] = [];
    if (data.session) {
      // Solo los propios: el DM también puede leer hojas de su sala.
      const { data: filas } = await supabase.from("characters").select(COLUMNAS_PJ)
        .eq("owner_id", data.session.user.id).order("updated_at", { ascending: false });
      lista = (filas ?? []) as unknown as Pj[];
    }
    pjs = { cargado: true, lista };
    oyentes.forEach((f) => f());
  }).catch(() => { pjs = { cargado: true, lista: [] }; oyentes.forEach((f) => f()); });
}
function suscribirPjs(f: () => void) { oyentes.add(f); cargarPjs(); return () => { oyentes.delete(f); }; }

/** Personaje elegido en "Usar a…" (guardado en el dispositivo; avisa a todos los bloques). */
const leerElegido = () => { try { return localStorage.getItem(CLAVE_PJ); } catch { return null; } };
function suscribirElegido(f: () => void) {
  window.addEventListener("dicehall:tutorial-pj", f);
  window.addEventListener("storage", f);
  return () => { window.removeEventListener("dicehall:tutorial-pj", f); window.removeEventListener("storage", f); };
}

export function usePersonajesTutorial() {
  const estado = useSyncExternalStore(suscribirPjs, () => pjs, () => VACIO);
  const elegido = useSyncExternalStore(suscribirElegido, leerElegido, () => null);
  function elegir(id: string) {
    try { localStorage.setItem(CLAVE_PJ, id); } catch { /* nada */ }
    // Todos los bloques "Tu personaje" de la lección cambian a la vez.
    window.dispatchEvent(new Event("dicehall:tutorial-pj"));
  }
  const pj = estado.lista.find((p) => p.id === elegido) ?? estado.lista[0] ?? null;
  return { lista: estado.lista, pj, elegir };
}

/** Texto con los números del personaje del jugador. Sin sesión o sin personajes, no se ve. */
export function BloqueTuPersonaje({ texto }: { texto: (pj: Pj) => string }) {
  const { lista, pj, elegir } = usePersonajesTutorial();
  if (!pj) return null;
  return (
    <div className="leccion-tupj">
      <div className="flex items-center gap-3">
        <Emblema nombre={pj.name} raza={pj.race} colorClave={pj.details?.color} emblema={pj.details?.emblema} tam={44} />
        <div className="min-w-0 flex-1">
          <span className="etiqueta resaltado">Tu personaje</span>
          {lista.length > 1 ? (
            <label className="flex items-center gap-2 text-sm">
              <span className="apagado shrink-0">Usar a</span>
              <select className="campo campo-chico min-w-0 flex-1" value={pj.id} onChange={(e) => elegir(e.target.value)}>
                {lista.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
            </label>
          ) : (
            <div className="font-bold">{pj.name}</div>
          )}
        </div>
      </div>
      <p>{texto(pj)}</p>
    </div>
  );
}
