"use client";

import { useSincronizacion } from "@/lib/tutorial/progreso";

// Invisible: en las páginas con sesión, mezcla el progreso del tutorial del dispositivo con
// el de la cuenta (al cargar, al entrar y cuando vuelve la red). No pinta nada.
export default function SincronizarTutorial() {
  useSincronizacion();
  return null;
}
