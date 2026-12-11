import type { Metadata, Viewport } from "next";
import { Archivo } from "next/font/google";
import { site } from "@/config/site";

/** Même police que la landing : Archivo seule (titres en largeur étendue via la classe font-wide). */
const archivo = Archivo({
  variable: "--font-archivo",
  axes: ["wdth"],
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: `Espace client — ${site.name}`,
  description:
    "Suivez la création et la mise en ligne de votre site vitrine STD35, transmettez vos contenus et gérez vos demandes de modification.",
  // Pages privées (connexion, inscription, espace client) : hors de Google. Ne pas les bloquer dans
  // robots.txt, sinon Google ne voit pas ce noindex et garde les pages déjà indexées.
  robots: { index: false, follow: false },
};

/**
 * Barres du navigateur (Safari, Chrome…) toujours blanches dans l'espace client, sur mobile et tablette,
 * comme sur la landing. Safari iOS 26 ignore theme-color et prend le fond de la page : voir
 * « html:has(#dash-root) » dans globals.css.
 */
export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#ffffff" },
  ],
  colorScheme: "light",
};

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // Les pages protégées (avec barre latérale) sont dans (espace), connexion et inscription dans (compte).
  return <div className={archivo.variable}>{children}</div>;
}
