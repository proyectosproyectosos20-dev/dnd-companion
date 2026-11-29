"use client";

import { Suspense, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { ALINEAMIENTOS, CLASES, RAZAS, clase as buscarClase, raza as buscarRaza } from "@/lib/reglas";
import { COLORES, EMBLEMAS, simbolo } from "@/lib/apariencia";
import { useAviso } from "@/components/Avisos";
import Boton from "@/components/Boton";
import { Campo, Selector } from "@/components/Campo";
import Cargando from "@/components/Cargando";
import Emblema from "@/components/Emblema";
import SelloRaza from "@/components/SelloRaza";
import Encabezado from "@/components/Encabezado";
import Pantalla from "@/components/Pantalla";
import Tarjeta from "@/components/Tarjeta";

type Datos = {
  name: string; race: string; class: string; background: string; alignment: string;
  details: Record<string, unknown> & { color?: string; emblema?: string };
};

export default function Pagina() {
  return (
    <Suspense fallback={<Cargando />}>
      <Editar />
    </Suspense>
  );
}

function Editar() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const avisar = useAviso();
  const [supabase] = useState(createClient);
  const [d, setD] = useState<Datos | null>(null);
  const [original, setOriginal] = useState<Datos | null>(null);
  const [noEncontrado, setNoEncontrado] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [borrando, setBorrando] = useState(false);
  const [confirmar, setConfirmar] = useState("");
  const [mostrarBorrar, setMostrarBorrar] = useState(false);

  useEffect(() => {
    supabase.from("characters").select("name, race, class, background, alignment, details").eq("id", id).single()
      .then(({ data, error }) => {
        if (error || !data) { setNoEncontrado(true); return; }
        const datos = { ...data, details: data.details ?? {} } as Datos;
        setD(datos);
        setOriginal(datos);
      });
  }, [id, supabase]);

  if (noEncontrado) return (
    <Pantalla centrada>
      <p className="resaltado text-center">No se encontró este personaje.</p>
      <Boton href="/personajes" variante="piedra">Volver</Boton>
    </Pantalla>
  );
  if (!d || !original) return <Cargando />;

  const cambiar = (c: Partial<Datos>) => setD({ ...d, ...c });
  const cambiarDetalle = (c: Partial<Datos["details"]>) => setD({ ...d, details: { ...d.details, ...c } });
  const cambioReglas = d.race !== original.race || d.class !== original.class;
  // Si la raza o clase guardada no está en la lista (nombre viejo o escrito a mano), se conserva como opción.
  const razaEnLista = RAZAS.some((r) => r.nombre === d.race);
  const claseEnLista = CLASES.some((c) => c.nombre === d.class);

  async function guardar(e: React.FormEvent) {
    e.preventDefault();
    if (!d!.name.trim()) { avisar("El nombre no puede quedar vacío.", "error"); return; }
    setGuardando(true);
    const { error } = await supabase.from("characters").update({
      name: d!.name.trim(),
      race: d!.race,
      class: d!.class,
      background: d!.background.trim(),
      alignment: d!.alignment,
      details: { ...d!.details, raza: buscarRaza(d!.race)?.clave ?? null, clase: buscarClase(d!.class)?.clave ?? null },
    }).eq("id", id);
    setGuardando(false);
    if (error) { avisar("No se pudo guardar: " + error.message, "error"); return; }
    avisar("Cambios guardados.", "exito");
    router.push(`/personajes/${id}`);
  }

  async function borrar() {
    setBorrando(true);
    const { error } = await supabase.from("characters").delete().eq("id", id);
    if (error) { setBorrando(false); avisar("No se pudo borrar: " + error.message, "error"); return; }
    avisar(`${original!.name} fue borrado.`, "info");
    router.replace("/personajes");
  }

  return (
    <Pantalla>
      <Encabezado volver={{ href: `/personajes/${id}`, texto: "Volver a la hoja" }} titulo="Editar personaje" />

      <div className="flex justify-center">
        <Emblema nombre={d.name || "?"} raza={d.race} colorClave={d.details.color} emblema={d.details.emblema} tam={96} />
      </div>

      <form onSubmit={guardar} className="flex flex-col gap-4">
        <Campo etiqueta="Nombre" required maxLength={60} value={d.name} onChange={(e) => cambiar({ name: e.target.value })} />

        <Tarjeta titulo="Color">
          <div role="radiogroup" aria-label="Color" className="rejilla-44">
            {COLORES.map((c) => {
              const on = (d.details.color ?? "oro") === c.clave;
              return (
                <button key={c.clave} type="button" role="radio" aria-checked={on} aria-label={c.nombre} title={c.nombre}
                  onClick={() => cambiarDetalle({ color: c.clave })}
                  className={`muestra-color ${on ? "on" : ""}`}
                  style={{ background: `linear-gradient(150deg, ${c.claro}, ${c.oscuro})` }} />
              );
            })}
          </div>
        </Tarjeta>

        <Tarjeta titulo="Emblema">
          <div role="radiogroup" aria-label="Emblema" className="rejilla-44">
            {EMBLEMAS.map((e) => {
              const on = (d.details.emblema ?? "inicial") === e;
              return (
                <button key={e} type="button" role="radio" aria-checked={on}
                  aria-label={e === "raza" ? "Sello de raza" : e === "inicial" ? "Inicial del nombre" : `Runa ${e}`}
                  title={e === "raza" ? "Sello de raza" : undefined}
                  onClick={() => cambiarDetalle({ emblema: e })}
                  className={`mini w-full! ${on ? "brillo-on" : ""} ${e === "inicial" ? "titulo" : e === "raza" ? "p-0!" : "runa"}`}>
                  {e === "raza" ? <SelloRaza raza={d.race} tam={34} respaldo={{ nombre: d.name || "?" }} /> : simbolo(d.name || "?", e)}
                </button>
              );
            })}
          </div>
        </Tarjeta>

        <Selector etiqueta="Raza" value={d.race} onChange={(e) => cambiar({ race: e.target.value })}>
          {!razaEnLista && <option value={d.race}>{d.race || "Sin raza"}</option>}
          {RAZAS.map((r) => <option key={r.clave}>{r.nombre}</option>)}
        </Selector>

        <Selector etiqueta="Clase" value={d.class} onChange={(e) => cambiar({ class: e.target.value })}>
          {!claseEnLista && <option value={d.class}>{d.class || "Sin clase"}</option>}
          {CLASES.map((c) => <option key={c.clave}>{c.nombre}</option>)}
        </Selector>

        {cambioReglas && (
          <p className="text-sm text-[var(--gold)]" role="status">
            Cambiar raza o clase no recalcula atributos, vida ni competencias. Ajústalos luego en la hoja.
          </p>
        )}

        <Campo etiqueta="Trasfondo" maxLength={40} value={d.background} placeholder="Ej. Acólito, Soldado"
          onChange={(e) => cambiar({ background: e.target.value })} />

        <Selector etiqueta="Alineamiento" value={d.alignment} onChange={(e) => cambiar({ alignment: e.target.value })}
          ayuda="Su forma de ver el bien y el mal. Ayuda a interpretarlo, no limita lo que puede hacer.">
          <option value="">Sin decidir</option>
          {ALINEAMIENTOS.map((a) => <option key={a}>{a}</option>)}
        </Selector>

        <Boton type="submit" cargando={guardando}>Guardar cambios</Boton>
        <Boton variante="magia" href={`/personajes/${id}`}>Cancelar</Boton>
      </form>

      <div className="mt-6">
        {!mostrarBorrar ? (
          <Boton variante="peligro" onClick={() => setMostrarBorrar(true)}>Borrar personaje</Boton>
        ) : (
          <Tarjeta titulo={<span className="peligro">Borrar para siempre</span>} className="border-[var(--danger)]!">
            <p className="text-sm">
              Se borrará <b>{original.name}</b> con toda su hoja. No se puede deshacer. Si está en una sala, quedarás en ella sin personaje.
            </p>
            <Campo etiqueta={`Escribe "${original.name}" para confirmar`} value={confirmar} autoComplete="off"
              onChange={(e) => setConfirmar(e.target.value)} />
            <Boton variante="peligro" className="border-[var(--danger)]!" cargando={borrando}
              disabled={confirmar.trim() !== original.name.trim()} onClick={borrar}>
              Borrar a {original.name}
            </Boton>
            <Boton variante="magia" onClick={() => { setMostrarBorrar(false); setConfirmar(""); }}>No, mejor no</Boton>
          </Tarjeta>
        )}
      </div>
    </Pantalla>
  );
}
