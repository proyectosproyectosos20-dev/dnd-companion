"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { useAviso } from "@/components/Avisos";
import { useUsuario } from "@/components/Sesion";
import Boton from "@/components/Boton";
import { Campo } from "@/components/Campo";
import Cargando from "@/components/Cargando";
import Encabezado from "@/components/Encabezado";
import Pantalla from "@/components/Pantalla";
import Tarjeta from "@/components/Tarjeta";

type Sala = { id: string; name: string; code: string; dm_id: string };

export default function Salas() {
  const router = useRouter();
  const supabase = createClient();
  const avisar = useAviso();
  const yo = useUsuario().id;
  const [nombreVisible, setNombreVisible] = useState("");
  const [salas, setSalas] = useState<Sala[]>([]);
  const [nombreSala, setNombreSala] = useState("");
  const [codigo, setCodigo] = useState("");
  const [cargando, setCargando] = useState(true);
  const [ocupado, setOcupado] = useState(false);

  useEffect(() => {
    async function cargar() {
      const [perfil, lista] = await Promise.all([
        supabase.from("profiles").select("display_name").eq("id", yo).single(),
        supabase.from("campaigns").select("id, name, code, dm_id").order("created_at", { ascending: false }),
      ]);
      setNombreVisible(perfil.data?.display_name ?? "");
      if (lista.error) avisar("No se pudieron cargar tus salas: " + lista.error.message, "error");
      else setSalas(lista.data ?? []);
      setCargando(false);
    }
    cargar();
  }, []);

  async function crear(e: React.FormEvent) {
    e.preventDefault();
    setOcupado(true);
    const { data, error } = await supabase.rpc("create_campaign", { p_name: nombreSala.trim() });
    if (error) { avisar("No se pudo crear la sala: " + error.message, "error"); setOcupado(false); return; }
    router.push(`/salas/${data.id}`);
  }

  async function unirse(e: React.FormEvent) {
    e.preventDefault();
    setOcupado(true);
    const { data, error } = await supabase.rpc("join_campaign", { p_code: codigo.trim().toUpperCase() });
    if (error) {
      avisar(error.message.includes("no válido") ? "Ese código no existe. Revisa las letras con tu DM." : "No se pudo entrar: " + error.message, "error");
      setOcupado(false);
      return;
    }
    router.push(`/salas/${data}`);
  }

  if (cargando) return <Cargando />;

  return (
    <Pantalla>
      <Encabezado volver={{ href: "/personajes", texto: "Mis personajes" }} titulo="Salas" />

      <form onSubmit={unirse}>
        <Tarjeta titulo="Unirme con un código">
          <Campo className="numero text-center tracking-[0.3em] uppercase" required minLength={6} maxLength={6}
            aria-label="Código de la sala" placeholder="ABC123" value={codigo}
            onChange={(e) => setCodigo(e.target.value.toUpperCase())}
            autoCapitalize="characters" autoComplete="off" />
          <Boton type="submit" disabled={ocupado}>Entrar a la sala</Boton>
        </Tarjeta>
      </form>

      <form onSubmit={crear}>
        <Tarjeta titulo="Crear sala (serás el DM)">
          <Campo required maxLength={60} aria-label="Nombre de la sala" placeholder="Ej. La cripta perdida"
            value={nombreSala} onChange={(e) => setNombreSala(e.target.value)} />
          <Boton type="submit" variante="piedra" disabled={ocupado}>Crear sala</Boton>
        </Tarjeta>
      </form>

      <section className="flex flex-col gap-3">
        <h2 className="etiqueta">Mis salas</h2>
        {salas.length === 0 && <p className="apagado italic">Aún no estás en ninguna sala.</p>}
        {salas.map((s) => (
          <Tarjeta key={s.id} href={`/salas/${s.id}`}>
            <div>
              <div className="titulo text-2xl">{s.name}</div>
              <div className="apagado">
                {s.dm_id === yo ? "Eres el DM" : "Jugador"} · Código <span className="numero">{s.code}</span>
              </div>
            </div>
          </Tarjeta>
        ))}
      </section>

      <p className="apagado text-center text-sm">
        Los demás te ven como <b>{nombreVisible || "..."}</b>. Puedes cambiarlo en <Link href="/perfil" className="resaltado">Perfil</Link>.
      </p>
    </Pantalla>
  );
}
