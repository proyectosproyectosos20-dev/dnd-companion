"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { traducirError } from "@/lib/errores";
import { useAviso } from "@/components/Avisos";
import Boton from "@/components/Boton";
import { CampoContrasena } from "@/components/Campo";
import Cargando from "@/components/Cargando";
import Encabezado from "@/components/Encabezado";
import Pantalla from "@/components/Pantalla";

// Aquí llega el enlace del correo "Recuperar contraseña". Supabase abre una sesión
// temporal con el código del enlace y desde ella se guarda la contraseña nueva.
export default function NuevaContrasena() {
  const router = useRouter();
  const avisar = useAviso();
  const [supabase] = useState(createClient);
  const [estado, setEstado] = useState<"esperando" | "listo" | "invalido">("esperando");
  const [password, setPassword] = useState("");
  const [repetir, setRepetir] = useState("");
  const [error, setError] = useState("");
  const [cargando, setCargando] = useState(false);

  useEffect(() => {
    const { data: escucha } = supabase.auth.onAuthStateChange((evento, sesion) => {
      if (sesion && (evento === "PASSWORD_RECOVERY" || evento === "SIGNED_IN" || evento === "INITIAL_SESSION")) setEstado("listo");
    });
    // Si en unos segundos no hay sesión, el enlace venció o se abrió en otro navegador.
    const espera = setTimeout(async () => {
      const { data } = await supabase.auth.getSession();
      setEstado(data.session ? "listo" : "invalido");
    }, 4000);
    return () => { escucha.subscription.unsubscribe(); clearTimeout(espera); };
  }, [supabase]);

  async function guardar(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (password !== repetir) { setError("Las dos contraseñas no son iguales."); return; }
    setCargando(true);
    const { error } = await supabase.auth.updateUser({ password });
    setCargando(false);
    if (error) setError(traducirError(error, "No se pudo guardar la contraseña. Inténtalo otra vez."));
    else { avisar("Contraseña nueva guardada.", "exito"); router.replace("/personajes"); }
  }

  if (estado === "esperando") return <Cargando texto="Revisando el enlace..." />;

  if (estado === "invalido") return (
    <Pantalla centrada>
      <Encabezado centrado titulo="Enlace no válido" />
      <p className="apagado text-center">
        El enlace venció, ya se usó o se abrió en otro navegador. Pide uno nuevo y ábrelo en este mismo dispositivo.
      </p>
      <Boton href="/login">Volver a entrar</Boton>
    </Pantalla>
  );

  return (
    <Pantalla centrada>
      <form onSubmit={guardar} className="flex flex-col gap-4">
        <Encabezado centrado titulo="Contraseña nueva" />
        <CampoContrasena placeholder="Contraseña nueva (mínimo 6)" aria-label="Contraseña nueva" required minLength={6}
          autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} />
        <CampoContrasena placeholder="Repite la contraseña" aria-label="Repite la contraseña" required minLength={6}
          autoComplete="new-password" value={repetir} onChange={(e) => setRepetir(e.target.value)} />
        {error && <p className="peligro text-center" role="alert">{error}</p>}
        <Boton type="submit" cargando={cargando}>Guardar contraseña</Boton>
      </form>
    </Pantalla>
  );
}
