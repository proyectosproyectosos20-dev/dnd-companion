import { color, simbolo } from "@/lib/apariencia";
import { selloDeRaza } from "@/lib/razas/sellos";
import SelloRaza from "./SelloRaza";

type Props = {
  nombre: string;
  colorClave?: string;
  /** "raza" (sello de su raza), "inicial" o una runa. */
  emblema?: string;
  /** Raza del personaje: hace falta para el emblema "raza". */
  raza?: string | null;
  tam?: number;
};

// Emblema del personaje: el sello de su raza, o una piedra tallada de 10 lados con la
// inicial o una runa, en el color del personaje.
export default function Emblema({ nombre, colorClave, emblema, raza, tam = 56 }: Props) {
  const c = color(colorClave);
  // Con el sello de raza, el color del personaje queda como un halo suave alrededor.
  if (emblema === "raza" && selloDeRaza(raza)) {
    return (
      <span className="emblema-sello" aria-hidden style={{ width: tam, height: tam, filter: `drop-shadow(0 0 ${Math.max(2, tam / 24)}px ${c.claro}aa)` }}>
        <SelloRaza raza={raza} tam={tam} decorativo />
      </span>
    );
  }
  // Sin raza conocida, "raza" se dibuja como la inicial.
  const s = simbolo(nombre, emblema === "raza" ? "inicial" : emblema);
  const esRuna = /[ᚠ-᛿]/.test(s); // bloque Unicode de las runas
  return (
    <span className="emblema pa" aria-hidden
      style={{ width: tam, height: tam, background: `linear-gradient(150deg, ${c.claro}, ${c.oscuro})` }}>
      <span className="pa" style={{ color: c.claro, fontSize: tam * 0.48 }}>
        <span className={esRuna ? "runa" : "titulo"} style={{ textShadow: `0 0 10px ${c.claro}88` }}>{s}</span>
      </span>
    </span>
  );
}
