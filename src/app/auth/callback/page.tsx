"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import Boton from "@/components/Boton";
import Cargando from "@/components/Cargando";
import Encabezado from "@/components/Encabezado";
import Pantalla from "@/components/Pantalla";
import { leerProgreso } from "@/lib/tutorial/progreso";
import { destinoSeguro } from "@/lib/rutas";

// Aquí vuelve la persona después de entrar con Google o de tocar el enlace
// "Confirma tu correo". Supabase lee el código de la URL y abre la sesión solo
// (al crear el cliente); esta página espera esa sesión y decide a dónde ir.
export default function Pagina() {
  return (
    <Suspense fallback={<Cargando texto="Entrando..." />}>
      <Callback />
    </Suspense>
  );
}

function Callback() {
  const router = useRouter();
  const params = useSearchParams();
  const [supabase] = useState(createClient);
  const [fallo, setFallo] = useState(false);

  useEffect(() => {
    let vivo = true;
    (async () => {
      const destino = destinoSeguro(params.get("siguiente"));
      // Google o Supabase pueden devolver un error en la URL (por ejemplo, si se canceló).
      if (params.get("error") || params.get("error_description")) { setFallo(true); return; }

      // getSession espera a que el cliente termine de canjear el código de la URL.
      const { data } = await supabase.auth.getSession();
      if (!vivo) return;
      const usuario = data.session?.user;
      if (!usuario) { setFallo(true); return; }

      // Cuenta recién creada (menos de un día) y tutorial sin empezar en este
      // dispositivo: primero la bienvenida, una sola vez por cuenta.
      const marca = `dicehall:bienvenida:${usuario.id}`;
      const p = leerProgreso();
      const reciente = Date.now() - new Date(usuario.created_at).getTime() < 24 * 60 * 60 * 1000;
      if (reciente && p.estado === "pendiente" && p.hechas.length === 0 && !localStorage.getItem(marca)) {
        localStorage.setItem(marca, "1");
        router.replace(`/bienvenida?siguiente=${encodeURIComponent(destino)}`);
      } else {
        router.replace(destino);
      }
    })();
    return () => { vivo = false; };
  }, [supabase, params, router]);

  if (!fallo) return <Cargando texto="Entrando..." />;

  return (
    <Pantalla centrada>
      <Encabezado centrado titulo="No pudimos entrar" />
      <p className="apagado text-center">
        Puede que el enlace haya vencido, que ya se haya usado o que se abriera en otro navegador.
        Si venías de confirmar tu correo, seguramente ya quedó confirmado: entra con tu correo y contraseña.
      </p>
      <Boton href="/login">Ir a entrar</Boton>
    </Pantalla>
  );
}
