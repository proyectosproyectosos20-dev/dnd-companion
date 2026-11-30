"use client";

import { useState } from "react";
import Boton from "@/components/Boton";
import Emblema from "@/components/Emblema";
import Opcion from "@/components/Opcion";
import ResultadoDado from "@/components/ResultadoDado";
import type { Pj } from "@/components/hoja/hoja";
import { registrar } from "@/lib/bandeja";
import type { Resultado } from "@/lib/dados";
import { texto as conSigno } from "@/lib/reglas";
import {
  atacar, crearEncuentro, esquivar, tirarIniciativa, turnoGoblin,
  type Combatiente, type Estado, type Paso, type Tirada,
} from "@/lib/tutorial/encuentro";
import { usePersonajesTutorial } from "./BloquesInteractivos";

// Combate de práctica de la Senda: tu héroe contra un goblin, turno a turno.
// Trabaja con una copia del personaje: nunca cambia la hoja real.

let siguienteId = 1;
/** Convierte una tirada del combate en un Resultado para dibujarla con ResultadoDado. */
function aResultado(t: Tirada): Resultado {
  let detalle: string;
  if (t.caras === 20 && t.nat !== null) {
    const bono = t.total - t.nat;
    const resto = bono === 0 ? "" : bono > 0 ? ` + ${bono}` : ` − ${-bono}`;
    detalle = t.modo !== "normal" ? `d20 (${t.dados.join(" y ")}, cuenta ${t.nat})${resto}` : `1d20 (${t.nat})${resto}`;
  } else {
    detalle = `${t.formula}: ${t.dados.length ? t.dados.join(" + ") : t.total}`;
  }
  return { id: Date.now() * 10 + siguienteId++, etiqueta: t.etiqueta, formula: t.formula, total: t.total, detalle, nat: t.nat, caras: t.caras, modo: t.modo, hora: "" };
}

const INTRO = "Un goblin salta de detrás de unas rocas, cimitarra en alto y gritando como loco. ¡Tirad iniciativa!";

/** Tarjeta de un combatiente: emblema, nombre, CA y barra de vida. */
function Ficha({ c, emblema, activo, estado }: { c: Combatiente; emblema: React.ReactNode; activo: boolean; estado?: string }) {
  const pct = c.pgMax > 0 ? Math.round((c.pg / c.pgMax) * 100) : 0;
  const color = pct > 50 ? "var(--teal)" : pct > 25 ? "var(--gold)" : "var(--danger)";
  return (
    <div className={`encuentro-ficha ${activo ? "activa" : ""}`} aria-current={activo ? "true" : undefined}>
      {emblema}
      <div className="min-w-0 text-center">
        <div className="truncate font-bold">{c.nombre}</div>
        <div className="etiqueta">CA {c.ca}</div>
      </div>
      <div className="w-full">
        <div className="barra-vida" role="img" aria-label={`${c.nombre}: vida ${c.pg} de ${c.pgMax}`}>
          <span style={{ width: `${pct}%`, background: color }} />
        </div>
        <div className="numero mt-1 text-center text-sm">{c.pg}/{c.pgMax} PG</div>
      </div>
      {estado && <span className="chip">{estado}</span>}
    </div>
  );
}

export default function Encuentro() {
  const { lista } = usePersonajesTutorial();
  const [elegido, setElegido] = useState<string>("practica");
  const [estado, setEstado] = useState<Estado | null>(null);
  const [pj, setPj] = useState<Pj | null>(null);
  const [ultimo, setUltimo] = useState<{ texto: string; resultados: Resultado[] }>({ texto: INTRO, resultados: [] });
  const [cronica, setCronica] = useState<string[]>([]);

  function empezar() {
    // Copia: el combate nunca toca la hoja de verdad.
    const elegidoPj = elegido === "practica" ? null : lista.find((p) => p.id === elegido) ?? null;
    const copia = elegidoPj ? (structuredClone(elegidoPj) as Pj) : null;
    setPj(copia);
    setEstado(crearEncuentro(copia));
    setUltimo({ texto: INTRO, resultados: [] });
    setCronica([]);
  }

  /** Aplica un paso: nuevo estado, narrador, dados y (para las tiradas del héroe) historial y vibración. */
  function aplicar(p: Paso) {
    const resultados = p.tiradas.map(aResultado);
    resultados.forEach((r, i) => { if (!/goblin/i.test(p.tiradas[i].etiqueta)) registrar(r); });
    setEstado(p.estado);
    setUltimo({ texto: p.texto, resultados });
    setCronica((c) => [p.texto, ...c].slice(0, 12));
  }

  // ----- Elegir héroe -----
  if (!estado) {
    return (
      <div className="encuentro">
        <span className="etiqueta resaltado">Combate de práctica</span>
        <p>Elige con quién quieres luchar. Es una práctica: tu hoja no cambia pase lo que pase.</p>
        <div className="flex flex-col gap-2" role="radiogroup" aria-label="Elige tu héroe">
          {lista.map((p) => (
            <Opcion key={p.id} compacta elegida={elegido === p.id} onElegir={() => setElegido(p.id)}
              icono={<Emblema nombre={p.name} raza={p.race} colorClave={p.details?.color} emblema={p.details?.emblema} tam={36} />}
              titulo={p.name} extra={`CA ${p.armor_class} · ${p.hp_max} PG`} />
          ))}
          <Opcion compacta elegida={elegido === "practica"} onElegir={() => setElegido("practica")}
            icono={<Emblema nombre="Guerrero" colorClave="oro" emblema="ᛏ" tam={36} />}
            titulo="Guerrero de práctica" extra="CA 16 · 12 PG" />
        </div>
        <Boton onClick={empezar}>¡Al combate!</Boton>
      </div>
    );
  }

  const { heroe, goblin, fase, turno, ronda } = estado;
  const emblemaHeroe = pj
    ? <Emblema nombre={pj.name} raza={pj.race} colorClave={pj.details?.color} emblema={pj.details?.emblema} tam={56} />
    : <Emblema nombre="Guerrero" colorClave="oro" emblema="ᛏ" tam={56} />;
  const enCombate = fase === "combate";
  const pista = fase === "iniciativa" ? "Toca «Tirar iniciativa»: la app tira también por el goblin."
    : enCombate && turno === "heroe" ? "Es tu turno: ¿atacas o esquivas?"
    : enCombate ? "Le toca al goblin. Toca el botón para ver qué hace." : "";

  return (
    <div className="encuentro">
      <div className="grid grid-cols-2 gap-3">
        <Ficha c={heroe} emblema={emblemaHeroe} activo={enCombate && turno === "heroe"} estado={estado.esquivando ? "Esquivando" : undefined} />
        <Ficha c={goblin} emblema={<Emblema nombre="Goblin" colorClave="esmeralda" emblema="inicial" tam={56} />}
          activo={enCombate && turno === "goblin"} estado={goblin.escondido ? "Escondido" : undefined} />
      </div>

      <p className="etiqueta text-center">
        {fase === "iniciativa" ? "Antes de empezar" : `Ronda ${ronda} · ${turno === "heroe" ? "tu turno" : "turno del goblin"}`}
      </p>

      <div className="encuentro-narrador" aria-live="polite">
        <span className="runa resaltado" aria-hidden>ᛊ</span>
        <p>{ultimo.texto}</p>
      </div>

      {ultimo.resultados.map((r) => (
        <div key={r.id} className="bandeja-resultado"><ResultadoDado r={r} compacto /></div>
      ))}

      {pista && <p className="apagado text-center text-sm">{pista}</p>}

      {fase === "iniciativa" && <Boton onClick={() => aplicar(tirarIniciativa(estado))}>Tirar iniciativa</Boton>}

      {enCombate && turno === "heroe" && (
        <div className="grid grid-cols-2 gap-3">
          <button type="button" className="encuentro-accion" onClick={() => aplicar(atacar(estado))}>
            <span className="titulo text-xl">Atacar</span>
            <span className="text-sm">{heroe.ataque.nombre} {conSigno(heroe.ataque.bono)}</span>
            <span className="apagado text-xs">Daño {heroe.ataque.dano}</span>
          </button>
          <button type="button" className="encuentro-accion" onClick={() => aplicar(esquivar(estado))}>
            <span className="titulo text-xl">Esquivar</span>
            <span className="text-sm">Te pones a la defensiva</span>
            <span className="apagado text-xs">El goblin ataca con desventaja</span>
          </button>
        </div>
      )}

      {enCombate && turno === "goblin" && (
        <Boton variante="piedra" onClick={() => aplicar(turnoGoblin(estado))}>Ver el turno del goblin</Boton>
      )}

      {!enCombate && fase !== "iniciativa" && (
        <>
          <p className="apagado text-center text-sm">El final del combate (caer y levantarse, o la victoria) llega en el siguiente paso del tutorial.</p>
          <Boton variante="piedra" onClick={() => setEstado(null)}>Empezar de nuevo</Boton>
        </>
      )}

      {cronica.length > 1 && (
        <details className="encuentro-cronica">
          <summary className="toque">Crónica del combate</summary>
          <ol className="flex flex-col gap-1 text-sm">
            {cronica.map((t, i) => <li key={i} className={i === 0 ? "" : "apagado"}>{t}</li>)}
          </ol>
        </details>
      )}
    </div>
  );
}
