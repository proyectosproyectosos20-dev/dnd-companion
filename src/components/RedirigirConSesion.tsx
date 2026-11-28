"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

// Si ya hay una sesión guardada en este dispositivo, salta directo a `a`.
export default function RedirigirConSesion({ a }: { a: string }) {
  const router = useRouter();
  useEffect(() => {
    createClient().auth.getSession().then(({ data }) => {
      if (data.session) router.replace(a);
    });
  }, [a, router]);
  return null;
}
