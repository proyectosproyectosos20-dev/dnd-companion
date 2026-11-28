"use client";

import { Suspense, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { ATRIBUTOS, HABILIDADES, bonoCompetencia, modificador, texto } from "@/lib/reglas";
import { compartirTirada, dado } from "@/lib/dados";

type Pj = {
  id: string; name: string; race: string; class: string; level: number;
  abilities: Record<string, number>;
  proficiencies: { saves: string[]; skills: string[] };
  hp_max: number; hp_current: number; armor_class: number; speed_m: number;
};
type Tirada = { etiqueta: string; total: number; detalle: string; nat: number };
type Modo = "desventaja" | "normal" | "ventaja";

const POS = [[125, 0], [233, 62], [233, 187], [125, 250], [17, 187], [17, 62]];

const d20 = () => dado(20);
type SalaPj = { campaign_id: string; nombre: string };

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

export default function Pagina() {
  return (
    <Suspense fallback={<main className="flex min-h-screen items-center justify-center"><p style={{ color: "var(--muted)" }}>Cargando...</p></main>}>
      <Hoja />
    </Suspense>
  );
}

function Hoja() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const supabase = createClient();
  const [pj, setPj] = useState<Pj | null>(null);
  const [error, setError] = useState("");
  const [modo, setModo] = useState<Modo>("normal");
  const [ultima, setUltima] = useState<Tirada | null>(null);
  const [yo, setYo] = useState("");
  const [salas, setSalas] = useState<SalaPj[]>([]);
  const [sala, setSala] = useState("");

  useEffect(() => {
    async function cargar() {
      const { data: u } = await supabase.auth.getUser();
      if (!u.user) { router.push("/login"); return; }
      setYo(u.user.id);
      const { data: m } = await supabase.from("campaign_members")
        .select("campaign_id, campaigns(name)").eq("user_id", u.user.id).eq("character_id", id);
      const lista = (m ?? []).map((x) => {
        const c = x.campaigns as unknown as { name: string } | { name: string }[] | null;
        return { campaign_id: x.campaign_id as string, nombre: (Array.isArray(c) ? c[0]?.name : c?.name) ?? "Sala" };
      });
      setSalas(lista);
      if (lista.length > 0) setSala(lista[0].campaign_id);
      const { data, error } = await supabase
        .from("characters")
        .select("id, name, race, class, level, abilities, proficiencies, hp_max, hp_current, armor_class, speed_m")
        .eq("id", id)
        .single();
      if (error) setError("No se encontró este personaje.");
      else setPj(data as Pj);
    }
    cargar();
  }, [id]);

  async function guardar(campos: Partial<Pj>) {
    if (!pj) return;
    setPj({ ...pj, ...campos });
    const { error } = await supabase.from("characters").update(campos).eq("id", pj.id);
    if (error) setError("No se pudo guardar: " + error.message);
  }

  if (error && !pj) return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-4 px-8">
      <p style={{ color: "var(--teal)" }}>{error}</p>
      <Link href="/personajes" className="btn btn-piedra max-w-sm">Volver</Link>
    </main>
  );
  if (!pj) return <main className="flex min-h-screen items-center justify-center"><p style={{ color: "var(--muted)" }}>Cargando...</p></main>;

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
      }).then((e) => setError(e));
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
    <main className="mx-auto flex min-h-screen w-full max-w-sm flex-col gap-5 px-5 pb-72 pt-8">
      <div>
        <Link href="/personajes" style={{ color: "var(--muted)" }}>← Mis personajes</Link>
        <div className="etiqueta mt-3">{[pj.race, pj.class].filter(Boolean).join(" · ")} · Nivel {pj.level}</div>
        <h1 className="titulo text-3xl">{pj.name}</h1>
      </div>

      <div className="relative mx-auto h-[330px] w-[330px] flex-none">
        <div className="vida">
          <span>
            <i className="etiqueta" style={{ color: "var(--teal)", fontStyle: "normal" }}>Vida</i>
            <b className="numero text-3xl">{pj.hp_current}<small className="text-base" style={{ color: "var(--muted)" }}> / {pj.hp_max}</small></b>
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
        <div className="tarjeta text-center" style={{ padding: 10 }}>
          <div className="etiqueta">CA</div><div className="numero text-2xl">{pj.armor_class}</div>
        </div>
        <button className="tarjeta text-center" style={{ padding: 10 }} onClick={() => tirar("Iniciativa", modAttr("dex"))}>
          <div className="etiqueta">Iniciativa</div>
          <div className="numero text-2xl" style={{ color: "var(--teal)" }}>{texto(modAttr("dex"))}</div>
        </button>
        <div className="tarjeta text-center" style={{ padding: 10 }}>
          <div className="etiqueta">Competencia</div><div className="numero text-2xl">{texto(prof)}</div>
        </div>
      </div>
      <p className="-mt-2 text-center" style={{ color: "var(--muted)" }}>
        Percepción pasiva: {10 + bonoHab(percepcion)} · Velocidad: {pj.speed_m} m
      </p>

      <div className="tarjeta flex flex-col gap-3">
        <Contador etiqueta="Vida actual" valor={pj.hp_current}
          onCambio={(d) => guardar({ hp_current: Math.min(pj.hp_max, Math.max(0, pj.hp_current + d)) })} />
        <Contador etiqueta="Vida máxima" valor={pj.hp_max} onCambio={cambiarMax} />
        <Contador etiqueta="Clase de armadura" valor={pj.armor_class}
          onCambio={(d) => guardar({ armor_class: Math.max(0, pj.armor_class + d) })} />
      </div>

      <div className="tarjeta" style={{ padding: 0 }}>
        <div className="etiqueta" style={{ padding: "12px 18px 8px" }}>Salvaciones · toca para tirar</div>
        {ATRIBUTOS.map((a) => (
          <div key={a.clave} className="fila">
            <button className={`rombo ${pj.proficiencies.saves.includes(a.clave) ? "on" : ""}`}
              aria-label={`Competencia en salvación de ${a.nombre}`} onClick={() => alternar("saves", a.clave)}><i /></button>
            <button className="dado" onClick={() => tirar(`Salvación de ${a.nombre}`, bonoSalv(a.clave))}>
              {a.nombre}<b>{texto(bonoSalv(a.clave))}</b>
            </button>
          </div>
        ))}
      </div>

      <div className="tarjeta" style={{ padding: 0 }}>
        <div className="etiqueta" style={{ padding: "12px 18px 8px" }}>Habilidades · el rombo marca competencia</div>
        {HABILIDADES.map((h) => (
          <div key={h.clave} className="fila">
            <button className={`rombo ${pj.proficiencies.skills.includes(h.clave) ? "on" : ""}`}
              aria-label={`Competencia en ${h.nombre}`} onClick={() => alternar("skills", h.clave)}><i /></button>
            <button className="dado" onClick={() => tirar(h.nombre, bonoHab(h))}>
              {h.nombre}<b>{texto(bonoHab(h))}</b>
            </button>
          </div>
        ))}
      </div>

      {error && <p className="text-center" style={{ color: "var(--teal)" }}>{error}</p>}

      <div className="barra">
        {ultima ? (
          <div className="flex items-center justify-between gap-3">
            <div>
              <div className="etiqueta">{ultima.etiqueta}</div>
              <div className="text-sm" style={{ color: "var(--muted)" }}>{ultima.detalle}</div>
              {ultima.nat === 20 && <div style={{ color: "var(--teal)" }}>¡20 natural!</div>}
              {ultima.nat === 1 && <div style={{ color: "#e58a8a" }}>Pifia (1 natural)</div>}
            </div>
            <div className="numero text-5xl" style={{ color: ultima.nat === 20 ? "var(--teal)" : "var(--text)" }}>{ultima.total}</div>
          </div>
        ) : (
          <p className="text-center" style={{ color: "var(--muted)" }}>Toca un atributo, salvación o habilidad para tirar el dado</p>
        )}
        {salas.length > 0 && (
          <div className="mt-2 flex items-center gap-2">
            <span className="etiqueta">Ver en</span>
            <select className="campo flex-1" style={{ minHeight: 40, fontSize: 16 }} value={sala} onChange={(e) => setSala(e.target.value)}>
              <option value="">Solo yo (no compartir)</option>
              {salas.map((s) => <option key={s.campaign_id} value={s.campaign_id}>Sala: {s.nombre}</option>)}
            </select>
            {sala && <Link href={`/salas/${sala}`} className="etiqueta" style={{ color: "var(--teal)" }}>Ir ›</Link>}
          </div>
        )}
        <div className="seg">
          {(["desventaja", "normal", "ventaja"] as Modo[]).map((m) => (
            <button key={m} className={modo === m ? "on" : ""} onClick={() => setModo(m)}>{m.toUpperCase()}</button>
          ))}
        </div>
      </div>
    </main>
  );
}