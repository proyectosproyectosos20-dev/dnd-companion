"use client";

import Link from "next/link";
import Boton from "@/components/Boton";
import { CAPITULOS } from "@/lib/tutorial/contenido";
import { useProgresoTutorial } from "@/lib/tutorial/progreso";

// Medidas del camino (en píxeles de alto; el ancho va en % para adaptarse a la pantalla).
const ALTO_CAPITULO = 84;
const ALTO_LECCION = 112;
const CENTRO_PIEDRA = 40; // centro vertical de la piedra dentro de su fila
// Las piedras serpentean: centro, derecha, centro, izquierda…
const COLUMNAS = [50, 74, 50, 26];

type Fila =
  | { tipo: "capitulo"; y: number; capitulo: (typeof CAPITULOS)[number] }
  | { tipo: "leccion"; y: number; x: number; id: string; titulo: string; runa: string; n: number };

/** Coloca capítulos y lecciones uno debajo de otro y calcula dónde va cada piedra. */
function filas(): { lista: Fila[]; alto: number } {
  const lista: Fila[] = [];
  let y = 0;
  let n = 0;
  for (const capitulo of CAPITULOS) {
    lista.push({ tipo: "capitulo", y, capitulo });
    y += ALTO_CAPITULO;
    for (const l of capitulo.lecciones) {
      lista.push({ tipo: "leccion", y, x: COLUMNAS[n % COLUMNAS.length], id: l.id, titulo: l.titulo, runa: capitulo.runa, n });
      y += ALTO_LECCION;
      n++;
    }
  }
  return { lista, alto: y };
}

/** Curva suave que pasa por el centro de cada piedra. */
function camino(puntos: { x: number; y: number }[]) {
  if (puntos.length === 0) return "";
  let d = `M ${puntos[0].x} ${puntos[0].y}`;
  for (let i = 1; i < puntos.length; i++) {
    const a = puntos[i - 1], b = puntos[i];
    const medio = (b.y - a.y) / 2;
    d += ` C ${a.x} ${a.y + medio}, ${b.x} ${b.y - medio}, ${b.x} ${b.y}`;
  }
  return d;
}

const { lista: FILAS, alto: ALTO } = filas();
const LECCIONES = FILAS.filter((f): f is Extract<Fila, { tipo: "leccion" }> => f.tipo === "leccion");
const PUNTOS = LECCIONES.map((l) => ({ x: l.x, y: l.y + CENTRO_PIEDRA }));

// Mapa de "La Senda del Aventurero": progreso, botón Continuar y el camino de piedras.
export default function MapaSenda() {
  const { progreso, porcentaje, siguiente } = useProgresoTutorial();
  const hechas = new Set(progreso.hechas);
  const total = LECCIONES.length;
  const nHechas = LECCIONES.filter((l) => hechas.has(l.id)).length;
  const idSiguiente = siguiente?.leccion.id;

  // El tramo encendido llega hasta la última piedra hecha seguida desde el principio.
  let encendidas = 0;
  while (encendidas < LECCIONES.length && hechas.has(LECCIONES[encendidas].id)) encendidas++;

  return (
    <>
      <div className="tarjeta tarjeta-bloque flex flex-col gap-3">
        <div className="flex items-baseline justify-between">
          <span className="etiqueta">Tu avance</span>
          <span className="numero resaltado">{nHechas} de {total} · {porcentaje} %</span>
        </div>
        <div className="senda-progreso" role="progressbar" aria-label="Avance en la Senda"
          aria-valuemin={0} aria-valuemax={100} aria-valuenow={porcentaje}>
          <span style={{ width: `${porcentaje}%` }} />
        </div>
        {siguiente ? (
          <Boton href={`/aprender/${siguiente.leccion.id}`}>
            {nHechas === 0 ? "Empezar la Senda" : `Continuar: ${siguiente.leccion.titulo}`}
          </Boton>
        ) : (
          <>
            <p className="resaltado text-center">¡Completaste la Senda del Aventurero!</p>
            <Boton href={`/aprender/${LECCIONES[0].id}`} variante="piedra">Repasar desde el principio</Boton>
          </>
        )}
      </div>

      <nav className="senda" aria-label="Lecciones de la Senda" style={{ height: ALTO }}>
        {/* El camino: punteado apagado y, encima, el tramo ya recorrido en teal. */}
        <svg className="senda-camino" viewBox={`0 0 100 ${ALTO}`} preserveAspectRatio="none" aria-hidden>
          <path d={camino(PUNTOS)} className="senda-trazo" vectorEffect="non-scaling-stroke" />
          {encendidas > 1 && (
            <path d={camino(PUNTOS.slice(0, encendidas))} className="senda-trazo hecho" vectorEffect="non-scaling-stroke" />
          )}
        </svg>

        {FILAS.map((f) => f.tipo === "capitulo" ? (
          <div key={f.capitulo.id} className="senda-capitulo" style={{ top: f.y }}>
            <span className="runa resaltado text-2xl" aria-hidden>{f.capitulo.runa}</span>
            <h2 className="titulo text-xl">{f.capitulo.titulo}</h2>
          </div>
        ) : (
          <Link key={f.id} href={`/aprender/${f.id}`}
            className={`senda-piedra ${hechas.has(f.id) ? "hecha" : f.id === idSiguiente ? "siguiente" : ""}`}
            style={{ top: f.y, left: `${f.x}%` }}
            aria-label={`Lección: ${f.titulo}${hechas.has(f.id) ? ", hecha" : ""}`}>
            <span className="senda-piedra-forma pa" aria-hidden>
              <span className="pa runa">{f.runa}</span>
            </span>
            <span className="senda-piedra-titulo" aria-hidden>{f.titulo}</span>
          </Link>
        ))}
      </nav>
    </>
  );
}
