"use client";

import { useState } from "react";
import Boton from "@/components/Boton";
import Emblema from "@/components/Emblema";
import MarcoRaza from "@/components/MarcoRaza";
import Opcion from "@/components/Opcion";
import ResultadoDado from "@/components/ResultadoDado";
import type { Pj } from "@/components/hoja/hoja";
import { registrar } from "@/lib/bandeja";
import { dado, type Resultado } from "@/lib/dados";
import { selloDeRaza } from "@/lib/razas/sellos";
import { texto as conSigno } from "@/lib/reglas";
import {
  atacar, crearEncuentro, esquivar, levantar, salvacionMuerte, tirarIniciativa, turnoEnemigo,
  type Combatiente, type Estado, type Paso, type Tirada, type Tirador,
} from "@/lib/tutorial/encuentro";
import { useProgresoTutorial } from "@/lib/tutorial/progreso";
import { usePersonajesTutorial } from "./BloquesInteractivos";

// Combate de práctica de la Senda: tu héroe contra un orco del SRD 5.1, turno a turno.
// Trabaja con una copia del personaje: nunca cambia la hoja real. En la práctica nadie muere.

/**
 * Dados fijados SOLO en las pruebas automáticas: `npm run pruebas` compila con
 * NEXT_PUBLIC_DADOS_PRUEBA=1 y la prueba pone window.__dadosPrueba = [15, 2, …]. En la app
 * publicada (Vercel compila sin esa variable) esta rama se elimina al compilar.
 */
function tiradorDePrueba(): Tirador | undefined {
  if (process.env.NEXT_PUBLIC_DADOS_PRUEBA !== "1") return undefined;
  const w = window as unknown as { __dadosPrueba?: number[] };
  return (caras) => {
    const v = w.__dadosPrueba?.shift();
    return v && v >= 1 && v <= caras ? v : dado(caras);
  };
}

let siguienteId = 1;
/** Convierte una tirada del combate en un Resultado para dibujarla con ResultadoDado. */
function aResultado(t: Tirada): Resultado {
  let detalle: string;
  if (t.caras === 20 && t.nat !== null) {
    const bono = t.total - t.nat;
    const resto = bono === 0 ? "" : bono > 0 ? ` + ${bono}` : ` − ${-bono}`;
    detalle = t.modo !== "normal" ? `d20 (${t.dados.join(" y ")}, cuenta ${t.nat})${resto}` : `1d20 (${t.nat})${resto}`;
  } else {
    // Daño: los dados que salieron y, aparte, lo que se suma fijo ("1d12+3 → 11 + 3").
    const suma = t.dados.reduce((x, y) => x + y, 0);
    const fijo = t.total - suma;
    detalle = `${t.formula} → ${t.dados.length ? t.dados.join(" + ") : ""}${fijo > 0 ? `${t.dados.length ? " + " : ""}${fijo}` : ""}`;
  }
  return { id: Date.now() * 10 + siguienteId++, etiqueta: t.etiqueta, formula: t.formula, total: t.total, detalle, nat: t.nat, caras: t.caras, modo: t.modo, hora: "" };
}

const INTRO = "Un orco enorme sale de entre los árboles, gran hacha en mano y gruñendo. ¡Tirad iniciativa!";

/** Tarjeta de un combatiente: emblema, nombre, CA y barra de vida. */
function Ficha({ c, emblema, activo, estado }: { c: Combatiente; emblema: React.ReactNode; activo: boolean; estado?: string }) {
  const pct = c.pgMax > 0 ? Math.round((c.pg / c.pgMax) * 100) : 0;
  const color = pct > 50 ? "var(--teal)" : pct > 25 ? "var(--gold)" : "var(--danger)";
  return (
    <div className={`encuentro-ficha ${activo ? "activa" : ""}`} aria-current={activo ? "true" : undefined}>
      {emblema}
      <div className="min-w-0 max-w-full text-center">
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

/** Casillas de salvaciones contra muerte (3 éxitos y 3 fallos). */
function Casillas({ exitos, fallos }: { exitos: number; fallos: number }) {
  const fila = (n: number, clase: string, nombre: string) => (
    <div className="flex items-center gap-2">
      <span className="etiqueta w-16">{nombre}</span>
      <span className="flex gap-3">{[0, 1, 2].map((i) => <span key={i} className={`encuentro-casilla ${i < n ? clase : ""}`} aria-hidden />)}</span>
    </div>
  );
  return (
    <div className="flex flex-col items-center gap-3 py-1" role="img" aria-label={`Salvaciones contra muerte: ${exitos} éxitos y ${fallos} fallos`}>
      {fila(exitos, "exito", "Éxitos")}
      {fila(fallos, "fallo", "Fallos")}
    </div>
  );
}

export default function Encuentro({ leccionId }: { leccionId?: string }) {
  const { lista } = usePersonajesTutorial();
  const { progreso, marcarHecha } = useProgresoTutorial();
  const [elegido, setElegido] = useState<string>("practica");
  const [estado, setEstado] = useState<Estado | null>(null);
  const [pj, setPj] = useState<Pj | null>(null);
  const [ultimo, setUltimo] = useState<{ texto: string; resultados: Resultado[] }>({ texto: INTRO, resultados: [] });
  const [cronica, setCronica] = useState<string[]>([]);
  const [completaAhora, setCompletaAhora] = useState(false);

  function empezar(con: string = elegido) {
    // Copia: el combate nunca toca la hoja de verdad.
    const elegidoPj = con === "practica" ? null : lista.find((p) => p.id === con) ?? null;
    const copia = elegidoPj ? (structuredClone(elegidoPj) as Pj) : null;
    setPj(copia);
    setEstado(crearEncuentro(copia));
    setUltimo({ texto: INTRO, resultados: [] });
    setCronica([]);
  }

  /** Aplica un paso: estado, narrador, dados y (para las tiradas del héroe) historial y vibración. */
  function aplicar(p: Paso) {
    const resultados = p.tiradas.map(aResultado);
    resultados.forEach((r, i) => { if (p.tiradas[i].de === "heroe") registrar(r); });
    setEstado(p.estado);
    setUltimo({ texto: p.texto, resultados });
    setCronica((c) => [p.texto, ...c].slice(0, 15));
    if (p.estado.fase === "victoria" && leccionId) {
      // La lección del combate queda hecha; si era la última que faltaba, la Senda queda completada.
      marcarHecha(leccionId);
      setCompletaAhora(true);
    }
  }

  const emblemaPj = (tam: number) => pj
    ? <Emblema nombre={pj.name} raza={pj.race} colorClave={pj.details?.color} emblema={pj.details?.emblema} tam={tam} />
    : <Emblema nombre="Guerrero" colorClave="oro" emblema="ᛏ" tam={tam} />;

  // ----- Elegir héroe -----
  if (!estado) {
    return (
      <div className="encuentro">
        <span className="etiqueta resaltado">Combate de práctica</span>
        <p>Elige con quién quieres luchar contra el orco. Es una práctica: tu hoja no cambia pase lo que pase, y nadie muere.</p>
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
        <Boton onClick={() => empezar()}>¡Al combate!</Boton>
      </div>
    );
  }

  const { heroe, enemigo, fase, turno, ronda, muerte } = estado;

  // ----- Victoria -----
  if (fase === "victoria") {
    const senda = completaAhora && progreso.estado === "completado";
    const sello = pj && selloDeRaza(pj.race);
    return (
      <div className="encuentro encuentro-victoria" aria-live="polite">
        <div className="flex justify-center">
          {sello ? <MarcoRaza raza={pj!.race} tam={170} /> : <MarcoRaza raza={null} tam={170}>{emblemaPj(90)}</MarcoRaza>}
        </div>
        <h2 className="titulo text-center text-3xl">¡Victoria!</h2>
        <p className="text-center">{ultimo.texto}</p>
        {senda ? (
          <p className="resaltado text-center text-lg font-bold">Has completado la Senda del Aventurero. ¡Ya sabes lo básico para jugar!</p>
        ) : (
          <p className="apagado text-center">
            {heroe.nombre} ha vencido al orco.
            {progreso.estado !== "completado" && " Si te queda alguna lección por hacer, termínala para completar la Senda."}
          </p>
        )}
        <Boton href="/aprender">Volver a la Senda</Boton>
        <Boton href="/personajes" variante="piedra">Ir a mis personajes</Boton>
        <Boton variante="piedra" onClick={() => empezar()}>Repetir combate</Boton>
      </div>
    );
  }

  const enCombate = fase === "combate";
  const caido = fase === "caido";
  const pista = fase === "iniciativa" ? "Toca «Tirar iniciativa»: la app tira también por el orco."
    : enCombate && turno === "heroe" ? "Es tu turno: ¿atacas o esquivas?"
    : enCombate ? "Le toca al orco. Toca el botón para ver qué hace."
    : caido && turno === "heroe" ? "Estás a 0 PG: al empezar tu turno tiras una salvación contra muerte (10 o más es éxito)."
    : caido ? "Mientras estás inconsciente, el orco tiene su turno."
    : "";

  return (
    <div className="encuentro">
      <div className="grid grid-cols-2 gap-3">
        <Ficha c={heroe} emblema={emblemaPj(56)} activo={(enCombate || caido) && turno === "heroe"}
          estado={caido || fase === "rescate" ? "Inconsciente" : estado.esquivando ? "Esquivando" : undefined} />
        <Ficha c={enemigo} emblema={<Emblema nombre="Orco" colorClave="rubi" emblema="inicial" tam={56} />}
          activo={(enCombate || caido) && turno === "enemigo"} />
      </div>

      <p className="etiqueta text-center">
        {fase === "iniciativa" ? "Antes de empezar" : `Ronda ${ronda} · ${turno === "heroe" ? "tu turno" : "turno del orco"}`}
      </p>

      <div className="encuentro-narrador" aria-live="polite">
        <span className="runa resaltado" aria-hidden>ᛊ</span>
        <p>{ultimo.texto}</p>
      </div>

      {ultimo.resultados.map((r) => (
        <div key={r.id} className="bandeja-resultado"><ResultadoDado r={r} compacto /></div>
      ))}

      {(caido || fase === "rescate") && <Casillas exitos={muerte.exitos} fallos={muerte.fallos} />}

      {pista && <p className="apagado text-center text-sm">{pista}</p>}

      {fase === "iniciativa" && <Boton onClick={() => aplicar(tirarIniciativa(estado, tiradorDePrueba()))}>Tirar iniciativa</Boton>}

      {enCombate && turno === "heroe" && (
        <div className="grid grid-cols-2 gap-3">
          <button type="button" className="encuentro-accion" onClick={() => aplicar(atacar(estado, tiradorDePrueba()))}>
            <span className="titulo text-xl">Atacar</span>
            <span className="text-sm">{heroe.ataque.nombre} {conSigno(heroe.ataque.bono)}</span>
            <span className="apagado text-xs">Daño {heroe.ataque.dano}</span>
          </button>
          <button type="button" className="encuentro-accion" onClick={() => aplicar(esquivar(estado))}>
            <span className="titulo text-xl">Esquivar</span>
            <span className="text-sm">Te pones a la defensiva</span>
            <span className="apagado text-xs">El orco ataca con desventaja</span>
          </button>
        </div>
      )}

      {(enCombate || caido) && turno === "enemigo" && (
        <Boton variante="piedra" onClick={() => aplicar(turnoEnemigo(estado, tiradorDePrueba()))}>Ver el turno del orco</Boton>
      )}

      {caido && turno === "heroe" && (
        <Boton onClick={() => aplicar(salvacionMuerte(estado, tiradorDePrueba()))}>Tirar salvación contra muerte</Boton>
      )}

      {fase === "rescate" && (
        <>
          <p className="text-center text-sm">En la práctica nadie muere. Alguien viene corriendo a ayudarte…</p>
          <Boton onClick={() => aplicar(levantar(estado))}>¡Que llegue la clériga!</Boton>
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

      <button type="button" className="apagado toque self-center text-sm" onClick={() => empezar()}>
        Repetir combate
      </button>
    </div>
  );
}
