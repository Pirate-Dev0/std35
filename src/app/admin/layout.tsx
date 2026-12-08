import type { Metadata } from "next";
import { Archivo } from "next/font/google";

const archivo = Archivo({
  variable: "--font-archivo",
  axes: ["wdth"],
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Admin — STD35",
  robots: { index: false, follow: false },
};

/**
 * Habillage commun de l'admin (police, thème clair). Aucune vérification ici :
 * - /admin/connexion est la porte d'entrée, ouverte à tous ;
 * - les pages protégées sont dans (espace)/, dont le layout vérifie les droits.
 */
export default function AdminRootLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className={archivo.variable}>
      <div
        id="dash-root"
        className="dash-light light relative z-[60] min-h-screen bg-dash-surface text-dash-fg antialiased"
      >
        {children}
      </div>
    </div>
  );
}
