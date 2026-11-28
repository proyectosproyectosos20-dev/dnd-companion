"use client";

import { useState } from "react";
import { cuantosConjuros, espacios } from "@/lib/conjuros";
import { tirada, type Resultado } from "@/lib/dados";
import { registrar } from "@/lib/bandeja";
import { nivelesMejora, novedadesClase } from "@/lib/niveles";
import {
  ATRIBUTOS, bonoCompetencia, clase as buscarClase, modificador, texto, vidaPromedioPorNivel, type ClaveAtributo,
} from "@/lib/reglas";
import Boton from "@/components/Boton";
import ResultadoDado from "@/components/ResultadoDado";
import type { Pj } from "./hoja";

type Props = { pj: Pj; guardar: (c: Partial<Pj>) => Promise<boolean>; onCerrar: () => void };

/** Último nivel que el jugador ya repasó (los personajes antiguos cuentan como nivel 1). */
export const nivelVisto = (pj: Pj) => Number(pj.details?.nivel_visto ?? 1);
export const hayNivelPendiente = (pj: Pj) => pj.level > nivelVisto(pj);

// Guía de subida de nivel: un nivel cada vez. Se monta con key = nivel para empezar limpia en cada uno.
export default function SubidaNivel({ pj, guardar, onCerrar }: Props) {
  const nivel = nivelVisto(pj) + 1;
  return <PasoNivel key={nivel} pj={pj} nivel={nivel} guardar={guardar} onCerrar={onCerrar} />;
}

function PasoNivel({ pj, nivel, guardar, onCerrar }: Props & { nivel: number }) {
  const c = buscarClase(pj.class);
  const dado = c?.dadoGolpe ?? 8;
  const con = modificador(pj.abilities.con ?? 10);
  const enano = pj.details?.subraza === "enano_colinas" ? 1 : 0;
  const promedio = (c ? vidaPromedioPorNivel(c) : 5) + con + enano;
  const [vida, setVida] = useState<{ valor: number; tirada?: Resultado } | null>(null);
  const [tipoMejora, setTipoMejora] = useState<"uno" | "dos">("uno");
  const [mejoraA, setMejoraA] = useState<ClaveAtributo | "">("");
  const [mejoraB, setMejoraB] = useState<ClaveAtributo | "">("");
  const [guardando, setGuardando] = useState(false);

  const tieneMejora = c ? nivelesMejora(c).includes(nivel) : false;
  const mejoraLista = !tieneMejora || (tipoMejora === "uno" ? !!mejoraA : !!mejoraA && !!mejoraB && mejoraA !== mejoraB);
  const profAntes = bonoCompetencia(nivel - 1), profAhora = bonoCompetencia(nivel);
  const novedades = c ? novedadesClase(c, nivel) : [];
  const pendientes = pj.level - nivel; // niveles que quedan después de este

  // Conjuros: espacios y cantidades que cambian.
  const cambiosMagia: string[] = [];
  if (c?.conjuros) {
    const antes = espacios(c, nivel - 1), ahora = espacios(c, nivel);
    for (const [n, cant] of Object.entries(ahora)) {
      const previo = antes[Number(n)] ?? 0;
      if (cant > previo) cambiosMagia.push(`Espacios de nivel ${n}: ${previo} → ${cant}`);
    }
    const modAttr = modificador(pj.abilities[c.conjuros.atributo] ?? 10);
    const qa = cuantosConjuros(c, nivel - 1, modAttr), qn = cuantosConjuros(c, nivel, modAttr);
    if (qn.trucos > qa.trucos) cambiosMagia.push(`Aprendes ${qn.trucos - qa.trucos} truco(s) nuevo(s).`);
    if (qn.prepara) cambiosMagia.push(`Puedes preparar hasta ${qn.cantidad} conjuros cada día.`);
    else if (qn.cantidad > qa.cantidad) cambiosMagia.push(`Aprendes ${qn.cantidad - qa.cantidad} conjuro(s) nuevo(s).`);
  }

  function tirarVida() {
    const formula = `1d${dado}${con + enano === 0 ? "" : con + enano > 0 ? `+${con + enano}` : con + enano}`;
    const r = tirada(`Vida de nivel ${nivel}`, formula)!;
    registrar(r);
    setVida({ valor: Math.max(1, r.total), tirada: r });
  }

  async function terminar() {
    if (!vida || !mejoraLista) return;
    setGuardando(true);
    const abilities = { ...pj.abilities };
    if (tieneMejora && mejoraA) {
      if (tipoMejora === "uno") abilities[mejoraA] = Math.min(20, (abilities[mejoraA] ?? 10) + 2);
      else if (mejoraB) {
        abilities[mejoraA] = Math.min(20, (abilities[mejoraA] ?? 10) + 1);
        abilities[mejoraB] = Math.min(20, (abilities[mejoraB] ?? 10) + 1);
      }
    }
    const ok = await guardar({
      hp_max: pj.hp_max + vida.valor,
      hp_current: pj.hp_current + vida.valor,
      abilities,
      details: { ...(pj.details ?? {}), nivel_visto: nivel },
    });
    setGuardando(false);
    if (ok && pendientes === 0) onCerrar();
  }

  const opcionesAttr = ATRIBUTOS.filter((a) => (pj.abilities[a.clave] ?? 10) < 20);

  return (
    <div className="flex flex-col gap-4">
      <div className="text-center">
        <div className="runas-adorno" aria-hidden>ᛏ ᛟ ᛏ</div>
        <h2 className="titulo text-3xl">¡Nivel {nivel}!</h2>
        <p className="apagado text-sm">
          {pj.name} sube de nivel. Repasa estos pasos{pendientes > 0 ? ` (después siguen ${pendientes} nivel(es) más)` : ""}.
        </p>
      </div>

      {/* 1. Vida */}
      <section className="flex flex-col gap-2">
        <h3 className="etiqueta">1 · Puntos de golpe</h3>
        <p className="text-sm">
          Ganas vida: tira tu dado de golpe (d{dado}) o toma el promedio, y suma tu Constitución ({texto(con)})
          {enano ? " y +1 por ser enano de las colinas" : ""}.
        </p>
        {!vida ? (
          <div className="grid grid-cols-2 gap-2">
            <Boton variante="piedra" className="text-xs!" onClick={tirarVida}>Tirar d{dado}</Boton>
            <Boton variante="oro" className="text-xs!" onClick={() => setVida({ valor: Math.max(1, promedio) })}>
              Promedio: {Math.max(1, promedio)}
            </Boton>
          </div>
        ) : (
          <div className="bandeja-resultado">
            {vida.tirada ? <ResultadoDado r={{ ...vida.tirada, total: vida.valor }} compacto /> : (
              <p className="py-2 text-center">Tomas el promedio: <b className="numero text-2xl">+{vida.valor}</b></p>
            )}
            <p className="apagado text-center text-sm">Vida máxima: {pj.hp_max} → <b className="resaltado">{pj.hp_max + vida.valor}</b></p>
          </div>
        )}
        <p className="apagado text-xs">Consejo: el promedio es más seguro; tirar puede dar más o menos.</p>
      </section>

      {/* 2. Competencia */}
      <section className="flex flex-col gap-1">
        <h3 className="etiqueta">2 · Bono de competencia</h3>
        {profAhora > profAntes
          ? <p className="text-sm">¡Sube de <b>{texto(profAntes)}</b> a <b className="resaltado">{texto(profAhora)}</b>! Tus habilidades, salvaciones y ataques competentes mejoran solos.</p>
          : <p className="apagado text-sm">Sigue en {texto(profAhora)} (sube en los niveles 5, 9, 13 y 17).</p>}
      </section>

      {/* 3. Mejora de característica */}
      {tieneMejora && (
        <section className="flex flex-col gap-2">
          <h3 className="etiqueta">3 · Mejora de característica</h3>
          <p className="text-sm">Sube <b>un atributo +2</b> o <b>dos atributos +1</b> (máximo 20). Si tu DM usa dotes, puedes elegir una en su lugar.</p>
          <div className="seg mt-0!" role="radiogroup" aria-label="Tipo de mejora">
            <button type="button" role="radio" aria-checked={tipoMejora === "uno"} className={tipoMejora === "uno" ? "on" : ""} onClick={() => setTipoMejora("uno")}>+2 A UNO</button>
            <button type="button" role="radio" aria-checked={tipoMejora === "dos"} className={tipoMejora === "dos" ? "on" : ""} onClick={() => setTipoMejora("dos")}>+1 A DOS</button>
          </div>
          <div className={`grid gap-2 ${tipoMejora === "dos" ? "grid-cols-2" : ""}`}>
            <select className="campo campo-chico" aria-label="Primer atributo" value={mejoraA} onChange={(e) => setMejoraA(e.target.value as ClaveAtributo)}>
              <option value="">Elige…</option>
              {opcionesAttr.map((a) => <option key={a.clave} value={a.clave}>{a.nombre} ({pj.abilities[a.clave]})</option>)}
            </select>
            {tipoMejora === "dos" && (
              <select className="campo campo-chico" aria-label="Segundo atributo" value={mejoraB} onChange={(e) => setMejoraB(e.target.value as ClaveAtributo)}>
                <option value="">Elige…</option>
                {opcionesAttr.filter((a) => a.clave !== mejoraA).map((a) => <option key={a.clave} value={a.clave}>{a.nombre} ({pj.abilities[a.clave]})</option>)}
              </select>
            )}
          </div>
        </section>
      )}

      {/* 4. Novedades */}
      {(novedades.length > 0 || cambiosMagia.length > 0) && (
        <section className="flex flex-col gap-1">
          <h3 className="etiqueta">{tieneMejora ? "4" : "3"} · Novedades de {c?.nombre}</h3>
          <ul className="flex list-none flex-col gap-1.5 p-0 text-sm">
            {novedades.map((n) => <li key={n}>✦ {n}</li>)}
            {cambiosMagia.map((n) => <li key={n} className="resaltado"><span className="runa" aria-hidden>ᛉ</span> {n}</li>)}
          </ul>
          {cambiosMagia.length > 0 && <p className="apagado text-xs">Añade tus conjuros nuevos en la pestaña Conjuros.</p>}
        </section>
      )}

      {!vida && <p className="peligro text-center text-sm">Primero elige cómo ganas vida.</p>}
      {vida && !mejoraLista && <p className="peligro text-center text-sm">Elige qué atributo{tipoMejora === "dos" ? "s" : ""} mejorar.</p>}
      <Boton onClick={terminar} disabled={!vida || !mejoraLista} cargando={guardando}>
        {pendientes > 0 ? `Listo, siguiente nivel` : "¡Listo!"}
      </Boton>
      <Boton variante="magia" onClick={onCerrar}>Más tarde</Boton>
    </div>
  );
}
