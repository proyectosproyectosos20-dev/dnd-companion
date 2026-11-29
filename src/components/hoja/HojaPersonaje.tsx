"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { conBono, tirada, type Modo, type Resultado } from "@/lib/dados";
import { registrar } from "@/lib/bandeja";
import { useAviso } from "@/components/Avisos";
import { ProveedorAyuda } from "@/components/Ayuda";
import BandejaDados, { SelectorModo } from "@/components/BandejaDados";
import Emblema from "@/components/Emblema";
import Encabezado from "@/components/Encabezado";
import Pantalla from "@/components/Pantalla";
import ResultadoDado from "@/components/ResultadoDado";
import type { Pj } from "./hoja";
import PestanaPrincipal from "./PestanaPrincipal";
import PestanaCombate from "./PestanaCombate";
import PestanaHistoria from "./PestanaHistoria";
import PestanaConjuros from "./PestanaConjuros";
import SubidaNivel, { hayNivelPendiente } from "./SubidaNivel";
import Recorrido, { useRecorridoVisto, type PasoRecorrido } from "@/components/Recorrido";

/** Recorrido guiado la primera vez que alguien abre una hoja en este dispositivo. */
const pasosRecorrido = (nombre: string): PasoRecorrido[] => [
  { titulo: "¡Esta es tu hoja!", texto: `Aquí está todo sobre ${nombre}: lo que sabe hacer, su vida, sus armas y su magia. Te enseño lo básico en medio minuto.` },
  { objetivo: "piedras", titulo: "Tus 6 atributos", texto: "Cada piedra es un atributo. El número grande es lo que sumas al dado. Tócala y la app tira 1d20 por ti." },
  { objetivo: "vida", titulo: "Tu vida", texto: "Tus puntos de golpe. Si llegan a 0 caes inconsciente. Tócala para ir a Combate, donde recibes daño o te curas." },
  { objetivo: "pestanas", titulo: "Las 4 pestañas", texto: "Principal (atributos y habilidades), Combate (vida, armas, descansos), Historia (personalidad, equipo, monedas) y Conjuros." },
  { objetivo: "barra", titulo: "Aquí sale el resultado", texto: "Cada tirada aparece abajo. Elige Ventaja o Desventaja antes de tirar si el DM te lo dice. Si estás en una sala, todos ven tus tiradas." },
  { objetivo: "mas-dados", titulo: "Más dados", texto: "Para tirar cualquier otro dado o una fórmula como 2d6+3." },
  { titulo: "Mantén pulsado para aprender", texto: "Si no sabes qué es algo, mantenlo pulsado medio segundo y te lo explica. ¡Ya estás listo para jugar!" },
];

const PESTANAS = [
  { clave: "principal", nombre: "Principal", runa: "ᚨ" },
  { clave: "combate", nombre: "Combate", runa: "ᛏ" },
  { clave: "historia", nombre: "Historia", runa: "ᛟ" },
  { clave: "conjuros", nombre: "Conjuros", runa: "ᛉ" },
];

export type SalaPj = { campaign_id: string; nombre: string };

type Props = {
  pj: Pj;
  /** Guarda cambios del personaje (en Supabase o en el dispositivo). */
  guardar: (campos: Partial<Pj>) => Promise<boolean>;
  volver: { href: string; texto: string };
  /** Enlace a la página de edición (sin él, el emblema no se puede tocar). */
  enlaceEditar?: string;
  /** Salas donde está el personaje y cómo compartir una tirada en una de ellas. */
  salas?: SalaPj[];
  compartir?: (salaId: string, r: Resultado) => void;
  /** Algo que mostrar arriba (por ejemplo el aviso de hoja temporal). */
  aviso?: ReactNode;
  /** Hoja de otra persona (el DM mirando a un jugador): no se guarda nada. */
  soloLectura?: boolean;
};

// La hoja de personaje completa: 4 pestañas, barra de dados, ventaja y bandeja.
// No sabe de dónde vienen los datos: quien la usa decide cómo cargar y guardar.
export default function HojaPersonaje(props: Props) {
  return (
    <ProveedorAyuda>
      <Hoja {...props} />
    </ProveedorAyuda>
  );
}

function Hoja({ pj, guardar: guardarReal, volver, enlaceEditar, salas = [], compartir, aviso, soloLectura }: Props) {
  const avisar = useAviso();
  const guardar = soloLectura
    ? async () => { avisar("Solo lectura: esta hoja es de otro jugador.", "info"); return false; }
    : guardarReal;
  const [pestana, setPestana] = useState("principal");
  const [modo, setModo] = useState<Modo>("normal");
  const [ultima, setUltima] = useState<Resultado | null>(null);
  const [bandeja, setBandeja] = useState(false);
  const [sala, setSala] = useState(salas[0]?.campaign_id ?? "");
  // La guía de subida de nivel se abre sola si el DM subió de nivel al personaje.
  const [verSubida, setVerSubida] = useState(() => !soloLectura && hayNivelPendiente(pj));
  const pendiente = !soloLectura && hayNivelPendiente(pj);
  const recorridoVisto = useRecorridoVisto("hoja");
  const [recorridoCerrado, setRecorridoCerrado] = useState(false);
  const verRecorrido = !soloLectura && !recorridoVisto && !recorridoCerrado && !(pendiente && verSubida) && pestana === "principal";

  /** Muestra la tirada abajo, la guarda en el historial y la comparte en la sala elegida. */
  function anunciar(r: Resultado, yaRegistrada = false) {
    setUltima(r);
    if (!yaRegistrada) registrar(r);
    if (sala && compartir) compartir(sala, r);
  }

  /** d20 + bono con ventaja/desventaja; devuelve el natural usado. */
  function tirar(etiqueta: string, bono: number) {
    const r = tirada(etiqueta, conBono("1d20", bono), { modo })!;
    anunciar(r);
    return r.nat ?? 0;
  }

  /** Fórmula de daño o curación (nunca baja de 0); con crítico dobla los dados. */
  function tirarDados(etiqueta: string, formula: string, critico = false) {
    const r = tirada(critico ? `${etiqueta} (crítico)` : etiqueta, formula, { critico });
    if (!r) { avisar(`No entiendo la fórmula "${formula}". Usa algo como 1d8+3.`, "error"); return null; }
    // En daño no hay "natural" que destacar aunque la fórmula lleve un d20.
    const final = { ...r, total: Math.max(0, r.total), nat: null };
    anunciar(final);
    return final.total;
  }

  function irA(p: string) {
    setPestana(p);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  const props = { pj, guardar, tirar, tirarDados };
  const emblema = <Emblema nombre={pj.name} raza={pj.race} colorClave={pj.details?.color} emblema={pj.details?.emblema} tam={60} />;

  return (
    <Pantalla espacioAbajo>
      <div className="flex items-end gap-3">
        <div className="min-w-0 flex-1">
          <Encabezado volver={volver} titulo={pj.name}
            sobretitulo={`${[pj.race, pj.class].filter(Boolean).join(" · ")} · Nivel ${pj.level}`} />
        </div>
        {enlaceEditar ? (
          <Link href={enlaceEditar} className="flex flex-col items-center gap-1" aria-label="Editar personaje">
            {emblema}
            <span className="etiqueta resaltado">Editar</span>
          </Link>
        ) : emblema}
      </div>

      {aviso}
      {!soloLectura && (
        <Link href="/como-jugar" className="resaltado toque -my-3 self-end text-sm">¿Cómo se juega? ›</Link>
      )}

      {pendiente && !verSubida && (
        <button type="button" className="aviso-nivel" onClick={() => setVerSubida(true)}>
          <span className="runa text-xl" aria-hidden>ᛏ</span>
          <span className="flex-1 text-left">¡Subiste a nivel {pj.level}! Toca para repasar los cambios.</span>
        </button>
      )}

      <nav className="pestanas" role="tablist" aria-label="Secciones de la hoja" data-recorrido="pestanas">
        {PESTANAS.map((p) => (
          <button key={p.clave} type="button" role="tab" id={`tab-${p.clave}`} aria-controls="panel-hoja"
            aria-selected={pestana === p.clave} className={pestana === p.clave ? "on" : ""} onClick={() => irA(p.clave)}>
            <span className="runa" aria-hidden>{p.runa}</span>
            {p.nombre}
          </button>
        ))}
      </nav>

      <div id="panel-hoja" role="tabpanel" aria-labelledby={`tab-${pestana}`} className="flex flex-col gap-5">
        {pestana === "principal" && <PestanaPrincipal {...props} irA={irA} />}
        {pestana === "combate" && <PestanaCombate {...props} />}
        {pestana === "historia" && <PestanaHistoria {...props} />}
        {pestana === "conjuros" && <PestanaConjuros {...props} />}
      </div>

      <div className="barra" data-recorrido="barra">
        <ResultadoDado r={ultima} compacto vacio="Toca una piedra, salvación o habilidad para tirar el dado" />
        {salas.length > 0 && (
          <div className="mt-2 flex items-center gap-2">
            <label htmlFor="ver-en" className="etiqueta">Ver en</label>
            <select id="ver-en" className="campo campo-chico flex-1" value={sala} onChange={(e) => setSala(e.target.value)}>
              <option value="">Solo yo (no compartir)</option>
              {salas.map((s) => <option key={s.campaign_id} value={s.campaign_id}>Sala: {s.nombre}</option>)}
            </select>
            {sala && <Link href={`/salas/${sala}`} className="etiqueta resaltado toque">Ir ›</Link>}
          </div>
        )}
        <div className="flex items-end gap-2">
          <div className="flex-1"><SelectorModo modo={modo} cambiar={setModo} /></div>
          <button type="button" className="mini w-auto! px-3 text-sm! numero" onClick={() => setBandeja(true)} aria-label="Abrir la bandeja de dados" data-recorrido="mas-dados">
            Más dados
          </button>
        </div>
      </div>

      {verRecorrido && <Recorrido clave="hoja" pasos={pasosRecorrido(pj.name)} onTerminar={() => setRecorridoCerrado(true)} />}

      {pendiente && verSubida && (
        <div className="ayuda-fondo" onClick={() => setVerSubida(false)}>
          <div className="hoja-inferior" role="dialog" aria-modal="true" aria-label="Subida de nivel" onClick={(e) => e.stopPropagation()}>
            <SubidaNivel pj={pj} guardar={guardar} onCerrar={() => setVerSubida(false)} />
          </div>
        </div>
      )}

      {bandeja && (
        <div className="ayuda-fondo" onClick={() => setBandeja(false)}>
          <div className="hoja-inferior" role="dialog" aria-modal="true" aria-label="Bandeja de dados" onClick={(e) => e.stopPropagation()}>
            <div className="mb-3 flex items-center justify-between">
              <h2 className="titulo text-2xl">Dados</h2>
              <button type="button" className="mini" aria-label="Cerrar" onClick={() => setBandeja(false)}>×</button>
            </div>
            {/* La bandeja ya guarda en el historial; aquí solo se muestra abajo y se comparte. */}
            <BandejaDados modo={modo} cambiarModo={setModo} onTirada={(r) => anunciar(r, true)} />
            {sala && <p className="apagado mt-3 text-center text-sm">Estas tiradas se comparten en la sala.</p>}
          </div>
        </div>
      )}
    </Pantalla>
  );
}
