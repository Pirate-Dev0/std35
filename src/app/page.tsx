import type { Viewport } from "next";
import { Archivo } from "next/font/google";
import { Landing } from "@/components/landing-v2/landing";
import { jsonLdString, landingJsonLd } from "@/lib/seo/json-ld";

/**
 * Police unique de la landing : Archivo (variable, axes graisse + largeur).
 * Titres en largeur étendue (wdth 125, façon enseigne), texte courant en largeur normale.
 */
const archivo = Archivo({
  variable: "--font-archivo",
  axes: ["wdth"],
  subsets: ["latin"],
});

/**
 * Barres du navigateur en blanc sur la landing (le reste du site garde le noir du layout).
 * - theme-color blanc, même quand le téléphone est en mode sombre (Chrome/Samsung Android, Safari ≤ 18, Edge)
 * - color-scheme light : la page se déclare claire uniquement (le navigateur ne passe pas son interface en sombre pour elle)
 * Safari iOS 26 ignore theme-color et prend la couleur du fond de la page (blanc, voir landing.css).
 * Chrome sur iPhone ne laisse aucun site colorer sa barre : elle suit le thème clair/sombre de Chrome / de l'iPhone.
 */
export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#ffffff" },
  ],
  colorScheme: "light",
};

/**
 * Ouverture de la page toujours en haut (hero). Sans ça, le navigateur (Safari surtout) ramène la
 * page là où on s'était arrêté, souvent le footer, et parfois tard, après le chargement des images.
 * Lancé dès la lecture du HTML (avant React) ; on remet en haut pendant ~4 s, jusqu'à ce que le
 * visiteur touche l'écran / la souris / le clavier. Exceptions : lien avec ancre (#tarif…) et bouton « Retour ».
 */
const SCROLL_TOP_SCRIPT = `(function(){try{
var n=performance.getEntriesByType&&performance.getEntriesByType("navigation")[0];
if(location.hash||(n&&n.type==="back_forward"))return;
if("scrollRestoration" in history)history.scrollRestoration="manual";
var stop=false,end=Date.now()+4000,de=document.documentElement;
var off=function(){stop=true};
["touchstart","wheel","keydown","mousedown"].forEach(function(e){addEventListener(e,off,{once:true,passive:true,capture:true})});
var top=function(){if(stop||(window.scrollY||de.scrollTop)===0)return;var b=de.style.scrollBehavior;de.style.scrollBehavior="auto";window.scrollTo(0,0);de.style.scrollBehavior=b};
(function loop(){top();if(!stop&&Date.now()<end)requestAnimationFrame(loop)})();
addEventListener("load",function(){setTimeout(top,0);setTimeout(top,300)});
}catch(e){}})();`;

export default function Home() {
  return (
    <div className={archivo.variable}>
      <script dangerouslySetInnerHTML={{ __html: SCROLL_TOP_SCRIPT }} />
      {/* Données structurées pour Google et les IA : entreprise, offre à 35 € HT/mois, FAQ. */}
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdString(landingJsonLd()) }} />
      <Landing />
    </div>
  );
}
