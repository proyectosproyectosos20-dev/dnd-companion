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
import { destinoSeguro, urlCallback } from "@/lib/rutas";

type Modo = "entrar" | "registro" | "recuperar";

// El botón de Google solo aparece cuando ya está configurado en Supabase
// (variable NEXT_PUBLIC_LOGIN_GOOGLE = "1" en .env.local y en Vercel).
const GOOGLE_ACTIVO = process.env.NEXT_PUBLIC_LOGIN_GOOGLE === "1";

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
  const [conGoogle, setConGoogle] = useState(false);
  // Se ofrece "Reenviar correo" si la cuenta existe pero aún no confirmó el correo.
  const [sinConfirmar, setSinConfirmar] = useState(false);

  // Después de entrar, vuelve a la página que se quería abrir (solo rutas internas).
  const s = params.get("siguiente");
  const destino = destinoSeguro(s);

  function cambiar(m: Modo) {
    setModo(m);
    setError("");
    setExito("");
    setSinConfirmar(false);
  }

  async function entrarConGoogle() {
    setConGoogle(true);
    setError("");
    // Supabase lleva a la página de Google y luego vuelve a /auth/callback.
    const { error } = await supabase.auth.signInWithOAuth({ provider: "google", options: { redirectTo: urlCallback(destino) } });
    if (error) { setError(traducirError(error, "No se pudo entrar con Google. Inténtalo otra vez.")); setConGoogle(false); }
  }

  async function reenviar() {
    setCargando(true);
    const { error } = await supabase.auth.resend({ type: "signup", email, options: { emailRedirectTo: urlCallback(destino) } });
    setCargando(false);
    if (error) setError(traducirError(error, "No se pudo reenviar el correo. Inténtalo otra vez."));
    else { setError(""); setSinConfirmar(false); setExito("Te reenviamos el correo. Revisa también la carpeta de spam."); }
  }

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    setCargando(true);
    setError("");
    setExito("");
    setSinConfirmar(false);

    if (modo === "registro") {
      const { data, error } = await supabase.auth.signUp({ email, password, options: { emailRedirectTo: urlCallback(destino) } });
      if (error) setError(traducirError(error, "No se pudo crear la cuenta. Inténtalo otra vez."));
      else if (data.session) {
        // Cuenta nueva y tutorial sin empezar en este dispositivo: primero la bienvenida.
        const p = leerProgreso();
        const nuevo = p.estado === "pendiente" && p.hechas.length === 0;
        router.push(nuevo ? `/bienvenida${s ? `?siguiente=${encodeURIComponent(destino)}` : ""}` : destino);
        return;
      }
      else setExito("¡Casi listo! Te enviamos un correo: toca el enlace para confirmar tu cuenta. Revisa también la carpeta de spam.");
    } else if (modo === "entrar") {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) {
        setError(traducirError(error, "No se pudo entrar. Inténtalo otra vez."));
        setSinConfirmar(error.code === "email_not_confirmed" || /not confirmed/i.test(error.message));
      }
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
        {sinConfirmar && (
          <button type="button" className="resaltado toque -my-2 self-center text-sm" onClick={reenviar}>
            Reenviar el correo de confirmación
          </button>
        )}
        {exito && <p className="resaltado text-center" role="status">{exito}</p>}

        <Boton type="submit" cargando={cargando}>
          {modo === "entrar" ? "Entrar" : modo === "registro" ? "Crear cuenta" : "Enviar enlace"}
        </Boton>

        {modo !== "recuperar" && GOOGLE_ACTIVO && (
          <>
            <div className="separador-o apagado text-sm" aria-hidden><span>o</span></div>
            <Boton variante="piedra" cargando={conGoogle} onClick={entrarConGoogle}>
              <span className="flex items-center justify-center gap-2"><IconoGoogle /> Continuar con Google</span>
            </Boton>
          </>
        )}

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

/** Logo de Google (los 4 colores oficiales), decorativo. */
function IconoGoogle() {
  return (
    <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden>
      <path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9 3.5l6.7-6.7C35.6 2.4 30.2 0 24 0 14.6 0 6.6 5.4 2.7 13.2l7.8 6.1C12.4 13.6 17.7 9.5 24 9.5z" />
      <path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.6 3-2.3 5.5-4.8 7.2l7.6 5.9c4.4-4.1 7-10.2 7-17.6z" />
      <path fill="#FBBC05" d="M10.5 28.7c-.5-1.4-.8-3-.8-4.7s.3-3.2.8-4.7l-7.8-6.1C1 16.6 0 20.2 0 24s1 7.4 2.7 10.8l7.8-6.1z" />
      <path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.6-5.9c-2.1 1.4-4.9 2.3-8.3 2.3-6.3 0-11.6-4.1-13.5-9.8l-7.8 6.1C6.6 42.6 14.6 48 24 48z" />
    </svg>
  );
}
