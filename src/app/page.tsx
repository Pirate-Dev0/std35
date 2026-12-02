import type { Viewport } from "next";
import { Montserrat } from "next/font/google";
import { Landing } from "@/components/landing-v2/landing";

/** Police de la landing v2 (titres très gras, texte courant). */
const montserrat = Montserrat({
  variable: "--font-montserrat",
  weight: ["400", "500", "600", "700", "800", "900"],
  subsets: ["latin"],
});

/** Barre d'état du téléphone en blanc sur la landing (le reste du site garde le noir du layout). */
export const viewport: Viewport = {
  themeColor: "#ffffff",
};

export default function Home() {
  return (
    <div className={montserrat.variable}>
      <Landing />
    </div>
  );
}
