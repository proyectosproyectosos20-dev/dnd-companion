"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { traducirError } from "@/lib/errores";
import Boton from "@/components/Boton";
import { Campo, CampoContrasena } from "@/components/Campo";
import Cargando from "@/components/Cargando";
import Encabezado from "@/components/Encabezado";
import Pantalla from "@/components/Pantalla";
import RedirigirConSesion from "@/components/RedirigirConSesion";
import { leerProgreso } from "@/lib/tutorial/progreso";

type Modo = "entrar" | "registro" | "recuperar";

const TITULOS: Record<Modo, string> = { entrar: "Entrar", registro: "Crear cuenta", recuperar: "Recuperar contraseña" };

export default function Pagina() {
  return (
    <Suspense fallback={<Cargando />}>
      <Login />
    </Suspense>
  );
}

function Login() {
  const router = useRouter();
  const params = useSearchParams();
  const supabase = createClient();
  const [modo, setModo] = useState<Modo>(params.get("modo") === "registro" ? "registro" : "entrar");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [exito, setExito] = useState("");
  const [cargando, setCargando] = useState(false);

  // Después de entrar, vuelve a la página que se quería abrir (solo rutas internas).
  const s = params.get("siguiente");
  const destino = s && s.startsWith("/") && !s.startsWith("//") ? s : "/personajes";

  function cambiar(m: Modo) {
    setModo(m);
    setError("");
    setExito("");
  }

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    setCargando(true);
    setError("");
    setExito("");

    if (modo === "registro") {
      const { data, error } = await supabase.auth.signUp({ email, password });
      if (error) setError(traducirError(error, "No se pudo crear la cuenta. Inténtalo otra vez."));
      else if (data.session) {
        // Cuenta nueva y tutorial sin empezar en este dispositivo: primero la bienvenida.
        const p = leerProgreso();
        const nuevo = p.estado === "pendiente" && p.hechas.length === 0;
        router.push(nuevo ? `/bienvenida${s ? `?siguiente=${encodeURIComponent(destino)}` : ""}` : destino);
        return;
      }
      else setExito("Te enviamos un correo para confirmar tu cuenta.");
    } else if (modo === "entrar") {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) setError(traducirError(error, "No se pudo entrar. Inténtalo otra vez."));
      else { router.push(destino); return; }
    } else {
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/nueva-contrasena`,
      });
      if (error) setError(traducirError(error, "No se pudo enviar el correo. Inténtalo otra vez."));
      else setExito("Si hay una cuenta con ese correo, te llegará un enlace para poner una contraseña nueva. Revisa también la carpeta de spam.");
    }
    setCargando(false);
  }

  return (
    <Pantalla centrada>
      <RedirigirConSesion a={destino} />
      <form onSubmit={enviar} className="flex flex-col gap-4">
        <Encabezado centrado titulo={TITULOS[modo]} />
        {modo === "recuperar" && (
          <p className="apagado text-center">Escribe tu correo y te enviaremos un enlace para crear una contraseña nueva.</p>
        )}

        <Campo type="email" placeholder="Correo" aria-label="Correo" required autoComplete="email"
          value={email} onChange={(e) => setEmail(e.target.value)} />
        {modo !== "recuperar" && (
          <CampoContrasena placeholder="Contraseña (mínimo 6)" aria-label="Contraseña" required minLength={6}
            autoComplete={modo === "entrar" ? "current-password" : "new-password"}
            value={password} onChange={(e) => setPassword(e.target.value)} />
        )}
        {modo === "entrar" && (
          <button type="button" className="resaltado toque -my-2 self-end text-sm" onClick={() => cambiar("recuperar")}>
            Olvidé mi contraseña
          </button>
        )}

        {error && <p className="peligro text-center" role="alert">{error}</p>}
        {exito && <p className="resaltado text-center" role="status">{exito}</p>}

        <Boton type="submit" cargando={cargando}>
          {modo === "entrar" ? "Entrar" : modo === "registro" ? "Crear cuenta" : "Enviar enlace"}
        </Boton>

        {modo === "recuperar" ? (
          <Boton variante="magia" onClick={() => cambiar("entrar")}>Volver a entrar</Boton>
        ) : (
          <Boton variante="magia" onClick={() => cambiar(modo === "entrar" ? "registro" : "entrar")}>
            {modo === "entrar" ? "No tengo cuenta" : "Ya tengo cuenta"}
          </Boton>
        )}
        <Link href="/" className="apagado toque self-center">Volver al inicio</Link>
      </form>
    </Pantalla>
  );
}
