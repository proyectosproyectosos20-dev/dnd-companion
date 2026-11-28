"use client";

import { Suspense, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { compartirTirada, conBono, tirada, type Modo, type Resultado } from "@/lib/dados";
import { registrar } from "@/lib/bandeja";
import { useAviso } from "@/components/Avisos";
import { ProveedorAyuda } from "@/components/Ayuda";
import BandejaDados, { SelectorModo } from "@/components/BandejaDados";
import Boton from "@/components/Boton";
import Cargando from "@/components/Cargando";
import Emblema from "@/components/Emblema";
import Encabezado from "@/components/Encabezado";
import Pantalla from "@/components/Pantalla";
import ResultadoDado from "@/components/ResultadoDado";
import { useUsuario } from "@/components/Sesion";
import { COLUMNAS_PJ, type Pj } from "./hoja";
import PestanaPrincipal from "./PestanaPrincipal";
import PestanaCombate from "./PestanaCombate";
import PestanaHistoria from "./PestanaHistoria";
import PestanaConjuros from "./PestanaConjuros";

type SalaPj = { campaign_id: string; nombre: string };

const PESTANAS = [
  { clave: "principal", nombre: "Principal", runa: "ᚨ" },
  { clave: "combate", nombre: "Combate", runa: "ᛏ" },
  { clave: "historia", nombre: "Historia", runa: "ᛟ" },
  { clave: "conjuros", nombre: "Conjuros", runa: "ᛉ" },
];

export default function Pagina() {
  return (
    <Suspense fallback={<Cargando />}>
      <ProveedorAyuda>
        <Hoja />
      </ProveedorAyuda>
    </Suspense>
  );
}

function Hoja() {
  const { id } = useParams<{ id: string }>();
  const yo = useUsuario().id;
  const [supabase] = useState(createClient);
  const avisar = useAviso();
  const [pj, setPj] = useState<Pj | null>(null);
  const [noEncontrado, setNoEncontrado] = useState(false);
  const [pestana, setPestana] = useState("principal");
  const [modo, setModo] = useState<Modo>("normal");
  const [ultima, setUltima] = useState<Resultado | null>(null);
  const [bandeja, setBandeja] = useState(false);
  const [salas, setSalas] = useState<SalaPj[]>([]);
  const [sala, setSala] = useState("");

  useEffect(() => {
    async function cargar() {
      const { data: m } = await supabase.from("campaign_members")
        .select("campaign_id, campaigns(name)").eq("user_id", yo).eq("character_id", id);
      const lista = (m ?? []).map((x) => {
        const c = x.campaigns as unknown as { name: string } | { name: string }[] | null;
        return { campaign_id: x.campaign_id as string, nombre: (Array.isArray(c) ? c[0]?.name : c?.name) ?? "Sala" };
      });
      setSalas(lista);
      if (lista.length > 0) setSala(lista[0].campaign_id);
      const { data, error } = await supabase.from("characters").select(COLUMNAS_PJ).eq("id", id).single();
      if (error) setNoEncontrado(true);
      else setPj(data as Pj);
    }
    cargar();
  }, [id, yo, supabase]);

  async function guardar(campos: Partial<Pj>) {
    // Forma funcional: si llegan dos cambios seguidos, el segundo no borra el primero.
    setPj((x) => (x ? { ...x, ...campos } : x));
    const { error } = await supabase.from("characters").update(campos).eq("id", id);
    if (error) avisar("No se pudo guardar: " + error.message, "error");
    return !error;
  }

  /** Muestra la tirada abajo, la guarda en el historial y la comparte en la sala elegida. */
  function anunciar(r: Resultado) {
    setUltima(r);
    registrar(r);
    if (sala && pj) {
      compartirTirada(supabase, {
        campaign_id: sala, user_id: yo, character_name: pj.name, label: r.etiqueta,
        detail: r.modo === "normal" ? r.detalle : `${r.detalle} (${r.modo})`, total: r.total, natural_roll: r.nat,
      }).then((e) => avisar(e, "error"));
    }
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

  if (noEncontrado) return (
    <Pantalla centrada>
      <p className="resaltado text-center">No se encontró este personaje.</p>
      <Boton href="/personajes" variante="piedra">Volver</Boton>
    </Pantalla>
  );
  if (!pj) return <Cargando />;

  const props = { pj, guardar, tirar, tirarDados };

  return (
    <Pantalla espacioAbajo>
      <div className="flex items-end gap-3">
        <div className="min-w-0 flex-1">
          <Encabezado
            volver={{ href: "/personajes", texto: "Mis personajes" }}
            sobretitulo={`${[pj.race, pj.class].filter(Boolean).join(" · ")} · Nivel ${pj.level}`}
            titulo={pj.name}
          />
        </div>
        <Link href={`/personajes/${pj.id}/editar`} className="flex flex-col items-center gap-1" aria-label="Editar personaje">
          <Emblema nombre={pj.name} colorClave={pj.details?.color} emblema={pj.details?.emblema} tam={60} />
          <span className="etiqueta resaltado">Editar</span>
        </Link>
      </div>

      <nav className="pestanas" role="tablist" aria-label="Secciones de la hoja">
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

      <div className="barra">
        <ResultadoDado r={ultima} compacto vacio="Toca una piedra, salvación o habilidad para tirar el dado" />
        {salas.length > 0 && (
          <div className="mt-2 flex items-center gap-2">
            <label htmlFor="ver-en" className="etiqueta">Ver en</label>
            <select id="ver-en" className="campo campo-chico flex-1" value={sala} onChange={(e) => setSala(e.target.value)}>
              <option value="">Solo yo (no compartir)</option>
              {salas.map((s) => <option key={s.campaign_id} value={s.campaign_id}>Sala: {s.nombre}</option>)}
            </select>
            {sala && <Link href={`/salas/${sala}`} className="etiqueta resaltado">Ir ›</Link>}
          </div>
        )}
        <div className="flex items-end gap-2">
          <div className="flex-1"><SelectorModo modo={modo} cambiar={setModo} /></div>
          <button type="button" className="mini w-auto! px-3 text-sm! numero" onClick={() => setBandeja(true)} aria-label="Abrir la bandeja de dados">
            Más dados
          </button>
        </div>
      </div>

      {bandeja && (
        <div className="ayuda-fondo" onClick={() => setBandeja(false)}>
          <div className="hoja-inferior" role="dialog" aria-modal="true" aria-label="Bandeja de dados" onClick={(e) => e.stopPropagation()}>
            <div className="mb-3 flex items-center justify-between">
              <h2 className="titulo text-2xl">Dados</h2>
              <button type="button" className="mini" aria-label="Cerrar" onClick={() => setBandeja(false)}>×</button>
            </div>
            <BandejaDados modo={modo} cambiarModo={setModo} onTirada={(r) => {
              // La bandeja ya lo guarda en el historial; aquí solo se muestra abajo y se comparte.
              setUltima(r);
              if (sala) compartirTirada(supabase, {
                campaign_id: sala, user_id: yo, character_name: pj.name, label: r.etiqueta,
                detail: r.modo === "normal" ? r.detalle : `${r.detalle} (${r.modo})`, total: r.total, natural_roll: r.nat,
              }).then((e) => avisar(e, "error"));
            }} />
            {sala && <p className="apagado mt-3 text-center text-sm">Estas tiradas se comparten en la sala.</p>}
          </div>
        </div>
      )}
    </Pantalla>
  );
}
