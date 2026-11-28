import Encabezado from "@/components/Encabezado";
import Pantalla from "@/components/Pantalla";

export const metadata = { title: "Sin conexión · Dicehall" };

// La muestra el service worker cuando no hay internet y la página pedida no está guardada.
export default function SinConexion() {
  return (
    <Pantalla centrada>
      <svg width="110" height="110" viewBox="0 0 210 210" aria-hidden className="self-center opacity-60">
        <path d="M105 8 A97 97 0 0 1 200 90 M205 115 A100 100 0 0 1 120 202 M90 204 A98 98 0 0 1 12 120 M8 92 A98 98 0 0 1 80 12" fill="none" stroke="#cfa74f" strokeWidth="2.5" strokeLinecap="round" />
        <polygon points="105,60 144,128 66,123" fill="none" stroke="#86e0d4" strokeWidth="2.5" strokeLinejoin="round" />
      </svg>
      <Encabezado centrado titulo="Sin conexión" />
      <p className="apagado text-center">
        Las runas no alcanzan el servidor. Revisa tu wifi o tus datos y vuelve a intentarlo.
      </p>
      <p className="apagado text-center text-sm">
        Mientras tanto puedes jugar en modo rápido: dados y hoja temporal funcionan sin internet.
      </p>
      {/* Enlaces normales (no de Next.js) para forzar una carga completa al volver la red. */}
      {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
      <a href="/" className="btn btn-oro">Reintentar</a>
      <a href="/rapido" className="btn btn-piedra">Jugar rápido</a>
    </Pantalla>
  );
}
