import type { Metadata } from "next";
import { Uncial_Antiqua, Cinzel, Alegreya } from "next/font/google";
import "./globals.css";

const titulo = Uncial_Antiqua({ weight: "400", subsets: ["latin"], variable: "--font-titulo" });
const numeros = Cinzel({ subsets: ["latin"], variable: "--font-numeros" });
const cuerpo = Alegreya({ subsets: ["latin"], variable: "--font-cuerpo" });

export const metadata: Metadata = {
  title: "Dicehall",
  description: "Tu mesa de D&D, en persona o a distancia.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es" className={`${titulo.variable} ${numeros.variable} ${cuerpo.variable}`}>
      <body>{children}</body>
    </html>
  );
}