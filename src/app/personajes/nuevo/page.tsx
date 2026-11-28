"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { ATRIBUTOS } from "@/lib/reglas";
import Boton from "@/components/Boton";
import { Campo, Selector } from "@/components/Campo";
import Encabezado from "@/components/Encabezado";
import Pantalla from "@/components/Pantalla";

const RAZAS = ["Humano", "Elfo", "Enano", "Mediano", "Draconato", "Gnomo", "Semielfo", "Semiorco", "Tiefling"];
const CLASES = ["Bárbaro", "Bardo", "Clérigo", "Druida", "Guerrero", "Monje", "Paladín", "Explorador", "Pícaro", "Hechicero", "Brujo", "Mago"];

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
    <Pantalla>
      <form onSubmit={guardar} className="flex flex-col gap-4">
        <Encabezado volver={{ href: "/personajes", texto: "Mis personajes" }} titulo="Nuevo personaje" />

        <Campo etiqueta="Nombre" required maxLength={60} value={nombre}
          onChange={(e) => setNombre(e.target.value)} placeholder="Ej. Kaelen Brightforge" />

        <Selector etiqueta="Raza" required value={raza} onChange={(e) => setRaza(e.target.value)}>
          <option value="">Elige una raza</option>
          {RAZAS.map((r) => <option key={r}>{r}</option>)}
        </Selector>

        <Selector etiqueta="Clase" required value={clase} onChange={(e) => setClase(e.target.value)}>
          <option value="">Elige una clase</option>
          {CLASES.map((c) => <option key={c}>{c}</option>)}
        </Selector>

        <Campo etiqueta="Trasfondo (opcional)" maxLength={60} value={trasfondo}
          onChange={(e) => setTrasfondo(e.target.value)} placeholder="Ej. Sabio, Soldado, Criminal" />

        <div className="etiqueta mt-2">Atributos · nivel 1</div>
        <div className="grid grid-cols-2 gap-3">
          {ATRIBUTOS.map((a) => (
            <div key={a.clave} className="flex flex-col gap-1">
              <label htmlFor={`attr-${a.clave}`} className="apagado text-sm">{a.nombre}</label>
              <Campo id={`attr-${a.clave}`} type="number" min={1} max={20} value={atributos[a.clave]}
                onChange={(e) => setAtributos({ ...atributos, [a.clave]: Number(e.target.value) })} />
            </div>
          ))}
        </div>

        {error && <p className="resaltado text-center" role="alert">{error}</p>}

        <Boton type="submit" cargando={guardando}>Crear personaje</Boton>
        <Boton href="/personajes" variante="magia">Cancelar</Boton>
      </form>
    </Pantalla>
  );
}
