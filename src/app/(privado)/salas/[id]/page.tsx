"use client";

import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { compartirTirada, type Resultado, type TiradaSala } from "@/lib/dados";
import { useAviso } from "@/components/Avisos";
import { useUsuario } from "@/components/Sesion";
import Boton from "@/components/Boton";
import { Selector } from "@/components/Campo";
import Cargando from "@/components/Cargando";
import BandejaDados from "@/components/BandejaDados";
import Encabezado from "@/components/Encabezado";
import Pantalla from "@/components/Pantalla";
import Tarjeta from "@/components/Tarjeta";
import SelloRaza from "@/components/SelloRaza";
import PanelProgreso, { BarraXp, type Modo } from "./PanelProgreso";
import MesaDM from "./MesaDM";
import AjustesSala from "./AjustesSala";
import Iniciativa, { type EstadoIniciativa } from "./Iniciativa";
import ChatMesa from "./ChatMesa";
import NotasSesion from "./NotasSesion";
import { modificador } from "@/lib/reglas";

type Sala = { id: string; name: string; code: string; dm_id: string; progress_mode: Modo; iniciativa?: EstadoIniciativa; notas?: string };
type Miembro = {
  user_id: string; display_name: string | null; is_dm: boolean;
  character_id: string | null; character_name: string | null;
  character_race: string | null; character_class: string | null; character_level: number | null;
  character_experience: number | null;
};
type MiPj = { id: string; name: string; abilities: Record<string, number> | null; overrides: Record<string, number> | null };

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
  const [secreta, setSecreta] = useState(false);
  // Quién tiene la sala abierta ahora mismo (presencia de Realtime, no se guarda en la base de datos).
  const [conectados, setConectados] = useState<Set<string>>(new Set());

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
    // Con la columna de iniciativa; si aún no existe (SQL sin ejecutar), sin ella.
    // Columnas opcionales (iniciativa, notas): si su SQL aún no se ejecutó, se carga sin ellas.
    let r = await supabase.from("campaigns").select("id, name, code, dm_id, progress_mode, iniciativa, notas").eq("id", id).single();
    if (r.error && /notas/.test(r.error.message)) r = await supabase.from("campaigns").select("id, name, code, dm_id, progress_mode, iniciativa").eq("id", id).single();
    if (r.error && /iniciativa/.test(r.error.message)) r = await supabase.from("campaigns").select("id, name, code, dm_id, progress_mode").eq("id", id).single();
    const { data, error } = r;
    if (error || !data) { setError("No encontramos esta sala o no perteneces a ella."); return false; }
    setSala(data as Sala);
    return true;
  }, [id, supabase]);

  useEffect(() => {
    async function cargar() {
      if (!(await cargarSala())) return;
      const pjs = await supabase.from("characters").select("id, name, abilities, overrides").eq("owner_id", yo).order("created_at", { ascending: false });
      setMisPjs(pjs.data ?? []);
      const fila = await supabase.from("campaign_members").select("character_id")
        .eq("campaign_id", id).eq("user_id", yo).maybeSingle();
      setMiFila(fila.data);
      await Promise.all([cargarMiembros(), cargarTiradas()]);
    }
    cargar();
  }, [id]);

  // Canal de la sala (se guarda para volver a anunciar la presencia al cambiar de personaje).
  const canalRef = useRef<ReturnType<typeof supabase.channel> | null>(null);

  // Tiradas en tiempo real.
  useEffect(() => {
    const canal = supabase
      .channel(`sala-${id}`, { config: { presence: { key: yo } } })
      .on("presence", { event: "sync" }, () => {
        setConectados(new Set(Object.keys(canal.presenceState())));
        cargarMiembros(); // alguien entró o salió: la lista de jugadores puede haber cambiado
      })
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "rolls", filter: `campaign_id=eq.${id}` },
        (p) => {
          const t = p.new as TiradaSala;
          setTiradas((prev) => (prev.some((x) => x.id === t.id) ? prev : [t, ...prev].slice(0, 50)));
          cargarMiembros(); // por si alguien entró o cambió de personaje
        })
      // Cambios de la sala (sobre todo la iniciativa) al momento.
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "campaigns", filter: `id=eq.${id}` },
        (p) => setSala((s) => (s ? { ...s, ...(p.new as Partial<Sala>) } : s)))
      .subscribe((estado) => {
        setEnVivo(estado === "SUBSCRIBED");
        if (estado === "SUBSCRIBED") { cargarTiradas(); canal.track({ desde: new Date().toISOString() }); }
      });
    canalRef.current = canal;
    return () => { canalRef.current = null; supabase.removeChannel(canal); };
  }, [id, yo, supabase, cargarTiradas, cargarMiembros]);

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
      secret: secreta,
    });
    avisar(/secret/i.test(e) ? "Las tiradas secretas necesitan ejecutar supabase/panel_dm.sql en Supabase." : e, "error");
  }

  async function elegirPersonaje(characterId: string) {
    const { error } = await supabase.from("campaign_members")
      .update({ character_id: characterId || null })
      .eq("campaign_id", id).eq("user_id", yo);
    if (error) avisar("No se pudo elegir el personaje: " + error.message, "error");
    else {
      setMiFila({ character_id: characterId || null });
      cargarMiembros();
      // Volver a anunciarse hace que los demás reciban "sync" y recarguen la lista de jugadores.
      canalRef.current?.track({ desde: new Date().toISOString(), pj: characterId || null });
    }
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
        sobretitulo={soyDm ? `Eres el DM · ${conectados.size} conectado${conectados.size === 1 ? "" : "s"}` : <>DM: {dm?.display_name ?? "..."}{dm && conectados.has(dm.user_id) && <span className="punto-vivo" role="img" title="Conectado ahora" aria-label="conectado" />}</>}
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

      <NotasSesion key={soyDm ? "dm" : "jugador"} salaId={id} soyDm={soyDm} notas={sala.notas} />

      <Tarjeta lista titulo={`Jugadores (${jugadores.length})`}
        extra={(() => { const n = jugadores.filter((j) => conectados.has(j.user_id)).length; return <span className="apagado">{n} conectado{n === 1 ? "" : "s"}</span>; })()}>
        {jugadores.length === 0 && (
          <p className="fila fila-texto apagado italic">Comparte el código para que entren.</p>
        )}
        {jugadores.map((m) => (
          <div key={m.user_id} className="fila fila-texto items-start! gap-3">
            {/* La lista de la sala solo conoce la raza: todos se ven con su sello de raza. */}
            {m.character_name && (
              <SelloRaza raza={m.character_race} tam={40} decorativo className="mt-0.5" respaldo={{ nombre: m.character_name }} />
            )}
            <div className="min-w-0 flex-1">
              <div className="text-lg">
                {m.character_name ?? <i className="apagado">Sin personaje</i>}
                {conectados.has(m.user_id) ? <span className="punto-vivo" role="img" title="Conectado ahora" aria-label="conectado" /> : <span className="punto-ausente" role="img" title="No está en la sala ahora" aria-label="desconectado" />}
              </div>
              <div className="apagado text-sm">
                {m.display_name}{m.user_id === yo ? " (tú)" : ""}
                {m.character_name && ` · ${[m.character_race, m.character_class].filter(Boolean).join(" ")} · Nivel ${m.character_level}`}
              </div>
              {m.character_name && sala.progress_mode === "xp" && m.character_experience !== undefined && (
                <div className="mt-1 w-full"><BarraXp nivel={m.character_level ?? 1} xp={m.character_experience ?? 0} /></div>
              )}
            </div>
          </div>
        ))}
      </Tarjeta>

      <Iniciativa salaId={id} yo={yo} soyDm={soyDm} estado={sala.iniciativa}
        miPj={miPj ? {
          id: miPj.id, nombre: miPj.name,
          des: modificador(miPj.abilities?.dex ?? 10),
          bono: typeof miPj.overrides?.iniciativa === "number" ? miPj.overrides.iniciativa : modificador(miPj.abilities?.dex ?? 10),
        } : null}
        alCambiar={(e) => setSala((s) => (s ? { ...s, iniciativa: e } : s))}
        compartir={(r) => compartirTirada(supabase, {
          campaign_id: id, user_id: yo, character_name: miNombre, label: r.etiqueta, detail: r.detalle, total: r.total, natural_roll: r.nat,
        }).then((e) => avisar(e, "error"))} />

      {soyDm && (
        <MesaDM salaId={id} idsPersonajes={jugadores.map((j) => j.character_id).filter((x): x is string => !!x)} />
      )}

      {soyDm && (
        <PanelProgreso salaId={id} modo={sala.progress_mode} jugadores={jugadores}
          alCambiar={() => { cargarSala(); cargarMiembros(); }} />
      )}

      <Tarjeta titulo={secreta ? (soyDm ? "Dados · solo tú ves el resultado" : "Dados · solo el DM ve el resultado") : "Dados · todos ven el resultado"}>
        <label className={`flex min-h-11 items-center gap-3 rounded-sm px-2 ${secreta ? "bg-[rgba(207,167,79,0.12)]" : ""}`}>
          <input type="checkbox" className="h-5 w-5 accent-[var(--gold)]" checked={secreta} onChange={(e) => setSecreta(e.target.checked)} />
          <span>
            <span className="block font-bold">Tirada secreta</span>
            <span className="apagado block text-xs">{soyDm ? "Los jugadores no la verán (por ejemplo, tiradas de monstruos o trampas)." : "Solo la verá el DM (por ejemplo, Percepción para algo que tu personaje no sabe)."}</span>
          </span>
        </label>
        <BandejaDados onTirada={compartir} />
      </Tarjeta>

      <ChatMesa salaId={id} yo={yo} soyDm={soyDm} miNombre={miNombre} tiradas={tiradas} enVivo={enVivo}
        razas={Object.fromEntries(miembros.map((m) => [m.user_id, m.character_race]))} />

      {yoMiembro && <Boton variante="piedra" onClick={salir}>Salir de la sala</Boton>}
      {soyDm && <AjustesSala sala={sala} jugadores={jugadores} alCambiar={() => { cargarSala(); cargarMiembros(); }} />}
      {soyDm && <Boton variante="peligro" onClick={borrar}>Borrar sala</Boton>}
    </Pantalla>
  );
}
