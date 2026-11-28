"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { useAviso } from "@/components/Avisos";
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
  const [yo, setYo] = useState("");
  const [nombreVisible, setNombreVisible] = useState("");
  const [nombreGuardado, setNombreGuardado] = useState("");
  const [salas, setSalas] = useState<Sala[]>([]);
  const [nombreSala, setNombreSala] = useState("");
  const [codigo, setCodigo] = useState("");
  const [cargando, setCargando] = useState(true);
  const [ocupado, setOcupado] = useState(false);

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
      if (lista.error) avisar("No se pudieron cargar tus salas: " + lista.error.message, "error");
      else setSalas(lista.data ?? []);
      setCargando(false);
    }
    cargar();
  }, []);

  async function guardarNombre() {
    const n = nombreVisible.trim();
    if (!n) return;
    const { error } = await supabase.from("profiles").update({ display_name: n }).eq("id", yo);
    if (error) avisar("No se pudo guardar tu nombre: " + error.message, "error");
    else { setNombreGuardado(n); avisar("Nombre guardado.", "exito"); }
  }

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

      <Tarjeta titulo="Tu nombre en las salas">
        <Campo maxLength={30} aria-label="Tu nombre visible" value={nombreVisible}
          onChange={(e) => setNombreVisible(e.target.value)}
          ayuda="Así te verán los demás. Usa un apodo, no tu nombre completo." />
        <Boton variante="piedra" onClick={guardarNombre}
          disabled={!nombreVisible.trim() || nombreVisible.trim() === nombreGuardado}>Guardar nombre</Boton>
      </Tarjeta>
    </Pantalla>
  );
}
