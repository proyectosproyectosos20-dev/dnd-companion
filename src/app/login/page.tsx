"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";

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
      else if (data.session) router.push("/personajes");
      else setMensaje("Te enviamos un correo para confirmar tu cuenta.");
    } else {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) setMensaje("Correo o contraseña incorrectos.");
      else router.push("/personajes");
    }
    setCargando(false);
  }

  return (
    <main className="flex min-h-screen flex-col items-center justify-center px-8">
      <form onSubmit={enviar} className="flex w-full max-w-sm flex-col gap-4">
        <h1 className="titulo text-center text-4xl">
          {modo === "entrar" ? "Entrar" : "Crear cuenta"}
        </h1>
        <input className="campo" type="email" placeholder="Correo" required
          value={email} onChange={(e) => setEmail(e.target.value)} />
        <input className="campo" type="password" placeholder="Contraseña (mínimo 6)" required minLength={6}
          value={password} onChange={(e) => setPassword(e.target.value)} />
        <button className="btn btn-oro" type="submit" disabled={cargando}>
          {cargando ? "Un momento..." : modo === "entrar" ? "Entrar" : "Crear cuenta"}
        </button>
        {mensaje && <p className="text-center" style={{ color: "var(--teal)" }}>{mensaje}</p>}
        <button type="button" className="btn btn-magia"
          onClick={() => setModo(modo === "entrar" ? "registro" : "entrar")}>
          {modo === "entrar" ? "No tengo cuenta" : "Ya tengo cuenta"}
        </button>
        <Link href="/" className="text-center" style={{ color: "var(--muted)" }}>Volver al inicio</Link>
      </form>
    </main>
  );
}