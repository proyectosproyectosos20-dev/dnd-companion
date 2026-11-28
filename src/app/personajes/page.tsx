"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export default function Personajes() {
  const router = useRouter();
  const supabase = createClient();
  const [email, setEmail] = useState("");

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      if (!data.user) router.push("/login");
      else setEmail(data.user.email ?? "");
    });
  }, []);

  async function salir() {
    await supabase.auth.signOut();
    router.push("/");
  }

  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-4 px-8">
      <h1 className="titulo text-4xl">Mis personajes</h1>
      <p style={{ color: "var(--muted)" }}>Sesión iniciada como {email}</p>
      <button className="btn btn-piedra max-w-sm" onClick={salir}>Salir</button>
    </main>
  );
}