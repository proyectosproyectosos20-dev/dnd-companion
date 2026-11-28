"use client";

import { useEffect, useSyncExternalStore } from "react";
import { usePathname } from "next/navigation";
import { escucharInstalacion, instalar, puedeInstalar, suscribir } from "@/lib/instalar";
import Boton from "./Boton";

// Se monta una vez en el layout: registra el service worker y prepara la instalación.
export function RegistrarApp() {
  useEffect(() => {
    escucharInstalacion();
    // En desarrollo no se registra, para que los cambios se vean al instante.
    if (process.env.NODE_ENV === "production" && "serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch(() => {});
    }
  }, []);
  return null;
}

// Botón "Instalar app": solo aparece cuando Chrome permite instalar.
export function BotonInstalar() {
  const disponible = useSyncExternalStore(suscribir, puedeInstalar, () => false);
  if (!disponible) return null;
  return <Boton variante="piedra" onClick={() => instalar()}>Instalar app</Boton>;
}

const enLinea = () => navigator.onLine;
const suscribirRed = (f: () => void) => {
  window.addEventListener("online", f);
  window.addEventListener("offline", f);
  return () => { window.removeEventListener("online", f); window.removeEventListener("offline", f); };
};

// Franja arriba cuando se pierde internet.
export function AvisoSinConexion() {
  const conectado = useSyncExternalStore(suscribirRed, enLinea, () => true);
  const ruta = usePathname();
  if (conectado) return null;
  // El modo rápido y los dados guardan en el dispositivo: ahí sí se guarda todo sin internet.
  const local = ruta.startsWith("/rapido") || ruta.startsWith("/dados");
  return (
    <div className="sin-red" role="status">
      {local ? "Sin conexión · tranquilo: aquí todo se guarda en este dispositivo" : "Sin conexión · los cambios no se guardarán hasta que vuelva internet"}
    </div>
  );
}
