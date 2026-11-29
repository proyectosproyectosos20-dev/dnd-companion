import { selloDeRaza } from "@/lib/razas/sellos";

// Separador decorativo entre secciones de la hoja: dos líneas finas y, en medio,
// la runa de la raza del personaje (o un rombo si la raza no tiene runa).
export default function SeparadorRuna({ raza, className = "" }: { raza: string | null | undefined; className?: string }) {
  const runa = selloDeRaza(raza)?.runa;
  return (
    <div className={`separador-runa ${className}`.trim()} aria-hidden>
      <span className={runa ? "runa" : ""}>{runa ?? "◆"}</span>
    </div>
  );
}
