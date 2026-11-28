// Guarda el aviso de instalación de Chrome ("beforeinstallprompt") para mostrar
// un botón "Instalar app" cuando queramos, en vez del aviso automático.

type AvisoInstalacion = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: "accepted" | "dismissed" }> };

let aviso: AvisoInstalacion | null = null;
const oyentes = new Set<() => void>();
const avisar = () => oyentes.forEach((f) => f());

export function escucharInstalacion() {
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    aviso = e as AvisoInstalacion;
    avisar();
  });
  window.addEventListener("appinstalled", () => { aviso = null; avisar(); });
}

export const suscribir = (f: () => void) => { oyentes.add(f); return () => { oyentes.delete(f); }; };
export const puedeInstalar = () => aviso !== null;

export async function instalar() {
  if (!aviso) return false;
  await aviso.prompt();
  const { outcome } = await aviso.userChoice;
  aviso = null;
  avisar();
  return outcome === "accepted";
}
