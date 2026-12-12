"use client";

/**
 * Habillage commun des pages publiques (landing, blog) : barre de navigation collante,
 * pied de page, lien vers l'app et flèche des boutons. Styles : landing.css (tout sous .lp).
 */
import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Logo } from "@/components/brand/logo";
import { site } from "@/config/site";
import { CookieSettingsLink } from "@/components/tracking/cookie-banner";
import "./landing.css";

const L = site.landing;
const R = L.reviews;

export type NavLink = { href: string; label: string };

/** Lien vers l'app (Next Link pour les chemins internes, <a> pour une adresse complète). */
export function AppLink({ to, className, children, ...rest }: { to: string; className?: string; children: ReactNode; "aria-label"?: string }) {
  if (/^https?:\/\//.test(to)) {
    return (
      <a href={to} className={className} {...rest}>
        {children}
      </a>
    );
  }
  return (
    <Link href={to} className={className} {...rest}>
      {children}
    </Link>
  );
}

export const Arrow = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M9 5l7 7-7 7" />
  </svg>
);
/** Distance de défilement à partir de laquelle la barre passe en pilule flottante. */
const STUCK_AT = 8;

/**
 * Barre de navigation collante : toujours visible, pour aller aux exemples, au fonctionnement, au tarif
 * ou aux questions sans remonter la page.
 * - En haut de page : posée sur le fond blanc, comme le reste du cadre.
 * - Dès qu'on défile : pilule blanche flottante (flou, liseré, ombre bleutée) + bouton « Je veux mon site ».
 * - Le lien de la section affichée est surligné par une pastille qui glisse d'un lien à l'autre.
 * - Mobile / tablette : bouton menu qui déplie les liens dans un panneau sous la pilule.
 */
export function SiteNav({ nav, logoHref = "#top", current = null }: {
  nav: readonly NavLink[];
  /** Où mène le logo : « #top » sur la landing, « / » sur les autres pages (blog…). */
  logoHref?: string;
  /** Lien surligné d'office : la page en cours hors landing (« /blog »). */
  current?: string | null;
}) {
  const [stuck, setStuck] = useState(false);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState<string | null>(current);
  const linksRef = useRef<HTMLDivElement>(null);
  const navKey = nav.map((n) => n.href).join(" ");

  // Pilule flottante dès qu'on a quitté le haut de page
  useEffect(() => {
    let raf = 0;
    const read = () => {
      raf = 0;
      setStuck(window.scrollY > STUCK_AT);
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(read);
    };
    read();
    addEventListener("scroll", onScroll, { passive: true });
    return () => {
      removeEventListener("scroll", onScroll);
      cancelAnimationFrame(raf);
    };
  }, []);

  // Section en cours : celle qui traverse la bande située vers le tiers haut de l'écran
  useEffect(() => {
    // Seuls les liens vers une section de la page (#…) sont suivis ; « /blog » est une autre page.
    const targets = navKey
      .split(" ")
      .filter((h) => h.startsWith("#") && h.length > 1)
      .map((h) => document.querySelector<HTMLElement>(h))
      .filter((el): el is HTMLElement => el !== null);
    if (targets.length === 0) return;
    const seen = new Map<Element, boolean>();
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) seen.set(e.target, e.isIntersecting);
        const hit = targets.find((t) => seen.get(t));
        setActive(hit ? `#${hit.id}` : null);
      },
      { rootMargin: "-30% 0px -60% 0px" },
    );
    targets.forEach((t) => io.observe(t));
    return () => io.disconnect();
  }, [navKey]);

  // Pastille glissante sous le lien actif
  useEffect(() => {
    const box = linksRef.current;
    if (!box) return;
    const place = () => {
      const a = active ? box.querySelector<HTMLElement>(`a[href="${active}"]`) : null;
      box.style.setProperty("--ix", `${a ? a.offsetLeft : 0}px`);
      box.style.setProperty("--iw", `${a ? a.offsetWidth : 0}px`);
      box.classList.toggle("has-active", !!a);
    };
    place();
    const ro = new ResizeObserver(place);
    ro.observe(box);
    return () => ro.disconnect();
  }, [active, stuck]);

  // Menu mobile : se ferme avec Échap, et tout seul si l'écran repasse en grand
  useEffect(() => {
    if (!open) return;
    const wide = matchMedia("(min-width: 961px)");
    const close = () => setOpen(false);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    const onWide = () => wide.matches && close();
    document.addEventListener("keydown", onKey);
    wide.addEventListener("change", onWide);
    return () => {
      document.removeEventListener("keydown", onKey);
      wide.removeEventListener("change", onWide);
    };
  }, [open]);

  return (
    <div className={`navbar${stuck ? " stuck" : ""}${open ? " open" : ""}`}>
      <nav className="nav" aria-label="Navigation principale">
        <a className="logo" href={logoHref} aria-label={site.name} onClick={() => setOpen(false)}>
          <Logo />
        </a>
        <div className="links" ref={linksRef}>
          <span className="ind" aria-hidden="true" />
          {nav.map((n) => (
            <a key={n.href} href={n.href} className={active === n.href ? "on" : undefined} aria-current={active === n.href ? "true" : undefined}>
              {n.label}
            </a>
          ))}
        </div>
        <div className="icons">
          <AppLink to={site.links.signup} className="navcta">
            {L.hero.cta} <Arrow />
          </AppLink>
          <AppLink to={site.links.login} aria-label={L.footer.account}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
              <circle cx="12" cy="12" r="9.5" />
              <circle cx="12" cy="10" r="3" />
              <path d="M6.5 18.5c1.3-2.2 3.2-3.3 5.5-3.3s4.2 1.1 5.5 3.3" />
            </svg>
          </AppLink>
          <button type="button" className="burger" aria-expanded={open} aria-controls="menu-mobile" aria-label={open ? "Fermer le menu" : "Ouvrir le menu"} onClick={() => setOpen(!open)}>
            <span aria-hidden="true" />
            <span aria-hidden="true" />
          </button>
        </div>
      </nav>
      <div className="menu" id="menu-mobile" inert={!open}>
        <div className="menu-in">
          {nav.map((n) => (
            <a key={n.href} href={n.href} className={active === n.href ? "on" : undefined} onClick={() => setOpen(false)}>
              {n.label}
              <Arrow />
            </a>
          ))}
          <AppLink to={site.links.signup} className="cta">
            {L.hero.cta} <Arrow />
          </AppLink>
        </div>
      </div>
    </div>
  );
}

/**
 * Pied de page commun (landing, blog). Sur une autre page que la landing, prefix = « / » :
 * les liens de section mènent à la landing (« /#tarif »).
 */
export function SiteFooter({ hasReviews = false, prefix = "" }: { hasReviews?: boolean; prefix?: string }) {
  return (
  <footer>
    <a className="logo" href={`${prefix}#top`} aria-label={site.name}>
      <Logo />
    </a>
    <nav>
      <a href={`${prefix}#comment`}>Comment ça marche</a>
      {hasReviews ? <a href={`${prefix}#avis`}>{R.navLabel}</a> : null}
      <a href={`${prefix}#tarif`}>Tarif</a>
      <a href={`${prefix}#faq`}>Questions</a>
      <AppLink to={site.links.login}>{L.footer.account}</AppLink>
      <Link href="/cgv">{L.footer.cgv}</Link>
      <Link href="/mentions-legales">{L.footer.legal}</Link>
      <CookieSettingsLink className="cookie-link" />
      {site.links.instagram ? (
        <a href={site.links.instagram} target="_blank" rel="noopener noreferrer">
          Instagram
        </a>
      ) : null}
    </nav>
    <span style={{ opacity: 0.5 }}>© 2026 {site.name}</span>
  </footer>
  );
}
