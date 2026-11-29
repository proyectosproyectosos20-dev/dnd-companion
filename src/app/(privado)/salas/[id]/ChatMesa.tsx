"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { hora, type TiradaSala } from "@/lib/dados";
import { selloDeRaza } from "@/lib/razas/sellos";
import SelloRaza from "@/components/SelloRaza";
import { useAviso } from "@/components/Avisos";
import Tarjeta from "@/components/Tarjeta";

type Mensaje = { id: string; campaign_id: string; user_id: string; author_name: string; body: string; created_at: string };

type Props = {
  salaId: string;
  yo: string;
  soyDm: boolean;
  miNombre: string;
  tiradas: TiradaSala[];
  enVivo: boolean;
  /** Raza del personaje de cada jugador (user_id → raza), para el sello junto a su tirada. */
  razas?: Record<string, string | null>;
};

type Elemento = { tipo: "tirada"; t: TiradaSala; fecha: string } | { tipo: "mensaje"; m: Mensaje; fecha: string };

// La mesa: chat del grupo con las tiradas intercaladas, lo más nuevo arriba.
export default function ChatMesa({ salaId, yo, soyDm, miNombre, tiradas, enVivo, razas = {} }: Props) {
  const [supabase] = useState(createClient);
  const avisar = useAviso();
  const [mensajes, setMensajes] = useState<Mensaje[]>([]);
  const [texto, setTexto] = useState("");
  const [sinChat, setSinChat] = useState(false);
  const [enviando, setEnviando] = useState(false);

  useEffect(() => {
    let vivo = true;
    supabase.from("messages").select("*").eq("campaign_id", salaId).order("created_at", { ascending: false }).limit(50)
      .then(({ data, error }) => {
        if (!vivo) return;
        if (error) { setSinChat(true); return; }
        setMensajes(data ?? []);
      });
    const canal = supabase
      .channel(`chat-${salaId}`)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "messages", filter: `campaign_id=eq.${salaId}` },
        (p) => setMensajes((l) => (l.some((x) => x.id === (p.new as Mensaje).id) ? l : [p.new as Mensaje, ...l].slice(0, 80))))
      // Los borrados solo traen el id (Realtime no puede filtrarlos por sala).
      .on("postgres_changes", { event: "DELETE", schema: "public", table: "messages" },
        (p) => setMensajes((l) => l.filter((x) => x.id !== (p.old as { id: string }).id)))
      .subscribe();
    return () => { vivo = false; supabase.removeChannel(canal); };
  }, [salaId, supabase]);

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    const body = texto.trim();
    if (!body) return;
    setEnviando(true);
    const { data, error } = await supabase.from("messages")
      .insert({ campaign_id: salaId, user_id: yo, author_name: miNombre.slice(0, 60), body: body.slice(0, 500) })
      .select().single();
    setEnviando(false);
    if (error) { avisar(/messages|schema cache/i.test(error.message) ? "Falta ejecutar supabase/chat_y_notas.sql en Supabase." : "No se pudo enviar: " + error.message, "error"); return; }
    setTexto("");
    setMensajes((l) => (l.some((x) => x.id === data.id) ? l : [data as Mensaje, ...l]));
  }

  async function borrar(m: Mensaje) {
    if (!confirm("¿Borrar este mensaje?")) return;
    const { error } = await supabase.from("messages").delete().eq("id", m.id);
    if (error) avisar("No se pudo borrar: " + error.message, "error");
    else setMensajes((l) => l.filter((x) => x.id !== m.id));
  }

  const elementos: Elemento[] = [
    ...tiradas.map((t) => ({ tipo: "tirada" as const, t, fecha: t.created_at })),
    ...mensajes.map((m) => ({ tipo: "mensaje" as const, m, fecha: m.created_at })),
  ].sort((a, b) => b.fecha.localeCompare(a.fecha)).slice(0, 80);

  return (
    <Tarjeta lista titulo="La mesa: chat y tiradas"
      extra={<span className={enVivo ? "resaltado" : "apagado"}>{enVivo ? "● En vivo" : "○ Conectando"}</span>}>
      {!sinChat && (
        <form onSubmit={enviar} className="fila fila-texto gap-2">
          <input className="campo campo-chico flex-1" placeholder="Escribe al grupo…" aria-label="Mensaje para la sala"
            maxLength={500} value={texto} onChange={(e) => setTexto(e.target.value)} />
          <button type="submit" className="btn btn-oro w-auto! min-h-11! px-3! text-xs!" disabled={!texto.trim() || enviando}>Enviar</button>
        </form>
      )}
      {sinChat && <p className="fila fila-texto apagado text-xs">El chat se activa al ejecutar supabase/chat_y_notas.sql en Supabase.</p>}

      {elementos.length === 0 && <p className="fila fila-texto apagado italic">Todavía no hay mensajes ni tiradas.</p>}

      {elementos.map((el) => el.tipo === "tirada" ? (
        <div key={"t" + el.t.id} className="fila fila-texto justify-between gap-3 py-2!">
          <div className="min-w-0">
            <div>
              {selloDeRaza(razas[el.t.user_id])
                ? <span className="tirada-sello" aria-hidden><SelloRaza raza={razas[el.t.user_id]} tam={24} decorativo /></span>
                : <span className="runa resaltado mr-1" aria-hidden>ᛞ</span>}
              <b>{el.t.character_name}</b> · {el.t.label}
              {el.t.secret && <span className="chip ml-1" title={soyDm ? "Solo la ves tú" : "Solo la ven tú y el DM"}>Secreta</span>}
            </div>
            <div className="apagado text-sm">
              {el.t.detail} · {hora(el.t.created_at)}
              {el.t.natural_roll === 20 && <span className="resaltado"> · ¡20 natural!</span>}
              {el.t.natural_roll === 1 && <span className="peligro"> · Pifia</span>}
            </div>
          </div>
          <div className={`numero text-3xl ${el.t.natural_roll === 20 ? "resaltado" : ""}`}>{el.t.total}</div>
        </div>
      ) : (
        <div key={"m" + el.m.id} className={`fila fila-texto items-start! gap-2 py-2! ${el.m.user_id === yo ? "mensaje-mio" : ""}`}>
          <div className="min-w-0 flex-1">
            <div className="text-sm">
              <b className={el.m.author_name === "DM" ? "text-[var(--gold)]" : ""}>{el.m.author_name}</b>
              <span className="apagado"> · {hora(el.m.created_at)}</span>
            </div>
            <div className="break-words whitespace-pre-wrap">{el.m.body}</div>
          </div>
          {(el.m.user_id === yo || soyDm) && (
            <button type="button" className="apagado toque -my-2 text-lg leading-none" onClick={() => borrar(el.m)} aria-label="Borrar mensaje">×</button>
          )}
        </div>
      ))}
    </Tarjeta>
  );
}
