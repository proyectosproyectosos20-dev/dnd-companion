"use client";

import { Suspense, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { compartirTirada, dado, tirarFormula } from "@/lib/dados";
import { useAviso } from "@/components/Avisos";
import { ProveedorAyuda } from "@/components/Ayuda";
import Boton from "@/components/Boton";
import Cargando from "@/components/Cargando";
import Emblema from "@/components/Emblema";
import Encabezado from "@/components/Encabezado";
import Pantalla from "@/components/Pantalla";
import { useUsuario } from "@/components/Sesion";
import { COLUMNAS_PJ, type Pj } from "./hoja";
import PestanaPrincipal from "./PestanaPrincipal";
import PestanaCombate from "./PestanaCombate";
import PestanaHistoria from "./PestanaHistoria";
import PestanaConjuros from "./PestanaConjuros";

/** nat = dado natural del d20 (0 si no fue un d20, por ejemplo una tirada de daño). */
type Tirada = { etiqueta: string; total: number; detalle: string; nat: number };
type Modo = "desventaja" | "normal" | "ventaja";
type SalaPj = { campaign_id: string; nombre: string };

const PESTANAS = [
  { clave: "principal", nombre: "Principal", runa: "ᚨ" },
  { clave: "combate", nombre: "Combate", runa: "ᛏ" },
  { clave: "historia", nombre: "Historia", runa: "ᛟ" },
  { clave: "conjuros", nombre: "Conjuros", runa: "ᛉ" },
];

const d20 = () => dado(20);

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
  const [ultima, setUltima] = useState<Tirada | null>(null);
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

  function tirar(etiqueta: string, bono: number) {
    const a = d20();
    const b = modo === "normal" ? null : d20();
    const usado = b === null ? a : modo === "ventaja" ? Math.max(a, b) : Math.min(a, b);
    const dados = b === null ? `d20: ${a}` : `d20: ${a} y ${b}, cuenta ${usado}`;
    const detalle = `${dados} ${bono >= 0 ? "+" : "−"} ${Math.abs(bono)}`;
    const t = { etiqueta, total: usado + bono, detalle, nat: usado };
    setUltima(t);
    if (sala && pj) {
      compartirTirada(supabase, {
        campaign_id: sala, user_id: yo, character_name: pj.name, label: etiqueta,
        detail: modo === "normal" ? detalle : `${detalle} (${modo})`, total: t.total, natural_roll: usado,
      }).then((e) => avisar(e, "error"));
    }
    return usado;
  }

  function tirarDados(etiqueta: string, formula: string, critico = false) {
    const r = tirarFormula(formula, critico);
    if (!r) { avisar(`No entiendo la fórmula "${formula}". Usa algo como 1d8+3.`, "error"); return null; }
    const total = Math.max(0, r.total);
    const nombre = critico ? `${etiqueta} (crítico)` : etiqueta;
    setUltima({ etiqueta: nombre, total, detalle: r.detalle, nat: 0 });
    if (sala && pj) {
      compartirTirada(supabase, {
        campaign_id: sala, user_id: yo, character_name: pj.name, label: nombre,
        detail: r.detalle, total, natural_roll: null,
      }).then((e) => avisar(e, "error"));
    }
    return total;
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
        {ultima ? (
          <div className="flex items-center justify-between gap-3" aria-live="polite">
            <div>
              <div className="etiqueta">{ultima.etiqueta}</div>
              <div className="apagado text-sm">{ultima.detalle}</div>
              {ultima.nat === 20 && <div className="resaltado">¡20 natural!</div>}
              {ultima.nat === 1 && <div className="peligro">Pifia (1 natural)</div>}
            </div>
            <div className={`numero text-5xl ${ultima.nat === 20 ? "resaltado" : ""}`}>{ultima.total}</div>
          </div>
        ) : (
          <p className="apagado text-center">Toca una piedra, salvación o habilidad para tirar el dado</p>
        )}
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
        <div className="seg">
          {(["desventaja", "normal", "ventaja"] as Modo[]).map((m) => (
            <button key={m} type="button" className={modo === m ? "on" : ""} onClick={() => setModo(m)}>{m.toUpperCase()}</button>
          ))}
        </div>
      </div>
    </Pantalla>
  );
}
