"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { compartirTirada, dado, hora, type TiradaSala } from "@/lib/dados";

type Sala = { id: string; name: string; code: string; dm_id: string };
type Miembro = {
  user_id: string; display_name: string | null; is_dm: boolean;
  character_id: string | null; character_name: string | null;
  character_race: string | null; character_class: string | null; character_level: number | null;
};
type MiPj = { id: string; name: string };

const DADOS = [4, 6, 8, 10, 12, 20, 100];

export default function Pagina() {
  return (
    <Suspense fallback={<main className="flex min-h-screen items-center justify-center"><p style={{ color: "var(--muted)" }}>Cargando...</p></main>}>
      <SalaJuego />
    </Suspense>
  );
}

function SalaJuego() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [supabase] = useState(createClient);
  const [yo, setYo] = useState("");
  const [sala, setSala] = useState<Sala | null>(null);
  const [miembros, setMiembros] = useState<Miembro[]>([]);
  const [misPjs, setMisPjs] = useState<MiPj[]>([]);
  const [miFila, setMiFila] = useState<{ character_id: string | null } | null>(null);
  const [tiradas, setTiradas] = useState<TiradaSala[]>([]);
  const [error, setError] = useState("");
  const [aviso, setAviso] = useState("");
  const [enVivo, setEnVivo] = useState(false);
  const [copiado, setCopiado] = useState(false);

  const cargarMiembros = useCallback(async () => {
    const { data, error } = await supabase.rpc("campaign_roster", { p_campaign: id });
    if (error) setAviso(error.message.includes("campaign_roster")
      ? "Falta ejecutar el archivo supabase/salas_parte2.sql en Supabase para ver a los jugadores."
      : "No se pudo cargar la lista de jugadores: " + error.message);
    else setMiembros(data ?? []);
  }, [id, supabase]);

  const cargarTiradas = useCallback(async () => {
    const { data } = await supabase.from("rolls").select("*").eq("campaign_id", id)
      .order("created_at", { ascending: false }).limit(50);
    if (data) setTiradas(data);
  }, [id, supabase]);

  useEffect(() => {
    async function cargar() {
      const { data: u } = await supabase.auth.getUser();
      if (!u.user) { router.push("/login"); return; }
      setYo(u.user.id);
      const { data, error } = await supabase.from("campaigns").select("id, name, code, dm_id").eq("id", id).single();
      if (error || !data) { setError("No encontramos esta sala o no perteneces a ella."); return; }
      setSala(data);
      const pjs = await supabase.from("characters").select("id, name").order("created_at", { ascending: false });
      setMisPjs(pjs.data ?? []);
      const fila = await supabase.from("campaign_members").select("character_id")
        .eq("campaign_id", id).eq("user_id", u.user.id).maybeSingle();
      setMiFila(fila.data);
      await Promise.all([cargarMiembros(), cargarTiradas()]);
    }
    cargar();
  }, [id]);

  // Tiradas en tiempo real.
  useEffect(() => {
    const canal = supabase
      .channel(`sala-${id}`)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "rolls", filter: `campaign_id=eq.${id}` },
        (p) => {
          const t = p.new as TiradaSala;
          setTiradas((prev) => (prev.some((x) => x.id === t.id) ? prev : [t, ...prev].slice(0, 50)));
          cargarMiembros(); // por si alguien entró o cambió de personaje
        })
      .subscribe((estado) => {
        setEnVivo(estado === "SUBSCRIBED");
        if (estado === "SUBSCRIBED") cargarTiradas();
      });
    return () => { supabase.removeChannel(canal); };
  }, [id, supabase, cargarTiradas, cargarMiembros]);

  if (error) return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-4 px-8">
      <p className="text-center" style={{ color: "var(--teal)" }}>{error}</p>
      <Link href="/salas" className="btn btn-piedra max-w-sm">Volver a salas</Link>
    </main>
  );
  if (!sala) return <main className="flex min-h-screen items-center justify-center"><p style={{ color: "var(--muted)" }}>Cargando...</p></main>;

  const soyDm = sala.dm_id === yo;
  const yoMiembro = soyDm ? null : miFila;
  const miPj = misPjs.find((p) => p.id === yoMiembro?.character_id);
  const miNombre = soyDm ? "DM" : miPj?.name || miembros.find((m) => m.user_id === yo)?.display_name || "Jugador";
  const jugadores = miembros.filter((m) => !m.is_dm);
  const dm = miembros.find((m) => m.is_dm);

  async function tirar(caras: number) {
    const r = dado(caras);
    const e = await compartirTirada(supabase, {
      campaign_id: id, user_id: yo, character_name: miNombre,
      label: `d${caras}`, detail: `d${caras}: ${r}`, total: r, natural_roll: caras === 20 ? r : null,
    });
    setAviso(e);
  }

  async function elegirPersonaje(characterId: string) {
    const { error } = await supabase.from("campaign_members")
      .update({ character_id: characterId || null })
      .eq("campaign_id", id).eq("user_id", yo);
    if (error) setAviso("No se pudo elegir el personaje: " + error.message);
    else { setMiFila({ character_id: characterId || null }); cargarMiembros(); }
  }

  async function copiarCodigo() {
    try { await navigator.clipboard.writeText(sala!.code); setCopiado(true); setTimeout(() => setCopiado(false), 2000); }
    catch { /* el portapapeles puede no estar disponible */ }
  }

  async function salir() {
    if (!confirm("¿Salir de esta sala? Podrás volver con el código.")) return;
    const { error } = await supabase.from("campaign_members").delete().eq("campaign_id", id).eq("user_id", yo);
    if (error) setAviso("No se pudo salir: " + error.message);
    else router.push("/salas");
  }

  async function borrar() {
    if (!confirm("¿Borrar la sala para todos? Se perderá el historial de tiradas.")) return;
    const { error } = await supabase.from("campaigns").delete().eq("id", id);
    if (error) setAviso("No se pudo borrar: " + error.message);
    else router.push("/salas");
  }

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-sm flex-col gap-5 px-5 py-8">
      <div>
        <Link href="/salas" style={{ color: "var(--muted)" }}>← Salas</Link>
        <div className="etiqueta mt-3">{soyDm ? "Eres el DM" : `DM: ${dm?.display_name ?? "..."}`}</div>
        <h1 className="titulo text-3xl">{sala.name}</h1>
      </div>

      <button className="tarjeta text-center" onClick={copiarCodigo}>
        <div className="etiqueta">Código para invitar · toca para copiar</div>
        <div className="numero text-4xl tracking-[0.3em]" style={{ color: "var(--teal)" }}>{sala.code}</div>
        {copiado && <div className="text-sm" style={{ color: "var(--muted)" }}>¡Copiado!</div>}
      </button>

      {aviso && <p className="text-center" style={{ color: "var(--teal)" }}>{aviso}</p>}

      {yoMiembro && (
        <div className="tarjeta flex flex-col gap-3">
          <div className="etiqueta">Tu personaje en esta sala</div>
          <select className="campo" value={yoMiembro.character_id ?? ""} onChange={(e) => elegirPersonaje(e.target.value)}>
            <option value="">— Elige un personaje —</option>
            {misPjs.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
          {misPjs.length === 0 && <Link href="/personajes/nuevo" style={{ color: "var(--teal)" }}>Crear un personaje</Link>}
          {yoMiembro.character_id && (
            <Link href={`/personajes/${yoMiembro.character_id}`} className="btn btn-oro">Abrir mi hoja</Link>
          )}
          <p className="text-sm" style={{ color: "var(--muted)" }}>Las tiradas que hagas en tu hoja se verán aquí.</p>
        </div>
      )}

      <div className="tarjeta" style={{ padding: 0 }}>
        <div className="etiqueta" style={{ padding: "12px 18px 8px" }}>Jugadores ({jugadores.length})</div>
        {jugadores.length === 0 && (
          <p className="fila italic" style={{ padding: "10px 18px", color: "var(--muted)" }}>Comparte el código para que entren.</p>
        )}
        {jugadores.map((m) => (
          <div key={m.user_id} className="fila flex-col items-start" style={{ padding: "10px 18px" }}>
            <div className="text-lg">{m.character_name ?? <i style={{ color: "var(--muted)" }}>Sin personaje</i>}</div>
            <div className="text-sm" style={{ color: "var(--muted)" }}>
              {m.display_name}{m.user_id === yo ? " (tú)" : ""}
              {m.character_name && ` · ${[m.character_race, m.character_class].filter(Boolean).join(" ")} · Nivel ${m.character_level}`}
            </div>
          </div>
        ))}
      </div>

      <div className="tarjeta flex flex-col gap-3">
        <div className="etiqueta">Dados rápidos · todos ven el resultado</div>
        <div className="grid grid-cols-4 gap-2">
          {DADOS.map((c) => (
            <button key={c} className="mini numero" style={{ width: "100%", fontSize: 16 }} onClick={() => tirar(c)}>d{c}</button>
          ))}
        </div>
      </div>

      <div className="tarjeta" style={{ padding: 0 }}>
        <div className="etiqueta flex justify-between" style={{ padding: "12px 18px 8px" }}>
          <span>Tiradas</span>
          <span style={{ color: enVivo ? "var(--teal)" : "var(--muted)" }}>{enVivo ? "● En vivo" : "○ Conectando"}</span>
        </div>
        {tiradas.length === 0 && (
          <p className="fila italic" style={{ padding: "10px 18px", color: "var(--muted)" }}>Nadie ha tirado todavía.</p>
        )}
        {tiradas.map((t) => (
          <div key={t.id} className="fila justify-between gap-3" style={{ padding: "8px 18px" }}>
            <div className="min-w-0">
              <div><b>{t.character_name}</b> · {t.label}</div>
              <div className="text-sm" style={{ color: "var(--muted)" }}>
                {t.detail} · {hora(t.created_at)}
                {t.natural_roll === 20 && <span style={{ color: "var(--teal)" }}> · ¡20 natural!</span>}
                {t.natural_roll === 1 && <span style={{ color: "#e58a8a" }}> · Pifia</span>}
              </div>
            </div>
            <div className="numero text-3xl" style={{ color: t.natural_roll === 20 ? "var(--teal)" : "var(--text)" }}>{t.total}</div>
          </div>
        ))}
      </div>

      {yoMiembro && <button className="btn btn-piedra" onClick={salir}>Salir de la sala</button>}
      {soyDm && <button className="btn btn-magia" style={{ color: "#e58a8a" }} onClick={borrar}>Borrar sala</button>}
    </main>
  );
}
