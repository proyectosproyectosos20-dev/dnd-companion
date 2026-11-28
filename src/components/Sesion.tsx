"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import type { User } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/client";
import Cargando from "./Cargando";

const Contexto = createContext<User | null>(null);

// Usuario con sesión iniciada. Solo se puede usar dentro de las páginas privadas.
export function useUsuario() {
  const u = useContext(Contexto);
  if (!u) throw new Error("useUsuario debe usarse dentro de <Guardian>");
  return u;
}

// Protege todas las páginas privadas en un solo lugar: si no hay sesión,
// manda a /login y recuerda a qué página se quería ir.
export function Guardian({ children }: { children: ReactNode }) {
  const router = useRouter();
  const ruta = usePathname();
  const [usuario, setUsuario] = useState<User | null>(null);

  useEffect(() => {
    const supabase = createClient();
    const aLogin = () => router.replace(`/login?siguiente=${encodeURIComponent(window.location.pathname)}`);

    // getSession lee la sesión guardada en el dispositivo (funciona sin internet).
    // Los datos siguen protegidos en Supabase por RLS aunque alguien manipule esto.
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) setUsuario(data.session.user);
      else aLogin();
    });
    const { data: escucha } = supabase.auth.onAuthStateChange((evento, sesion) => {
      if (evento === "SIGNED_OUT") { setUsuario(null); router.replace("/"); }
      else if (sesion) setUsuario((u) => (u?.id === sesion.user.id ? u : sesion.user));
    });
    return () => escucha.subscription.unsubscribe();
  }, [router]);

  if (!usuario) return <Cargando texto={ruta.startsWith("/salas") ? "Abriendo la sala..." : "Cargando..."} />;
  return <Contexto.Provider value={usuario}>{children}</Contexto.Provider>;
}
