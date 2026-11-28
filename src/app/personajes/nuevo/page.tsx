"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";

const RAZAS = ["Humano", "Elfo", "Enano", "Mediano", "Draconato", "Gnomo", "Semielfo", "Semiorco", "Tiefling"];
const CLASES = ["Bárbaro", "Bardo", "Clérigo", "Druida", "Guerrero", "Monje", "Paladín", "Explorador", "Pícaro", "Hechicero", "Brujo", "Mago"];
const ATRIBUTOS: { clave: string; nombre: string }[] = [
  { clave: "str", nombre: "Fuerza" },
  { clave: "dex", nombre: "Destreza" },
  { clave: "con", nombre: "Constitución" },
  { clave: "int", nombre: "Inteligencia" },
  { clave: "wis", nombre: "Sabiduría" },
  { clave: "cha", nombre: "Carisma" },
];

export default function NuevoPersonaje() {
  const router = useRouter();
  const supabase = createClient();
  const [nombre, setNombre] = useState("");
  const [raza, setRaza] = useState("");
  const [clase, setClase] = useState("");
  const [trasfondo, setTrasfondo] = useState("");
  const [atributos, setAtributos] = useState<Record<string, number>>({
    str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 10,
  });
  const [error, setError] = useState("");
  const [guardando, setGuardando] = useState(false);

  async function guardar(e: React.FormEvent) {
    e.preventDefault();
    setGuardando(true);
    setError("");
    const { error } = await supabase.from("characters").insert({
      name: nombre.trim(),
      race: raza,
      class: clase,
      background: trasfondo.trim(),
      level: 1,
      abilities: atributos,
    });
    if (error) {
      setError("No se pudo guardar: " + error.message);
      setGuardando(false);
    } else {
      router.push("/personajes");
    }
  }

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-sm flex-col px-6 py-10">
      <form onSubmit={guardar} className="flex flex-col gap-4">
        <h1 className="titulo text-center text-4xl">Nuevo personaje</h1>

        <label className="etiqueta">Nombre</label>
        <input className="campo" required maxLength={60} value={nombre}
          onChange={(e) => setNombre(e.target.value)} placeholder="Ej. Kaelen Brightforge" />

        <label className="etiqueta">Raza</label>
        <select className="campo" required value={raza} onChange={(e) => setRaza(e.target.value)}>
          <option value="">Elige una raza</option>
          {RAZAS.map((r) => <option key={r}>{r}</option>)}
        </select>

        <label className="etiqueta">Clase</label>
        <select className="campo" required value={clase} onChange={(e) => setClase(e.target.value)}>
          <option value="">Elige una clase</option>
          {CLASES.map((c) => <option key={c}>{c}</option>)}
        </select>

        <label className="etiqueta">Trasfondo (opcional)</label>
        <input className="campo" maxLength={60} value={trasfondo}
          onChange={(e) => setTrasfondo(e.target.value)} placeholder="Ej. Sabio, Soldado, Criminal" />

        <div className="etiqueta">Atributos · nivel 1</div>
        <div className="grid grid-cols-2 gap-3">
          {ATRIBUTOS.map((a) => (
            <div key={a.clave} className="flex flex-col gap-1">
              <label className="text-sm" style={{ color: "var(--muted)" }}>{a.nombre}</label>
              <input className="campo" type="number" min={1} max={20} value={atributos[a.clave]}
                onChange={(e) => setAtributos({ ...atributos, [a.clave]: Number(e.target.value) })} />
            </div>
          ))}
        </div>

        {error && <p className="text-center" style={{ color: "var(--teal)" }}>{error}</p>}

        <button className="btn btn-oro" type="submit" disabled={guardando}>
          {guardando ? "Guardando..." : "Crear personaje"}
        </button>
        <Link href="/personajes" className="text-center" style={{ color: "var(--muted)" }}>Cancelar</Link>
      </form>
    </main>
  );
}