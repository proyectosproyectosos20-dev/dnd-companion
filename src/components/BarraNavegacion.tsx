"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

// Iconos dibujados como runas: Mannaz (personas), Othala (hogar/sala),
// un d20 (dados) y Algiz (protección/perfil).
const ICONOS: Record<string, string> = {
  personajes: "M6 3v18 M18 3v18 M6 3l12 8 M18 3L6 11",
  salas: "M12 2l6 6L6 20 M12 2L6 8l12 12",
  dados: "M12 2l9 5v10l-9 5-9-5V7z M12 7l5 9H7z",
  perfil: "M12 3v18 M12 11L6 4 M12 11l6-7",
};

const ENLACES = [
  { href: "/personajes", nombre: "Personajes", icono: "personajes" },
  { href: "/salas", nombre: "Salas", icono: "salas" },
  { href: "/dados", nombre: "Dados", icono: "dados" },
  { href: "/perfil", nombre: "Perfil", icono: "perfil" },
];

// Barra fija abajo con las 4 secciones principales.
export default function BarraNavegacion() {
  const ruta = usePathname();
  return (
    <nav className="nav-inferior" aria-label="Secciones">
      {ENLACES.map((e) => {
        const activo = ruta === e.href || ruta.startsWith(e.href + "/");
        return (
          <Link key={e.href} href={e.href} className={activo ? "activo" : ""} aria-current={activo ? "page" : undefined}>
            <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden fill="none" stroke="currentColor"
              strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d={ICONOS[e.icono]} />
            </svg>
            <span>{e.nombre}</span>
          </Link>
        );
      })}
    </nav>
  );
}
