import { Suspense } from "react";
import type { Metadata, Viewport } from "next";
import { Uncial_Antiqua, Cinzel, Alegreya, Noto_Sans_Runic } from "next/font/google";
import { ProveedorAvisos } from "@/components/Avisos";
import { AvisoSinConexion, RegistrarApp } from "@/components/AppInstalable";
import "./globals.css";

const titulo = Uncial_Antiqua({ weight: "400", subsets: ["latin"], variable: "--font-titulo" });
const numeros = Cinzel({ subsets: ["latin"], variable: "--font-numeros" });
const cuerpo = Alegreya({ subsets: ["latin"], variable: "--font-cuerpo" });
const runas = Noto_Sans_Runic({ weight: "400", subsets: ["runic"], variable: "--font-runas" });

export const metadata: Metadata = {
  title: "Dicehall",
  description: "Tu mesa de D&D, en persona o a distancia.",
  applicationName: "Dicehall",
  appleWebApp: { capable: true, title: "Dicehall", statusBarStyle: "black-translucent" },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  themeColor: "#151120",
  viewportFit: "cover", // deja usar el área de la muesca y la barra de gestos
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es" className={`${titulo.variable} ${numeros.variable} ${cuerpo.variable} ${runas.variable}`}>
      <body>
        <RegistrarApp />
        <Suspense fallback={null}>
          <AvisoSinConexion />
        </Suspense>
        <ProveedorAvisos>{children}</ProveedorAvisos>
      </body>
    </html>
  );
}
