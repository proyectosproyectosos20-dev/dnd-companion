"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { compartirTirada, hora, type Resultado, type TiradaSala } from "@/lib/dados";
import { useAviso } from "@/components/Avisos";
import { useUsuario } from "@/components/Sesion";
import Boton from "@/components/Boton";
import { Selector } from "@/components/Campo";
import Cargando from "@/components/Cargando";
import BandejaDados from "@/components/BandejaDados";
import Encabezado from "@/components/Encabezado";
import Pantalla from "@/components/Pantalla";
import Tarjeta from "@/components/Tarjeta";
import PanelProgreso, { BarraXp, type Modo } from "./PanelProgreso";

type Sala = { id: string; name: string; code: string; dm_id: string; progress_mode: Modo };
type Miembro = {
  user_id: string; display_name: string | null; is_dm: boolean;
  character_id: string | null; character_name: string | null;
  character_race: string | null; character_class: string | null; character_level: number | null;
  character_experience: number | null;
};
type MiPj = { id: string; name: string };

export default function Pagina() {
  return (
    <Suspense fallback={<Cargando />}>
      <SalaJuego />
    </Suspense>
  );
}

function SalaJuego() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [supabase] = useState(createClient);
  const yo = useUsuario().id;
  const [sala, setSala] = useState<Sala | null>(null);
  const [miembros, setMiembros] = useState<Miembro[]>([]);
  const [misPjs, setMisPjs] = useState<MiPj[]>([]);
  const [miFila, setMiFila] = useState<{ character_id: string | null } | null>(null);
  const [tiradas, setTiradas] = useState<TiradaSala[]>([]);
  const [error, setError] = useState("");
  const avisar = useAviso();
  const [enVivo, setEnVivo] = useState(false);

  const cargarMiembros = useCallback(async () => {
    const { data, error } = await supabase.rpc("campaign_roster", { p_campaign: id });
    if (error) avisar("No se pudo cargar la lista de jugadores: " + error.message, "error");
    else setMiembros(data ?? []);
  }, [id, supabase, avisar]);

  const cargarTiradas = useCallback(async () => {
    const { data } = await supabase.from("rolls").select("*").eq("campaign_id", id)
      .order("created_at", { ascending: false }).limit(50);
    if (data) setTiradas(data);
  }, [id, supabase]);

  const cargarSala = useCallback(async () => {
    const { data, error } = await supabase.from("campaigns").select("id, name, code, dm_id, progress_mode").eq("id", id).single();
    if (error || !data) { setError("No encontramos esta sala o no perteneces a ella."); return false; }
    setSala(data);
    return true;
  }, [id, supabase]);

  useEffect(() => {
    async function cargar() {
      if (!(await cargarSala())) return;
      const pjs = await supabase.from("characters").select("id, name").order("created_at", { ascending: false });
      setMisPjs(pjs.data ?? []);
      const fila = await supabase.from("campaign_members").select("character_id")
        .eq("campaign_id", id).eq("user_id", yo).maybeSingle();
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
    <Pantalla centrada>
      <p className="resaltado text-center">{error}</p>
      <Boton href="/salas" variante="piedra">Volver a salas</Boton>
    </Pantalla>
  );
  if (!sala) return <Cargando />;

  const soyDm = sala.dm_id === yo;
  const yoMiembro = soyDm ? null : miFila;
  const miPj = misPjs.find((p) => p.id === yoMiembro?.character_id);
  const miNombre = soyDm ? "DM" : miPj?.name || miembros.find((m) => m.user_id === yo)?.display_name || "Jugador";
  const jugadores = miembros.filter((m) => !m.is_dm);
  const dm = miembros.find((m) => m.is_dm);

  async function compartir(r: Resultado) {
    const e = await compartirTirada(supabase, {
      campaign_id: id, user_id: yo, character_name: miNombre,
      label: r.etiqueta, detail: r.modo === "normal" ? r.detalle : `${r.detalle} (${r.modo})`, total: r.total, natural_roll: r.nat,
    });
    avisar(e, "error");
  }

  async function elegirPersonaje(characterId: string) {
    const { error } = await supabase.from("campaign_members")
      .update({ character_id: characterId || null })
      .eq("campaign_id", id).eq("user_id", yo);
    if (error) avisar("No se pudo elegir el personaje: " + error.message, "error");
    else { setMiFila({ character_id: characterId || null }); cargarMiembros(); }
  }

  async function copiarCodigo() {
    try { await navigator.clipboard.writeText(sala!.code); avisar("Código copiado. Compártelo con tus jugadores.", "exito"); }
    catch { avisar("No se pudo copiar. Díctales el código: " + sala!.code); }
  }

  async function salir() {
    if (!confirm("¿Salir de esta sala? Podrás volver con el código.")) return;
    const { error } = await supabase.from("campaign_members").delete().eq("campaign_id", id).eq("user_id", yo);
    if (error) avisar("No se pudo salir: " + error.message, "error");
    else router.push("/salas");
  }

  async function borrar() {
    if (!confirm("¿Borrar la sala para todos? Se perderá el historial de tiradas.")) return;
    const { error } = await supabase.from("campaigns").delete().eq("id", id);
    if (error) avisar("No se pudo borrar: " + error.message, "error");
    else router.push("/salas");
  }

  return (
    <Pantalla>
      <Encabezado
        volver={{ href: "/salas", texto: "Salas" }}
        sobretitulo={soyDm ? "Eres el DM" : `DM: ${dm?.display_name ?? "..."}`}
        titulo={sala.name}
      />

      <Tarjeta onClick={copiarCodigo} className="items-center gap-1! text-center!">
        <div className="etiqueta">Código para invitar · toca para copiar</div>
        <div className="numero resaltado text-4xl tracking-[0.3em]">{sala.code}</div>
      </Tarjeta>

      {yoMiembro && (
        <Tarjeta titulo="Tu personaje en esta sala">
          <Selector aria-label="Tu personaje en esta sala" value={yoMiembro.character_id ?? ""}
            onChange={(e) => elegirPersonaje(e.target.value)}>
            <option value="">— Elige un personaje —</option>
            {misPjs.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </Selector>
          {misPjs.length === 0 && <Link href="/personajes/nuevo" className="resaltado">Crear un personaje</Link>}
          {yoMiembro.character_id && <Boton href={`/personajes/${yoMiembro.character_id}`}>Abrir mi hoja</Boton>}
          <p className="apagado text-sm">Las tiradas que hagas en tu hoja se verán aquí.</p>
        </Tarjeta>
      )}

      <Tarjeta lista titulo={`Jugadores (${jugadores.length})`}>
        {jugadores.length === 0 && (
          <p className="fila fila-texto apagado italic">Comparte el código para que entren.</p>
        )}
        {jugadores.map((m) => (
          <div key={m.user_id} className="fila fila-texto flex-col items-start!">
            <div className="text-lg">{m.character_name ?? <i className="apagado">Sin personaje</i>}</div>
            <div className="apagado text-sm">
              {m.display_name}{m.user_id === yo ? " (tú)" : ""}
              {m.character_name && ` · ${[m.character_race, m.character_class].filter(Boolean).join(" ")} · Nivel ${m.character_level}`}
            </div>
            {m.character_name && sala.progress_mode === "xp" && m.character_experience !== undefined && (
              <div className="mt-1 w-full"><BarraXp nivel={m.character_level ?? 1} xp={m.character_experience ?? 0} /></div>
            )}
          </div>
        ))}
      </Tarjeta>

      {soyDm && (
        <PanelProgreso salaId={id} modo={sala.progress_mode} jugadores={jugadores}
          alCambiar={() => { cargarSala(); cargarMiembros(); }} />
      )}

      <Tarjeta titulo="Dados · todos ven el resultado">
        <BandejaDados onTirada={compartir} />
      </Tarjeta>

      <Tarjeta lista titulo="Tiradas"
        extra={<span className={enVivo ? "resaltado" : "apagado"}>{enVivo ? "● En vivo" : "○ Conectando"}</span>}>
        {tiradas.length === 0 && (
          <p className="fila fila-texto apagado italic">Nadie ha tirado todavía.</p>
        )}
        {tiradas.map((t) => (
          <div key={t.id} className="fila fila-texto justify-between gap-3 py-2!">
            <div className="min-w-0">
              <div><b>{t.character_name}</b> · {t.label}</div>
              <div className="apagado text-sm">
                {t.detail} · {hora(t.created_at)}
                {t.natural_roll === 20 && <span className="resaltado"> · ¡20 natural!</span>}
                {t.natural_roll === 1 && <span className="peligro"> · Pifia</span>}
              </div>
            </div>
            <div className={`numero text-3xl ${t.natural_roll === 20 ? "resaltado" : ""}`}>{t.total}</div>
          </div>
        ))}
      </Tarjeta>

      {yoMiembro && <Boton variante="piedra" onClick={salir}>Salir de la sala</Boton>}
      {soyDm && <Boton variante="peligro" onClick={borrar}>Borrar sala</Boton>}
    </Pantalla>
  );
}
