"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";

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

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-sm flex-col gap-4 px-6 py-10">
      <h1 className="titulo text-center text-4xl">Mis personajes</h1>

      {cargando && <p className="text-center" style={{ color: "var(--muted)" }}>Cargando...</p>}
      {error && <p className="text-center" style={{ color: "var(--teal)" }}>{error}</p>}

      {!cargando && !error && lista.length === 0 && (
        <p className="text-center text-lg italic" style={{ color: "var(--muted)" }}>
          Aún no tienes personajes. ¡Crea el primero!
        </p>
      )}

      {lista.map((p) => (
        <Link key={p.id} href={`/personajes/${p.id}`} className="tarjeta">
          <div className="titulo text-2xl">{p.name}</div>
          <div style={{ color: "var(--muted)" }}>
            {[p.race, p.class].filter(Boolean).join(" · ") || "Sin raza ni clase"} · Nivel {p.level}
          </div>
        </Link>
      ))}

      <Link href="/personajes/nuevo" className="btn btn-oro">Crear personaje</Link>
      <Link href="/salas" className="btn btn-piedra">Salas de juego</Link>
      <button className="btn btn-piedra" onClick={salir}>Salir</button>
    </main>
  );
}