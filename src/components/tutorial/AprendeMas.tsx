import Link from "next/link";
import { aprende, type Tema } from "@/lib/tutorial/enlaces";

// Enlace pequeño a la lección de la Senda que explica un tema de la hoja.
export default function AprendeMas({ tema, className = "" }: { tema: Tema; className?: string }) {
  return (
    <Link href={aprende(tema)} className={`resaltado toque self-start text-sm ${className}`.trim()}>
      Aprende más en la Senda ›
    </Link>
  );
}
