import { Archivo } from "next/font/google";

/**
 * Police des pages publiques (landing, blog) : Archivo (variable, axes graisse + largeur).
 * Titres en largeur étendue (wdth 125, façon enseigne), texte courant en largeur normale.
 */
export const archivo = Archivo({
  variable: "--font-archivo",
  axes: ["wdth"],
  subsets: ["latin"],
});
