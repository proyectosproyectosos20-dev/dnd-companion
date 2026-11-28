"use client";

import { Suspense, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { ATRIBUTOS, HABILIDADES, bonoCompetencia, modificador, texto } from "@/lib/reglas";
import { compartirTirada, dado } from "@/lib/dados";
import { useAviso } from "@/components/Avisos";
import { useUsuario } from "@/components/Sesion";
import Boton from "@/components/Boton";
import Cargando from "@/components/Cargando";
import Emblema from "@/components/Emblema";
import Encabezado from "@/components/Encabezado";
import Pantalla from "@/components/Pantalla";
import Tarjeta from "@/components/Tarjeta";

type Pj = {
  id: string; name: string; race: string; class: string; level: number;
  abilities: Record<string, number>;
  proficiencies: { saves: string[]; skills: string[] };
  hp_max: number; hp_current: number; armor_class: number; speed_m: number;
  details: { color?: string; emblema?: string } | null;
};
type Tirada = { etiqueta: string; total: number; detalle: string; nat: number };
type Modo = "desventaja" | "normal" | "ventaja";
type SalaPj = { campaign_id: string; nombre: string };

const POS = [[125, 0], [233, 62], [233, 187], [125, 250], [17, 187], [17, 62]];
const d20 = () => dado(20);

function Contador({ etiqueta, valor, onCambio }: { etiqueta: string; valor: number; onCambio: (d: number) => void }) {
  return (
    <div className="flex items-center justify-between">
      <span className="etiqueta">{etiqueta}</span>
      <div className="flex items-center gap-3">
        <button className="mini" aria-label={`Bajar ${etiqueta}`} onClick={() => onCambio(-1)}>−</button>
        <span className="numero w-10 text-center text-xl">{valor}</span>
        <button className="mini" aria-label={`Subir ${etiqueta}`} onClick={() => onCambio(1)}>+</button>
      </div>
    </div>
  );
}

function Dato({ etiqueta, valor, onClick }: { etiqueta: string; valor: string | number; onClick?: () => void }) {
  return (
    <Tarjeta onClick={onClick} className="items-center gap-0! p-2.5! text-center!">
      <div className="etiqueta">{etiqueta}</div>
      <div className={`numero text-2xl ${onClick ? "resaltado" : ""}`}>{valor}</div>
    </Tarjeta>
  );
}

export default function Pagina() {
  return (
    <Suspense fallback={<Cargando />}>
      <Hoja />
    </Suspense>
  );
}

function Hoja() {
  const { id } = useParams<{ id: string }>();
  const yo = useUsuario().id;
  const supabase = createClient();
  const avisar = useAviso();
  const [pj, setPj] = useState<Pj | null>(null);
  const [noEncontrado, setNoEncontrado] = useState(false);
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
      const { data, error } = await supabase
        .from("characters")
        .select("id, name, race, class, level, abilities, proficiencies, hp_max, hp_current, armor_class, speed_m, details")
        .eq("id", id)
        .single();
      if (error) setNoEncontrado(true);
      else setPj(data as Pj);
    }
    cargar();
  }, [id]);

  async function guardar(campos: Partial<Pj>) {
    if (!pj) return;
    setPj({ ...pj, ...campos });
    const { error } = await supabase.from("characters").update(campos).eq("id", pj.id);
    if (error) avisar("No se pudo guardar: " + error.message, "error");
  }

  if (noEncontrado) return (
    <Pantalla centrada>
      <p className="resaltado text-center">No se encontró este personaje.</p>
      <Boton href="/personajes" variante="piedra">Volver</Boton>
    </Pantalla>
  );
  if (!pj) return <Cargando />;

  const prof = bonoCompetencia(pj.level);
  const modAttr = (k: string) => modificador(pj.abilities[k] ?? 10);
  const bonoSalv = (k: string) => modAttr(k) + (pj.proficiencies.saves.includes(k) ? prof : 0);
  const bonoHab = (h: { clave: string; attr: string }) => modAttr(h.attr) + (pj.proficiencies.skills.includes(h.clave) ? prof : 0);
  const percepcion = HABILIDADES.find((h) => h.clave === "percepcion")!;

  function tirar(etiqueta: string, bono: number) {
    const a = d20();
    const b = modo === "normal" ? null : d20();
    const usado = b === null ? a : modo === "ventaja" ? Math.max(a, b) : Math.min(a, b);
    const dados = b === null ? `d20: ${a}` : `d20: ${a} y ${b}, cuenta ${usado}`;
    const detalle = `${dados} ${bono >= 0 ? "+" : "−"} ${Math.abs(bono)}`;
    const t = { etiqueta, total: usado + bono, detalle, nat: usado };
    setUltima(t);
    if (sala) {
      compartirTirada(supabase, {
        campaign_id: sala, user_id: yo, character_name: pj!.name, label: etiqueta,
        detail: modo === "normal" ? detalle : `${detalle} (${modo})`, total: t.total, natural_roll: usado,
      }).then((e) => avisar(e, "error"));
    }
  }

  function alternar(tipo: "saves" | "skills", clave: string) {
    const actual = pj!.proficiencies[tipo];
    const nuevo = actual.includes(clave) ? actual.filter((x) => x !== clave) : [...actual, clave];
    guardar({ proficiencies: { ...pj!.proficiencies, [tipo]: nuevo } });
  }

  function cambiarMax(d: number) {
    const max = Math.max(0, pj!.hp_max + d);
    const actual = pj!.hp_current === pj!.hp_max ? max : Math.min(pj!.hp_current, max);
    guardar({ hp_max: max, hp_current: actual });
  }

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

      <div className="relative mx-auto h-[330px] w-[330px] flex-none">
        <div className="vida">
          <span>
            <span className="etiqueta resaltado">Vida</span>
            <b className="numero text-3xl">{pj.hp_current}<small className="apagado text-base"> / {pj.hp_max}</small></b>
          </span>
        </div>
        {ATRIBUTOS.map((a, i) => (
          <button key={a.clave} className={`piedra ${i % 2 ? "pb" : "pa"}`}
            style={{ left: POS[i][0], top: POS[i][1] }}
            aria-label={`Tirar ${a.nombre}`}
            onClick={() => tirar(a.nombre, modAttr(a.clave))}>
            <span>
              <b className="mod">{texto(modAttr(a.clave))}</b>
              <small>{a.corto} · {pj.abilities[a.clave]}</small>
            </span>
          </button>
        ))}
      </div>

      <div className="grid grid-cols-3 gap-2">
        <Dato etiqueta="CA" valor={pj.armor_class} />
        <Dato etiqueta="Iniciativa" valor={texto(modAttr("dex"))} onClick={() => tirar("Iniciativa", modAttr("dex"))} />
        <Dato etiqueta="Competencia" valor={texto(prof)} />
      </div>
      <p className="apagado -mt-2 text-center">
        Percepción pasiva: {10 + bonoHab(percepcion)} · Velocidad: {Number(pj.speed_m).toLocaleString("es")} m
      </p>

      <Tarjeta>
        <Contador etiqueta="Vida actual" valor={pj.hp_current}
          onCambio={(d) => guardar({ hp_current: Math.min(pj.hp_max, Math.max(0, pj.hp_current + d)) })} />
        <Contador etiqueta="Vida máxima" valor={pj.hp_max} onCambio={cambiarMax} />
        <Contador etiqueta="Clase de armadura" valor={pj.armor_class}
          onCambio={(d) => guardar({ armor_class: Math.max(0, pj.armor_class + d) })} />
      </Tarjeta>

      <Tarjeta lista titulo="Salvaciones · toca para tirar">
        {ATRIBUTOS.map((a) => (
          <div key={a.clave} className="fila">
            <button className={`rombo ${pj.proficiencies.saves.includes(a.clave) ? "on" : ""}`}
              aria-label={`Competencia en salvación de ${a.nombre}`} onClick={() => alternar("saves", a.clave)}><i /></button>
            <button className="dado" onClick={() => tirar(`Salvación de ${a.nombre}`, bonoSalv(a.clave))}>
              {a.nombre}<b>{texto(bonoSalv(a.clave))}</b>
            </button>
          </div>
        ))}
      </Tarjeta>

      <Tarjeta lista titulo="Habilidades · el rombo marca competencia">
        {HABILIDADES.map((h) => (
          <div key={h.clave} className="fila">
            <button className={`rombo ${pj.proficiencies.skills.includes(h.clave) ? "on" : ""}`}
              aria-label={`Competencia en ${h.nombre}`} onClick={() => alternar("skills", h.clave)}><i /></button>
            <button className="dado" onClick={() => tirar(h.nombre, bonoHab(h))}>
              {h.nombre}<b>{texto(bonoHab(h))}</b>
            </button>
          </div>
        ))}
      </Tarjeta>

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
          <p className="apagado text-center">Toca un atributo, salvación o habilidad para tirar el dado</p>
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
            <button key={m} className={modo === m ? "on" : ""} onClick={() => setModo(m)}>{m.toUpperCase()}</button>
          ))}
        </div>
      </div>
    </Pantalla>
  );
}
