import type { Metadata, Viewport } from "next";
import { Inter, Instrument_Serif } from "next/font/google";
import { HeroCanvas } from "@/components/ui/hero-designali";
import { site } from "@/config/site";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

/** Police du grand titre du hero (serif éditoriale, avec italique). */
const instrumentSerif = Instrument_Serif({
  variable: "--font-instrument-serif",
  weight: "400",
  style: ["normal", "italic"],
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: site.title,
  description: site.description,
  openGraph: {
    title: site.title,
    description: site.description,
    siteName: site.name,
    locale: "fr_FR",
    type: "website",
  },
};

export const viewport: Viewport = {
  themeColor: "#0b0b0b",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="fr"
      className={`${inter.variable} ${instrumentSerif.variable} dark h-full antialiased`}
    >
      <body className="min-h-full">
        {children}
        {/* Traînées colorées qui suivent la souris, sur tout le site (au-dessus du contenu, sans bloquer les clics) */}
        <HeroCanvas className="fixed inset-0 z-50 size-full" />
      </body>
    </html>
  );
}
