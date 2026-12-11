"use client";

import Link from "next/link";
import Lenis from "lenis";
import "lenis/dist/lenis.css";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { Logo } from "@/components/brand/logo";
import { basePath, site, type Review } from "@/config/site";
import type { PhoneLayout, PhoneMode } from "./phone-scene";
import "./landing.css";

const L = site.landing;
const EX = L.examples;
const ASSETS = `${basePath}/lp`;
/** Version du build, ajoutée aux URL des images pour casser le cache après une mise en ligne. */
const V = `?v=${process.env.NEXT_PUBLIC_ASSETS_V ?? ""}`;

/**
 * Où se trouve le plateau du socle dans chaque fond (fractions de l'image), pour poser le téléphone dessus.
 * object-position x% y% place le point (x%, y%) de l'image sur le point (x%, y%) du conteneur.
 */
const SCENE = {
  wide: { w: 2720, h: 1536, x: 0.5, y: 0.682, top: 0.297 }, // hero-wide.jpg
  tall: { w: 1100, h: 2000, x: 0.5, y: 0.692, top: 0.55 }, // hero-tall.jpg (mobile)
};
const TALL_QUERY = "(max-aspect-ratio: 4/5)";
const REDUCE_QUERY = "(prefers-reduced-motion: reduce)";
const subscribeReduce = (cb: () => void) => {
  const mq = matchMedia(REDUCE_QUERY);
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
};

/** Lien vers l'app (Next Link pour les chemins internes, <a> pour une adresse complète). */
function AppLink({ to, className, children, ...rest }: { to: string; className?: string; children: ReactNode; "aria-label"?: string }) {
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

const R = L.reviews;
/** Menu du haut : « Avis » ajouté après « Comment ça marche » seulement s'il y a des avis. */
type NavLink = { href: string; label: string };
const NAV_WITH_REVIEWS = L.nav.flatMap<NavLink>((n) =>
  n.href === "#comment" ? [n, { href: "#avis", label: R.navLabel }] : [n],
);

/**
 * Aperçu de la section Avis tant qu'elle est vide : ajouter ?apercu-avis à l'adresse affiche
 * des cartes de test entre crochets. Sans ce paramètre, ou dès qu'il y a de vrais avis, ignoré.
 */
const PREVIEW_REVIEWS: readonly Review[] = [1, 2, 3, 4].map((i) => ({
  quote: `[Texte de l'avis n°${i} : ce que le client a écrit, deux ou trois lignes maximum.]`,
  name: "[Prénom N.]",
  role: "[Rôle]",
  resto: `[Resto ${i}]`,
  city: "[Ville]",
  rating: 5,
  url: i % 2 ? "#avis" : undefined,
}));
const noSubscribe = () => () => {};
const readPreview = () => new URLSearchParams(location.search).has("apercu-avis");

function Stars({ n }: { n: number }) {
  return (
    <p className="stars" aria-label={`${n} sur 5`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <svg key={i} viewBox="0 0 24 24" className={i <= n ? "on" : undefined} aria-hidden="true">
          <path d="M12 2.8l2.8 5.9 6.4.8-4.7 4.4 1.2 6.4L12 17.2l-5.7 3.1 1.2-6.4-4.7-4.4 6.4-.8z" />
        </svg>
      ))}
    </p>
  );
}

/** Une carte d'avis du défilement : photo ronde (ou initiale), nom, resto, étoiles, texte. */
function ReviewCard({ r }: { r: Review }) {
  return (
    <figure className="rev">
      <figcaption>
        {r.photo ? (
          // eslint-disable-next-line @next/next/no-img-element -- export statique
          <img className="who" src={`${ASSETS}/${r.photo}${V}`} alt="" loading="lazy" />
        ) : (
          <span className="who" aria-hidden="true">
            {r.resto.charAt(0)}
          </span>
        )}
        <span className="by">
          <b>{r.name}</b>
          <span>
            {r.role}, {r.resto} · {r.city}
          </span>
        </span>
      </figcaption>
      {r.rating ? <Stars n={r.rating} /> : null}
      <blockquote>
        <p>{r.quote}</p>
      </blockquote>
      {r.url ? (
        <a className="textlink" href={r.url} target="_blank" rel="noopener noreferrer">
          {R.siteLabel}
        </a>
      ) : null}
    </figure>
  );
}

/**
 * Bande qui défile en boucle (façon marquee de 21st.dev). Le contenu est répété pour remplir
 * la largeur ; seule la première copie est lue par les lecteurs d'écran. Pause au survol.
 */
function Marquee({ items, reverse }: { items: readonly Review[]; reverse?: boolean }) {
  const copies = Math.max(2, Math.ceil(8 / items.length));
  return (
    <div className={reverse ? "marquee rev-dir" : "marquee"}>
      {Array.from({ length: copies }, (_, c) => (
        <div className="mq-track" key={c} aria-hidden={c > 0 || undefined}>
          {items.map((r, n) => (
            <ReviewCard key={`${r.resto}-${n}`} r={r} />
          ))}
        </div>
      ))}
    </div>
  );
}

/** Deux rangées : les avis coupés en deux s'il y en a 6 ou plus, sinon tous dans chaque rangée. */
function rows(items: readonly Review[]): [readonly Review[], readonly Review[]] {
  if (items.length >= 6) {
    const half = Math.ceil(items.length / 2);
    return [items.slice(0, half), items.slice(half)];
  }
  return [items, [...items].reverse()];
}

const Arrow = () => (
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
function SiteNav({ nav }: { nav: readonly NavLink[] }) {
  const [stuck, setStuck] = useState(false);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState<string | null>(null);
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
    const targets = navKey
      .split(" ")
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
        <a className="logo" href="#top" aria-label={site.name} onClick={() => setOpen(false)}>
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

export function Landing() {
  const skyRef = useRef<HTMLDivElement>(null);
  const bgRef = useRef<HTMLImageElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const shadowRef = useRef<HTMLDivElement>(null);
  const layoutRef = useRef<PhoneLayout | null>(null);
  const sceneRef = useRef<{ setVariant: (k: string, zoom: boolean) => void; exitZoom: () => void; dispose: () => void } | null>(null);
  /** Zoom automatique après le tour du téléphone, coupé si le visiteur sort du zoom. */
  const autoZoomRef = useRef(true);
  const idxRef = useRef(0);

  const [idx, setIdx] = useState(0);
  const [word, setWord] = useState<string>(EX[0].word);
  const [wordOut, setWordOut] = useState(false);
  /**
   * Défilement auto des exemples (sans bouton pause) :
   * - mis en attente tant que la souris ou le clavier est sur le hero (le visiteur regarde) ;
   * - arrêté pour de bon dès que le visiteur choisit lui-même un exemple (pastille, flèche, clavier, balayage) ;
   * - jamais lancé si le visiteur a demandé à réduire les animations.
   */
  const [stopped, setStopped] = useState(false);
  const [held, setHeld] = useState(false);
  const reduced = useSyncExternalStore(subscribeReduce, () => matchMedia(REDUCE_QUERY).matches, () => false);
  const playing = !reduced && !stopped && !held;
  const [three, setThree] = useState(false);
  const [zoomed, setZoomed] = useState(false);
  const wordTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  /**
   * Change d'exemple : grand mot en fondu + tour du téléphone, puis zoom.
   * `user` : choix du visiteur (pastille, flèche, clavier, balayage) → zoom même s'il l'avait fermé.
   */
  const go = useCallback((n: number, user = false) => {
    const next = ((n % EX.length) + EX.length) % EX.length;
    if (next === idxRef.current) return;
    if (user) {
      autoZoomRef.current = true;
      setStopped(true);
    }
    idxRef.current = next;
    setIdx(next);
    sceneRef.current?.setVariant(EX[next].key, autoZoomRef.current);
    setWordOut(true);
    clearTimeout(wordTimer.current);
    wordTimer.current = setTimeout(() => {
      setWord(EX[next].word);
      setWordOut(false);
    }, 320);
  }, []);
  useEffect(() => () => clearTimeout(wordTimer.current), []);

  /** Sortie du zoom : le téléphone repart en haut et retombe sur son socle. */
  const exitZoom = useCallback(() => {
    autoZoomRef.current = false;
    sceneRef.current?.exitZoom();
  }, []);

  // Position du téléphone au-dessus du socle, quelle que soit la taille d'écran
  useEffect(() => {
    const sky = skyRef.current;
    const bg = bgRef.current;
    if (!sky || !bg) return;
    const tall = matchMedia(TALL_QUERY);
    const place = () => {
      const S = tall.matches ? SCENE.tall : SCENE.wide;
      const cw = sky.clientWidth;
      const ch = sky.clientHeight;
      const s = Math.max(cw / S.w, ch / S.h);
      const pw = S.top * S.w * s;
      const py = S.y * ch;
      const gap = Math.max(22, pw * 0.09);
      const top = tall.matches ? Math.min(cw * 0.25 + 90, 200) : 70; // garder le grand mot lisible sur mobile
      const k = Math.max(0.42, Math.min(1.05, (0.6 * pw) / 260, (py - gap - top) / 590));
      bg.style.objectPosition = `${S.x * 100}% ${S.y * 100}%`;
      sky.style.setProperty("--px", `${S.x * 100}%`);
      sky.style.setProperty("--py", `${py}px`);
      sky.style.setProperty("--pw", `${pw}px`);
      sky.style.setProperty("--gap", `${gap}px`);
      sky.style.setProperty("--k", k.toFixed(3));
      // Mode zoom : téléphone de face, centré, le plus grand possible (largeur ≈ 48 % de la hauteur)
      const zx = cw / 2;
      let zh: number;
      let zy: number;
      if (cw < 600) {
        // Mobile : flèches sous le téléphone (côte à côte) → toute la largeur pour le téléphone
        const top = 64; // sous la barre de navigation collante
        const below = 150; // flèches + bouton « Je veux mon site »
        zh = Math.min((cw * 0.74) / 0.483, ch - top - below);
        zy = top + zh / 2;
        const ay = zy + zh / 2 + 14 + 23; // centre des flèches
        sky.style.setProperty("--zy", `${ay}px`);
        sky.style.setProperty("--zl", `${zx - 34}px`);
        sky.style.setProperty("--zr", `${zx + 34}px`);
      } else {
        zh = Math.min(ch * 0.78, (cw * 0.58) / 0.483);
        zy = ch * 0.5;
        const zw = zh * 0.483;
        sky.style.setProperty("--zy", `${zy}px`);
        sky.style.setProperty("--zl", `${Math.max(34, zx - zw / 2 - 64)}px`);
        sky.style.setProperty("--zr", `${Math.min(cw - 34, zx + zw / 2 + 64)}px`);
      }
      layoutRef.current = { px: S.x * cw, py, k, gap, zx, zy, zh };
    };
    const ro = new ResizeObserver(place);
    ro.observe(sky);
    tall.addEventListener("change", place);
    place();
    return () => {
      ro.disconnect();
      tall.removeEventListener("change", place);
    };
  }, []);

  // Défilement fluide avec inertie (Lenis, comme sur blond.cc). Molette et trackpad uniquement :
  // au doigt (mobile, tablette) le défilement natif est gardé. Coupé si le visiteur a demandé
  // à réduire les animations. Les liens d'ancre (#comment, #tarif…) défilent aussi en douceur.
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const lenis = new Lenis({ autoRaf: true, anchors: true }); // arrêt sous la barre collante : scroll-padding-top (landing.css)
    return () => lenis.destroy();
  }, []);

  // iPhone 3D (chargé après l'affichage de la page)
  useEffect(() => {
    let cancelled = false;
    const sky = skyRef.current;
    const canvas = canvasRef.current;
    if (!sky || !canvas) return;
    import("./phone-scene").then(({ createPhoneScene }) => {
      if (cancelled) return;
      try {
        sceneRef.current = createPhoneScene({
          canvas,
          sky,
          shadow: shadowRef.current,
          assets: ASSETS,
          keys: EX.map((e) => e.key),
          initial: EX[idxRef.current].key,
          getLayout: () => layoutRef.current,
          onReady: () => !cancelled && setThree(true),
          onMode: (m: PhoneMode) => !cancelled && setZoomed(m === "zoom"),
        });
      } catch (err) {
        console.warn("WebGL indisponible, téléphone de secours conservé", err);
      }
    });
    return () => {
      cancelled = true;
      sceneRef.current?.dispose();
      sceneRef.current = null;
    };
  }, []);

  // Défilement automatique (relancé à chaque changement d'exemple)
  useEffect(() => {
    if (!playing) return;
    const t = setInterval(() => {
      if (!document.hidden) go(idxRef.current + 1);
    }, 5000);
    return () => clearInterval(t);
  }, [playing, idx, go]);

  // Flèches du clavier (en haut de page) et balayage sur mobile
  useEffect(() => {
    const sky = skyRef.current;
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).closest("input, textarea") || window.scrollY > innerHeight * 0.6) return;
      if (e.key === "ArrowRight") go(idxRef.current + 1, true);
      if (e.key === "ArrowLeft") go(idxRef.current - 1, true);
      if (e.key === "Escape") exitZoom();
    };
    let x0: number | null = null;
    const onStart = (e: TouchEvent) => {
      x0 = e.touches[0].clientX;
    };
    const onEnd = (e: TouchEvent) => {
      if (x0 === null) return;
      const dx = e.changedTouches[0].clientX - x0;
      if (Math.abs(dx) > 40) go(idxRef.current + (dx < 0 ? 1 : -1), true);
      x0 = null;
    };
    document.addEventListener("keydown", onKey);
    sky?.addEventListener("touchstart", onStart, { passive: true });
    sky?.addEventListener("touchend", onEnd);
    return () => {
      document.removeEventListener("keydown", onKey);
      sky?.removeEventListener("touchstart", onStart);
      sky?.removeEventListener("touchend", onEnd);
    };
  }, [go, exitZoom]);

  const preview = useSyncExternalStore(noSubscribe, readPreview, () => false);
  const reviews: readonly Review[] = R.items.length > 0 ? R.items : preview ? PREVIEW_REVIEWS : [];
  const hasReviews = reviews.length > 0;
  const NAV = hasReviews ? NAV_WITH_REVIEWS : L.nav;
  const ROWS = rows(reviews);

  const h = L.hero;
  const p = L.pricing;
  const c = L.contact;

  return (
    <div className="lp">
      <SiteNav nav={NAV} />
      <div className="frame">
        <header className="hero" id="top">
          <div className={`sky${three ? " three-on" : ""}${zoomed ? " zoom" : ""}`} ref={skyRef} aria-roledescription="carrousel" aria-label="Exemples de sites"
            onPointerEnter={(e) => e.pointerType === "mouse" && setHeld(true)}
            onPointerLeave={(e) => e.pointerType === "mouse" && setHeld(false)}
            onFocus={() => setHeld(true)}
            onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setHeld(false)}
          >
            <picture>
              <source media={TALL_QUERY} srcSet={`${ASSETS}/hero-tall.jpg${V}`} />
              <img className="bg" ref={bgRef} src={`${ASSETS}/hero-wide.jpg${V}`} alt="" fetchPriority="high" />
            </picture>

            <h1 className={`word${wordOut ? " out" : ""}`}>
              <span className="sr-only">{h.wordLabel}</span>
              <span aria-hidden="true">{word}</span>
            </h1>
            <div className="kick">{h.kick}</div>

            <div className="info">
              <p className="punch">
                <span>{h.punch[0]}</span> <span>{h.punch[1]}</span>
              </p>
              <p className="sticker" aria-label={`${h.sticker[0]} ${h.sticker[1]}`}>
                <b>{h.sticker[0]}</b>
                <small>{h.sticker[1]}</small>
              </p>
              <p className="sub">{h.sub}</p>
            </div>
            <AppLink to={site.links.signup} className="cta">
              {h.cta} <Arrow />
            </AppLink>

            <div className="ring" aria-hidden="true" />
            <div className="glow" aria-hidden="true" />
            <div className="pshadow" ref={shadowRef} aria-hidden="true" />
            {/* Fond flouté du mode zoom : un clic dessus ramène le téléphone sur son socle */}
            <div className="veil" onClick={exitZoom} aria-hidden="true" />
            <canvas id="gl" ref={canvasRef} aria-hidden="true" />
            <button type="button" className="zarrow zl" onClick={() => go(idxRef.current - 1, true)} aria-label="Exemple précédent" tabIndex={zoomed ? 0 : -1}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M15 5l-7 7 7 7" />
              </svg>
            </button>
            <button type="button" className="zarrow zr" onClick={() => go(idxRef.current + 1, true)} aria-label="Exemple suivant" tabIndex={zoomed ? 0 : -1}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M9 5l7 7-7 7" />
              </svg>
            </button>
            <div className="stage" aria-live="polite">
              {/* Téléphone de secours tant que la 3D n'est pas prête (ou si WebGL est indisponible) */}
              <div className="phf swap" key={EX[idx].key}>
                {/* eslint-disable-next-line @next/next/no-img-element -- capture d'écran du site d'exemple, export statique */}
                <img src={`${ASSETS}/screen-${EX[idx].key}.jpg${V}`} alt={`Exemple de site : ${EX[idx].label}`} />
              </div>
            </div>

            <div className="dots">
              {EX.map((e, n) => (
                <button key={e.key} type="button" className={n === idx ? "on" : undefined} onClick={() => go(n, true)}>
                  {e.label}
                </button>
              ))}
            </div>
          </div>
        </header>
      </div>

      <main>
        <section className="band" id="comment">
          <div className="wrap">
            <header className="head">
              <h2>{L.steps.title}</h2>
              <p>{L.steps.sub}</p>
            </header>
            <ol className="timeline">
              {L.steps.items.map((s) => (
                <li key={s.title}>
                  <span className="when">{s.when}</span>
                  <h3>{s.title}</h3>
                  <p>{s.text}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {hasReviews ? (
          <section className="band" id="avis">
            <div className="wrap reviews">
              <header className="head">
                <h2>{R.title}</h2>
                <p>{R.sub}</p>
                {R.allLink ? (
                  <a className="textlink" href={R.allLink} target="_blank" rel="noopener noreferrer">
                    {R.allLabel}
                  </a>
                ) : null}
              </header>
            </div>
            <div className="revs">
              <Marquee items={ROWS[0]} />
              <Marquee items={ROWS[1]} reverse />
            </div>
          </section>
        ) : null}

        <section className="band tint" id="tarif">
          <div className="wrap pricing">
            <header className="head">
              <h2>{p.title}</h2>
              <p>{p.sub}</p>
              <AppLink to={site.links.signup} className="cta">
                {p.cta} <Arrow />
              </AppLink>
              <aside className="launch">
                <h3>{p.launch.title}</h3>
                <p>{p.launch.text}</p>
              </aside>
            </header>
            <div className="billwrap">
            <div className="bill">
              <h3>{p.cardTitle}</h3>
              <ul>
                {p.items.map((it) => (
                  <li key={it.label}>
                    <span>{it.label}</span>
                    <i aria-hidden="true" />
                    <b className={it.value === "offerte" ? "free" : undefined}>{it.value}</b>
                  </li>
                ))}
              </ul>
              <div className="total">
                <span>{p.total}</span>
                <p className="sticker">
                  <b>{p.price}</b>
                  <small>{p.per}</small>
                </p>
              </div>
              <p className="fine">{p.note}</p>
            </div>
            </div>
          </div>
        </section>

        <section className="band" id="faq">
          <div className="wrap faq">
            <h2>{L.faq.title}</h2>
            <div>
              {L.faq.items.map((f) => (
                <details key={f.q}>
                  <summary>{f.q}</summary>
                  <p>{f.a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        <section className="band last" id="contact">
          <div className="wrap closing">
            <h2>{c.title}</h2>
            <p>{c.sub}</p>
            <div className="ctas">
              <AppLink to={site.links.signup} className="cta">
                {c.cta} <Arrow />
              </AppLink>
              <AppLink to={site.links.login} className="textlink">
                {c.login}
              </AppLink>
            </div>
            {site.links.email ? (
              <p className="fine">
                {c.emailLabel} <a href={`mailto:${site.links.email}`}>{site.links.email}</a>
              </p>
            ) : null}
          </div>
        </section>
      </main>

      <footer>
        <a className="logo" href="#top" aria-label={site.name}>
          <Logo />
        </a>
        <nav>
          <a href="#comment">Comment ça marche</a>
          {hasReviews ? <a href="#avis">{R.navLabel}</a> : null}
          <a href="#tarif">Tarif</a>
          <a href="#faq">Questions</a>
          <AppLink to={site.links.login}>{L.footer.account}</AppLink>
          <Link href="/cgv">{L.footer.cgv}</Link>
          <Link href="/mentions-legales">{L.footer.legal}</Link>
          {site.links.instagram ? (
            <a href={site.links.instagram} target="_blank" rel="noopener noreferrer">
              Instagram
            </a>
          ) : null}
        </nav>
        <span style={{ opacity: 0.5 }}>© 2026 {site.name}</span>
      </footer>
    </div>
  );
}
