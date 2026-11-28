"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import Boton from "@/components/Boton";
import Cargando from "@/components/Cargando";
import Encabezado from "@/components/Encabezado";
import Pantalla from "@/components/Pantalla";
import Tarjeta from "@/components/Tarjeta";

type Personaje = { id: string; name: string; race: string; class: string; level: number };

export default function Personajes() {
  const router = useRouter();
  const supabase = createClient();
  const [lista, setLista] = useState<Personaje[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function cargar() {
      const { data: u } = await supabase.auth.getUser();
      if (!u.user) {
        router.push("/login");
        return;
      }
      const { data, error } = await supabase
        .from("characters")
        .select("id, name, race, class, level")
        .order("created_at", { ascending: false });
      if (error) setError("No se pudieron cargar tus personajes: " + error.message);
      else setLista(data ?? []);
      setCargando(false);
    }
    cargar();
  }, []);

  async function salir() {
    await supabase.auth.signOut();
    router.push("/");
  }

  if (cargando) return <Cargando />;

  return (
    <Pantalla>
      <Encabezado centrado titulo="Mis personajes" />

      {error && <p className="resaltado text-center">{error}</p>}

      {!error && lista.length === 0 && (
        <p className="apagado text-center text-lg italic">Aún no tienes personajes. ¡Crea el primero!</p>
      )}

      {lista.map((p) => (
        <Tarjeta key={p.id} href={`/personajes/${p.id}`}>
          <div>
            <div className="titulo text-2xl">{p.name}</div>
            <div className="apagado">
              {[p.race, p.class].filter(Boolean).join(" · ") || "Sin raza ni clase"} · Nivel {p.level}
            </div>
          </div>
        </Tarjeta>
      ))}

      <Boton href="/personajes/nuevo">Crear personaje</Boton>
      <Boton href="/salas" variante="piedra">Salas de juego</Boton>
      <Boton variante="magia" onClick={salir}>Salir</Boton>
    </Pantalla>
  );
}
