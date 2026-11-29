import Link from "next/link";
import Emblema from "@/components/Emblema";
import MarcoRaza from "@/components/MarcoRaza";
import { color } from "@/lib/apariencia";
import { selloDeRaza } from "@/lib/razas/sellos";
import type { Pj } from "./hoja";

type Props = {
  pj: Pj;
  volver?: { href: string; texto: string };
  /** Si llega, el retrato y el botón "Editar" llevan a editar el personaje. */
  enlaceEditar?: string;
};

// Cabecera tipo retrato de la hoja: el marco de la raza con el sello (o el emblema que
// eligió el jugador), la runa de la raza de marca de agua, el nombre, raza · clase y el
// nivel en una piedra. El color del personaje es el filo fino alrededor del sello.
export default function CabeceraPj({ pj, volver, enlaceEditar }: Props) {
  const sello = selloDeRaza(pj.race);
  const c = color(pj.details?.color);
  const emblema = pj.details?.emblema;
  // Con el emblema "raza" (o sin sello conocido) va el sello; si eligió inicial o runa, su emblema.
  const interior = emblema && emblema !== "raza"
    ? <Emblema nombre={pj.name} colorClave={pj.details?.color} emblema={emblema} raza={pj.race} tam={77} />
    : undefined;

  const retrato = (
    <div className="cabecera-pj-retrato">
      {sello && <span className="cabecera-pj-marca runa" aria-hidden>{sello.runa}</span>}
      <MarcoRaza raza={pj.race} tam={160}>{interior}</MarcoRaza>
      <span className="cabecera-pj-filo" aria-hidden style={{ borderColor: c.claro }} />
    </div>
  );

  return (
    <header>
      {volver && (
        <Link href={volver.href} className="volver">
          <span aria-hidden>←</span> {volver.texto}
        </Link>
      )}
      <div className="cabecera-pj-fila">
        {enlaceEditar ? <Link href={enlaceEditar} aria-hidden tabIndex={-1}>{retrato}</Link> : retrato}
        <div className="min-w-0 flex-1">
          <h1 className="titulo text-3xl break-words">{pj.name}</h1>
          <div className="etiqueta mt-1">{[pj.race, pj.class].filter(Boolean).join(" · ") || "Aventurero"}</div>
          <div className="cabecera-pj-nivel">
            <span className="emblema pa" style={{ width: 38, height: 38, background: "linear-gradient(150deg, #e4c26a, #8a6a28)" }}>
              <span className="pa">{pj.level}</span>
            </span>
            <span className="etiqueta apagado">Nivel</span>
          </div>
          {enlaceEditar && (
            <Link href={enlaceEditar} className="resaltado toque text-sm" aria-label="Editar personaje">Editar ›</Link>
          )}
        </div>
      </div>
    </header>
  );
}
