"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { useAviso } from "@/components/Avisos";
import Boton from "@/components/Boton";
import { Campo } from "@/components/Campo";
import Cargando from "@/components/Cargando";
import Encabezado from "@/components/Encabezado";
import Pantalla from "@/components/Pantalla";
import { useUsuario } from "@/components/Sesion";
import { BotonInstalar } from "@/components/AppInstalable";
import { olvidarRecorrido } from "@/components/Recorrido";
import Tarjeta from "@/components/Tarjeta";
import TarjetaSenda from "@/components/tutorial/TarjetaSenda";

export default function Perfil() {
  const usuario = useUsuario();
  const supabase = createClient();
  const avisar = useAviso();
  const [nombre, setNombre] = useState("");
  const [guardado, setGuardado] = useState("");
  const [cuentas, setCuentas] = useState({ personajes: 0, salas: 0 });
  const [cargando, setCargando] = useState(true);
  const [ocupado, setOcupado] = useState(false);

  useEffect(() => {
    async function cargar() {
      const [perfil, pjs, salas] = await Promise.all([
        supabase.from("profiles").select("display_name").eq("id", usuario.id).single(),
        supabase.from("characters").select("id", { count: "exact", head: true }).eq("owner_id", usuario.id),
        supabase.from("campaigns").select("id", { count: "exact", head: true }),
      ]);
      const n = perfil.data?.display_name ?? "";
      setNombre(n);
      setGuardado(n);
      setCuentas({ personajes: pjs.count ?? 0, salas: salas.count ?? 0 });
      if (perfil.error || pjs.error || salas.error) avisar("No se pudieron cargar todos tus datos. Revisa tu conexión.", "error");
      setCargando(false);
    }
    cargar();
  }, [usuario.id]);

  async function guardarNombre(e: React.FormEvent) {
    e.preventDefault();
    const n = nombre.trim();
    if (!n) return;
    setOcupado(true);
    const { error } = await supabase.from("profiles").update({ display_name: n }).eq("id", usuario.id);
    setOcupado(false);
    if (error) avisar("No se pudo guardar tu nombre: " + error.message, "error");
    else { setGuardado(n); avisar("Nombre guardado.", "exito"); }
  }

  async function salir() {
    await supabase.auth.signOut(); // el guardián de sesión nos lleva al inicio
  }

  if (cargando) return <Cargando />;

  return (
    <Pantalla>
      <Encabezado centrado titulo="Perfil" />

      <div className="grid grid-cols-2 gap-2">
        <Tarjeta href="/personajes" className="items-center gap-0! text-center!">
          <div className="numero text-3xl">{cuentas.personajes}</div>
          <div className="etiqueta">{cuentas.personajes === 1 ? "Personaje" : "Personajes"}</div>
        </Tarjeta>
        <Tarjeta href="/salas" className="items-center gap-0! text-center!">
          <div className="numero text-3xl">{cuentas.salas}</div>
          <div className="etiqueta">{cuentas.salas === 1 ? "Sala" : "Salas"}</div>
        </Tarjeta>
      </div>

      <form onSubmit={guardarNombre}>
        <Tarjeta titulo="Tu nombre en las salas">
          <Campo maxLength={30} required aria-label="Tu nombre visible" value={nombre}
            onChange={(e) => setNombre(e.target.value)}
            ayuda="Así te verán los demás. Usa un apodo, no tu nombre completo." />
          <Boton type="submit" variante="piedra" cargando={ocupado}
            disabled={!nombre.trim() || nombre.trim() === guardado}>Guardar nombre</Boton>
        </Tarjeta>
      </form>

      <Tarjeta titulo="Cuenta">
        <div>
          <div className="apagado text-sm">Correo (solo lo ves tú)</div>
          <div className="break-all">{usuario.email}</div>
        </div>
      </Tarjeta>

      <TarjetaSenda />

      <Tarjeta titulo="Ayuda">
        <Boton href="/como-jugar" variante="piedra">Cómo jugar (guía para principiantes)</Boton>
        <Boton variante="magia" onClick={() => { olvidarRecorrido("hoja"); avisar("Listo: verás el recorrido la próxima vez que abras una hoja.", "exito"); }}>
          Repetir el recorrido de la hoja
        </Boton>
      </Tarjeta>

      <BotonInstalar />
      <Boton variante="peligro" onClick={salir}>Cerrar sesión</Boton>
    </Pantalla>
  );
}
