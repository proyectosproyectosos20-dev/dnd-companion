"use client";

import Link from "next/link";
import Tarjeta from "@/components/Tarjeta";
import type { Bloque } from "@/lib/tutorial/tipos";
import { BloquePregunta, BloquePruebalo, BloqueTuPersonaje } from "./BloquesInteractivos";
import Encuentro from "./Encuentro";

// Piezas con las que se arma cada lección de la Senda. Bloques elige la que toca según el tipo.
// Los interactivos (pruebalo, pregunta, tuPersonaje) están en BloquesInteractivos.tsx.

/**
 * Pinta un texto de lección:
 * - las runas (ᚠ…) van con la letra rúnica, porque la del texto no las tiene;
 * - **así** se resalta una palabra (en negrita y dorado);
 * - los saltos de línea ("\n") se respetan (clase .leccion-lineas).
 */
export function conRunas(texto: string) {
  return texto.split(/(\*\*[^*]+\*\*)/).flatMap((parte, i) => {
    if (/^\*\*[^*]+\*\*$/.test(parte)) return [<b key={`b${i}`} className="resaltado">{parte.slice(2, -2)}</b>];
    return parte.split(/([\u16A0-\u16FF]+)/).map((trozo, j) =>
      /[\u16A0-\u16FF]/.test(trozo) ? <span key={`${i}-${j}`} className="runa resaltado" aria-hidden>{trozo}</span> : trozo);
  });
}

/** Párrafo normal. */
export function BloqueTexto({ texto }: { texto: string }) {
  return <p className="leccion-texto leccion-lineas">{conRunas(texto)}</p>;
}

/** Una escena de juego que muestra la regla en acción. */
export function BloqueEjemplo({ titulo, texto }: { titulo: string; texto: string }) {
  return (
    <Tarjeta titulo={<><span className="runa mr-2" aria-hidden>ᛟ</span>{titulo}</>} className="leccion-ejemplo">
      <p className="leccion-lineas italic">{conRunas(texto)}</p>
    </Tarjeta>
  );
}

/** La regla en una frase, destacada con la runa del capítulo. */
export function BloqueRegla({ texto, runa }: { texto: string; runa: string }) {
  return (
    <div className="leccion-regla" role="note" aria-label="Regla">
      <span className="runa leccion-regla-runa" aria-hidden>{runa}</span>
      <p className="leccion-lineas">{conRunas(texto)}</p>
    </div>
  );
}

/** Cómo se hace eso mismo en Dicehall, con enlace a la pantalla si lo trae. */
export function BloqueEnApp({ texto, href }: { texto: string; href?: string }) {
  return (
    <div className="leccion-enapp">
      <span className="etiqueta resaltado">En Dicehall</span>
      <p className="leccion-lineas">{conRunas(texto)}</p>
      {href && <Link href={href} className="resaltado toque self-start">Ir a verlo ›</Link>}
    </div>
  );
}

/** Pinta los bloques de una lección en orden. */
export default function Bloques({ bloques, runa, leccionId }: { bloques: Bloque[]; runa: string; leccionId?: string }) {
  return (
    <div className="flex flex-col gap-4">
      {bloques.map((b, i) => {
        switch (b.tipo) {
          case "texto": return <BloqueTexto key={i} texto={b.texto} />;
          case "ejemplo": return <BloqueEjemplo key={i} titulo={b.titulo} texto={b.texto} />;
          case "regla": return <BloqueRegla key={i} texto={b.texto} runa={runa} />;
          case "enApp": return <BloqueEnApp key={i} texto={b.texto} href={b.href} />;
          case "pruebalo": return <BloquePruebalo key={i} formula={b.formula} etiqueta={b.etiqueta} modo={b.modo} explicar={b.explicar} />;
          case "pregunta": return <BloquePregunta key={i} pregunta={b.pregunta} opciones={b.opciones} correcta={b.correcta} porque={b.porque} />;
          case "tuPersonaje": return <BloqueTuPersonaje key={i} texto={b.texto} />;
          case "encuentro": return <Encuentro key={i} leccionId={leccionId} />;
          default: return null;
        }
      })}
    </div>
  );
}
