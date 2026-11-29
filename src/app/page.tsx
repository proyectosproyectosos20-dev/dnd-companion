import Boton from "@/components/Boton";
import Pantalla from "@/components/Pantalla";
import RedirigirConSesion from "@/components/RedirigirConSesion";
import { BotonInstalar } from "@/components/AppInstalable";

export default function Home() {
  return (
    <Pantalla centrada>
      <RedirigirConSesion a="/personajes" />
      <svg width="150" height="150" viewBox="0 0 210 210" aria-label="Sello de Dicehall" className="self-center">
        <path d="M105 8 A97 97 0 0 1 200 90 M205 115 A100 100 0 0 1 120 202 M90 204 A98 98 0 0 1 12 120 M8 92 A98 98 0 0 1 80 12" fill="none" stroke="#cfa74f" strokeWidth="2.5" strokeLinecap="round" />
        <polygon points="105,60 144,128 66,123" fill="none" stroke="#86e0d4" strokeWidth="2.5" strokeLinejoin="round" />
      </svg>
      <div className="text-center">
        <h1 className="titulo text-5xl">Dicehall</h1>
        <div className="runas-adorno" aria-hidden>ᚢ ᚱ ᛁ ᚨ ᛞ ᚠ</div>
      </div>
      <p className="apagado mb-2 text-center text-lg italic">Tu mesa de D&amp;D, en persona o a distancia.</p>
      <Boton href="/login">Entrar</Boton>
      <Boton href="/login?modo=registro" variante="piedra">Crear cuenta</Boton>
      <Boton href="/rapido" variante="magia">Jugar rápido, sin cuenta</Boton>
      <BotonInstalar />
      <Boton href="/como-jugar" variante="magia">¿Cómo se juega?</Boton>
    </Pantalla>
  );
}
