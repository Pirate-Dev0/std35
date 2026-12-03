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
    <div className={montserrat.variable}>
      <script dangerouslySetInnerHTML={{ __html: SCROLL_TOP_SCRIPT }} />
      <Landing />
    </div>
  );
}
