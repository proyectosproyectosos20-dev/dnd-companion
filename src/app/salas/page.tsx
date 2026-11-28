"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";

type Sala = { id: string; name: string; code: string; dm_id: string };

export default function Salas() {
  const router = useRouter();
  const supabase = createClient();
  const [yo, setYo] = useState("");
  const [nombreVisible, setNombreVisible] = useState("");
  const [nombreGuardado, setNombreGuardado] = useState("");
  const [salas, setSalas] = useState<Sala[]>([]);
  const [nombreSala, setNombreSala] = useState("");
  const [codigo, setCodigo] = useState("");
  const [cargando, setCargando] = useState(true);
  const [ocupado, setOcupado] = useState(false);
  const [mensaje, setMensaje] = useState("");

  useEffect(() => {
    async function cargar() {
      const { data: u } = await supabase.auth.getUser();
      if (!u.user) { router.push("/login"); return; }
      setYo(u.user.id);
      const [perfil, lista] = await Promise.all([
        supabase.from("profiles").select("display_name").eq("id", u.user.id).single(),
        supabase.from("campaigns").select("id, name, code, dm_id").order("created_at", { ascending: false }),
      ]);
      const n = perfil.data?.display_name ?? "";
      setNombreVisible(n);
      setNombreGuardado(n);
      if (lista.error) setMensaje("No se pudieron cargar tus salas: " + lista.error.message);
      else setSalas(lista.data ?? []);
      setCargando(false);
    }
    cargar();
  }, []);

  async function guardarNombre() {
    const n = nombreVisible.trim();
    if (!n) return;
    const { error } = await supabase.from("profiles").update({ display_name: n }).eq("id", yo);
    if (error) setMensaje("No se pudo guardar tu nombre: " + error.message);
    else { setNombreGuardado(n); setMensaje("Nombre guardado."); }
  }

  async function crear(e: React.FormEvent) {
    e.preventDefault();
    setOcupado(true); setMensaje("");
    const { data, error } = await supabase.rpc("create_campaign", { p_name: nombreSala.trim() });
    if (error) { setMensaje("No se pudo crear la sala: " + error.message); setOcupado(false); return; }
    router.push(`/salas/${data.id}`);
  }

  async function unirse(e: React.FormEvent) {
    e.preventDefault();
    setOcupado(true); setMensaje("");
    const { data, error } = await supabase.rpc("join_campaign", { p_code: codigo.trim().toUpperCase() });
    if (error) {
      setMensaje(error.message.includes("no válido") ? "Ese código no existe. Revisa las letras con tu DM." : "No se pudo entrar: " + error.message);
      setOcupado(false);
      return;
    }
    router.push(`/salas/${data}`);
  }

  if (cargando) return <main className="flex min-h-screen items-center justify-center"><p style={{ color: "var(--muted)" }}>Cargando...</p></main>;

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-sm flex-col gap-5 px-6 py-10">
      <Link href="/personajes" style={{ color: "var(--muted)" }}>← Mis personajes</Link>
      <h1 className="titulo text-center text-4xl">Salas</h1>

      {mensaje && <p className="text-center" style={{ color: "var(--teal)" }}>{mensaje}</p>}

      <form onSubmit={unirse} className="tarjeta flex flex-col gap-3">
        <div className="etiqueta">Unirme con un código</div>
        <input className="campo numero text-center tracking-[0.3em] uppercase" required minLength={6} maxLength={6}
          placeholder="ABC123" value={codigo} onChange={(e) => setCodigo(e.target.value.toUpperCase())}
          autoCapitalize="characters" autoComplete="off" />
        <button className="btn btn-oro" type="submit" disabled={ocupado}>Entrar a la sala</button>
      </form>

      <form onSubmit={crear} className="tarjeta flex flex-col gap-3">
        <div className="etiqueta">Crear sala (serás el DM)</div>
        <input className="campo" required maxLength={60} placeholder="Ej. La cripta perdida"
          value={nombreSala} onChange={(e) => setNombreSala(e.target.value)} />
        <button className="btn btn-piedra" type="submit" disabled={ocupado}>Crear sala</button>
      </form>

      <div className="flex flex-col gap-3">
        <div className="etiqueta">Mis salas</div>
        {salas.length === 0 && (
          <p className="italic" style={{ color: "var(--muted)" }}>Aún no estás en ninguna sala.</p>
        )}
        {salas.map((s) => (
          <Link key={s.id} href={`/salas/${s.id}`} className="tarjeta">
            <div className="titulo text-2xl">{s.name}</div>
            <div style={{ color: "var(--muted)" }}>
              {s.dm_id === yo ? "Eres el DM" : "Jugador"} · Código <span className="numero">{s.code}</span>
            </div>
          </Link>
        ))}
      </div>

      <div className="tarjeta flex flex-col gap-3">
        <div className="etiqueta">Tu nombre en las salas</div>
        <input className="campo" maxLength={30} value={nombreVisible} onChange={(e) => setNombreVisible(e.target.value)} />
        <button className="btn btn-piedra" onClick={guardarNombre}
          disabled={!nombreVisible.trim() || nombreVisible.trim() === nombreGuardado}>Guardar nombre</button>
        <p className="text-sm" style={{ color: "var(--muted)" }}>Así te verán los demás. Usa un apodo, no tu nombre completo.</p>
      </div>
    </main>
  );
}
