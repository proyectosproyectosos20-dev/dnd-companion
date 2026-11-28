"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import Boton from "@/components/Boton";
import { Campo } from "@/components/Campo";
import Encabezado from "@/components/Encabezado";
import Pantalla from "@/components/Pantalla";

// Después de entrar, vuelve a la página que se quería abrir (solo rutas internas).
function destino() {
  const s = new URLSearchParams(window.location.search).get("siguiente");
  return s && s.startsWith("/") && !s.startsWith("//") ? s : "/personajes";
}

export default function Login() {
  const router = useRouter();
  const supabase = createClient();
  const [modo, setModo] = useState<"entrar" | "registro">("entrar");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [mensaje, setMensaje] = useState("");
  const [cargando, setCargando] = useState(false);

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    setCargando(true);
    setMensaje("");

    if (modo === "registro") {
      const { data, error } = await supabase.auth.signUp({ email, password });
      if (error) setMensaje("No se pudo crear la cuenta: " + error.message);
      else if (data.session) router.push(destino());
      else setMensaje("Te enviamos un correo para confirmar tu cuenta.");
    } else {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) setMensaje("Correo o contraseña incorrectos.");
      else router.push(destino());
    }
    setCargando(false);
  }

  return (
    <Pantalla centrada>
      <form onSubmit={enviar} className="flex flex-col gap-4">
        <Encabezado centrado titulo={modo === "entrar" ? "Entrar" : "Crear cuenta"} />
        <Campo type="email" placeholder="Correo" aria-label="Correo" required autoComplete="email"
          value={email} onChange={(e) => setEmail(e.target.value)} />
        <Campo type="password" placeholder="Contraseña (mínimo 6)" aria-label="Contraseña" required minLength={6}
          autoComplete={modo === "entrar" ? "current-password" : "new-password"}
          value={password} onChange={(e) => setPassword(e.target.value)} />
        <Boton type="submit" cargando={cargando}>{modo === "entrar" ? "Entrar" : "Crear cuenta"}</Boton>
        {mensaje && <p className="resaltado text-center" role="alert">{mensaje}</p>}
        <Boton variante="magia" onClick={() => setModo(modo === "entrar" ? "registro" : "entrar")}>
          {modo === "entrar" ? "No tengo cuenta" : "Ya tengo cuenta"}
        </Boton>
        <Link href="/" className="apagado text-center">Volver al inicio</Link>
      </form>
    </Pantalla>
  );
}
