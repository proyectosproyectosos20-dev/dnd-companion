import { color, simbolo } from "@/lib/apariencia";

type Props = { nombre: string; colorClave?: string; emblema?: string; tam?: number };

// Piedra tallada de 10 lados con la inicial o una runa, en el color del personaje.
export default function Emblema({ nombre, colorClave, emblema, tam = 56 }: Props) {
  const c = color(colorClave);
  const s = simbolo(nombre, emblema);
  const esRuna = /[\u16A0-\u16FF]/.test(s); // bloque Unicode de las runas
  return (
    <span className="emblema pa" aria-hidden
      style={{ width: tam, height: tam, background: `linear-gradient(150deg, ${c.claro}, ${c.oscuro})` }}>
      <span className="pa" style={{ color: c.claro, fontSize: tam * 0.48 }}>
        <span className={esRuna ? "runa" : "titulo"} style={{ textShadow: `0 0 10px ${c.claro}88` }}>{s}</span>
      </span>
    </span>
  );
}
