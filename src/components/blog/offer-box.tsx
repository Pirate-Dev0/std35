import Link from "next/link";
import { AppLink, Arrow } from "@/components/landing-v2/site-chrome";
import { site } from "@/config/site";
import type { Cible } from "@/lib/blog";
import { WaitlistForm } from "./waitlist-form";

const B = site.blog;
const P = site.landing.pricing;

/**
 * Encadré de fin d'article (et aux endroits <!-- offre --> du texte).
 * Articles « metiers » : l'offre n'existe pas encore pour eux, donc liste d'attente à la place.
 */
export function OfferBox({ cible, source }: { cible: Cible; source: string }) {
  if (cible === "metiers") {
    return (
      <aside className="offer" aria-label={B.waitlist.title}>
        <p className="offer-title">{B.waitlist.title}</p>
        <p>{B.waitlist.text}</p>
        <WaitlistForm source={source} />
        <Link className="textlink" href="/#tarif">
          {B.waitlist.restaurant}
        </Link>
      </aside>
    );
  }
  return (
    <aside className="offer" aria-label={B.offer.title}>
      <p className="sticker">
        <b>{P.price}</b>
        <small>{P.per}</small>
      </p>
      <p className="offer-title">{B.offer.title}</p>
      <p>{B.offer.text}</p>
      <div className="offer-ctas">
        <AppLink to={site.links.signup} className="cta">
          {B.offer.cta} <Arrow />
        </AppLink>
        <Link className="textlink" href="/#tarif">
          {B.offer.more}
        </Link>
      </div>
    </aside>
  );
}
