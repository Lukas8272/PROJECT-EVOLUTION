import type { Metadata, Viewport } from "next";
import { Nunito_Sans, Spectral } from "next/font/google";
import { DESCRICAO_SITE, NOME_SITE } from "@/lib/config";
import "./globals.css";

const fonteTexto = Nunito_Sans({
  variable: "--fonte-texto",
  subsets: ["latin"],
});

const fonteTitulo = Spectral({
  variable: "--fonte-titulo",
  subsets: ["latin"],
  weight: ["500", "600", "700"],
});

export const metadata: Metadata = {
  title: NOME_SITE,
  description: DESCRICAO_SITE,
};

/** viewportFit "cover" libera as áreas seguras (notch, barra de gestos) para o CSS usar env(safe-area-inset-*). */
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#0e0a1f",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="pt-BR" className={`${fonteTexto.variable} ${fonteTitulo.variable} h-full antialiased`}>
      <body className="min-h-full">{children}</body>
    </html>
  );
}
