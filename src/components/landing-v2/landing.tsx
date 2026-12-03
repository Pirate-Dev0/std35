"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { Logo } from "@/components/brand/logo";
import { basePath, site } from "@/config/site";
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
/** Remise en haut de page faite une seule fois par chargement (pas aux navigations internes). */
let topDone = false;
const subscribeReduce =(cb: () => void) => {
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

const Arrow = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M9 5l7 7-7 7" />
  </svg>
);
const Check = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M5 12l5 5 9-10" />
  </svg>
);
const ICONS: Record<string, ReactNode> = {
  star: <path d="M12 3l2.5 5.5L20 9l-4 4 1 6-5-3-5 3 1-6-4-4 5.5-.5z" />,
  phone: (
    <>
      <rect x="7" y="2" width="10" height="20" rx="3" />
      <path d="M11 18h2" />
    </>
  ),
  menu: <path d="M4 6h16M4 12h16M4 18h10" />,
  pin: (
    <>
      <path d="M12 21s-7-6.2-7-12a7 7 0 0 1 14 0c0 5.8-7 12-7 12z" />
      <circle cx="12" cy="9" r="2.5" />
    </>
  ),
  refresh: (
    <>
      <path d="M3 12a9 9 0 1 0 3-6.7" />
      <path d="M3 4v5h5" />
    </>
  ),
  shield: <path d="M12 3l8 3v6c0 4.5-3.4 8.2-8 9-4.6-.8-8-4.5-8-9V6z" />,
};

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
  /** null = choix par défaut : défilement auto, sauf si l'utilisateur préfère réduire les animations. */
  const [playChoice, setPlayChoice] = useState<boolean | null>(null);
  const reduced = useSyncExternalStore(subscribeReduce, () => matchMedia(REDUCE_QUERY).matches, () => false);
  const playing = playChoice ?? !reduced;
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
    if (user) autoZoomRef.current = true;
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

  // Ouverture de la page : toujours en haut (hero), pas là où on s'était arrêté.
  // Sans ça, le navigateur (Safari surtout) ramène la page à l'ancienne position, souvent le footer.
  // On garde le comportement normal pour un lien avec ancre (#tarif…) et pour le bouton « Retour ».
  useEffect(() => {
    if (topDone) return;
    topDone = true;
    const nav = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined;
    if (location.hash || nav?.type === "back_forward") return;
    history.scrollRestoration = "manual";
    const toTop = () => window.scrollTo({ top: 0, left: 0, behavior: "instant" });
    toTop();
    // Le navigateur peut encore restaurer l'ancienne position à la fin du chargement
    if (document.readyState !== "complete") window.addEventListener("load", () => requestAnimationFrame(toTop), { once: true });
  }, []);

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
        const top = 64; // sous le bouton play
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

  const h = L.hero;
  const p = L.pricing;
  const c = L.contact;

  return (
    <div className="lp">
      <div className="frame">
        <header className="hero" id="top">
          <nav className="nav">
            <a className="logo" href="#top" aria-label={site.name}>
              <Logo />
            </a>
            <div className="links">
              {L.nav.map((n) => (
                <a key={n.href} href={n.href}>
                  {n.label}
                </a>
              ))}
            </div>
            <div className="icons">
              <AppLink to={site.links.login} aria-label={L.footer.account}>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                  <circle cx="12" cy="12" r="9.5" />
                  <circle cx="12" cy="10" r="3" />
                  <path d="M6.5 18.5c1.3-2.2 3.2-3.3 5.5-3.3s4.2 1.1 5.5 3.3" />
                </svg>
              </AppLink>
              <a href="#contact" aria-label="Nous contacter">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M4 5h16v12H8l-4 4z" />
                </svg>
                <span className="badge" />
              </a>
            </div>
          </nav>

          <div className={`sky${three ? " three-on" : ""}${zoomed ? " zoom" : ""}`} ref={skyRef} aria-roledescription="carrousel" aria-label="Exemples de sites">
            <picture>
              <source media={TALL_QUERY} srcSet={`${ASSETS}/hero-tall.jpg${V}`} />
              <img className="bg" ref={bgRef} src={`${ASSETS}/hero-wide.jpg${V}`} alt="" fetchPriority="high" />
            </picture>

            <div className="over">{h.over}</div>
            <h1 className={`word${wordOut ? " out" : ""}`} aria-label={h.wordLabel}>
              {word}
            </h1>
            <div className="kick">
              {h.kick}{" "}
              <svg viewBox="0 0 60 20" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" aria-hidden="true">
                <path d="M2 14c14 6 34 2 56-12" />
              </svg>
            </div>

            <div className="info">
              <strong>
                <span>{h.punch[0]}</span> <span>{h.punch[1]}</span>
              </strong>
              <b>
                {h.price} <small>{h.per}</small>
              </b>
              <span>{h.sub}</span>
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
            <button
              type="button"
              className="play"
              onClick={() => setPlayChoice(!playing)}
              aria-label={playing ? "Mettre en pause le défilement" : "Lancer le défilement"}
            >
              {playing ? (
                <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <rect x="6" y="5" width="4" height="14" rx="1" />
                  <rect x="14" y="5" width="4" height="14" rx="1" />
                </svg>
              ) : (
                <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <path d="M8 5l11 7-11 7z" />
                </svg>
              )}
            </button>
          </div>
        </header>
      </div>

      <main>
        <section className="band" id="comment">
          <div className="wrap">
            <h2>{L.steps.title}</h2>
            <p className="sub">{L.steps.sub}</p>
            <div className="steps">
              {L.steps.items.map((s, n) => (
                <div className="step" key={s.title}>
                  <div className="n">{n + 1}</div>
                  <h3>{s.title}</h3>
                  <p>{s.text}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="band" style={{ paddingTop: 0 }}>
          <div className="wrap">
            <h2>{L.included.title}</h2>
            <p className="sub">{L.included.sub}</p>
            <div className="incs">
              {L.included.items.map((it) => (
                <div className="inc" key={it.title}>
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                    {ICONS[it.icon]}
                  </svg>
                  <h3>{it.title}</h3>
                  <p>{it.text}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="band" id="tarif" style={{ paddingTop: 0 }}>
          <div className="wrap pricing">
            <div className="pcard">
              <div className="big">
                {p.price}
                <small> {p.per}</small>
              </div>
              <div className="old">
                <s>{p.strike}</s> <b>{p.free}</b>
              </div>
              <ul>
                {p.items.map((it) => (
                  <li key={it}>
                    <Check />
                    {it}
                  </li>
                ))}
              </ul>
              <AppLink to={site.links.signup} className="cta">
                {p.cta} <Arrow />
              </AppLink>
              <p className="note" style={{ marginTop: 14, color: "#3a1f33", opacity: 0.75 }}>
                {p.note}
              </p>
            </div>
            <div className="faq" id="faq">
              <h3>{L.faq.title}</h3>
              {L.faq.items.map((f) => (
                <details key={f.q}>
                  <summary>{f.q}</summary>
                  <p>{f.a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        <section className="band" id="contact" style={{ paddingTop: 0 }}>
          <div className="wrap contact">
            <div>
              <h2>{c.title}</h2>
              <p className="sub" style={{ marginBottom: 16 }}>
                {c.sub}
              </p>
              {site.links.email ? (
                <p className="note">
                  {c.emailLabel} <a href={`mailto:${site.links.email}`}>{site.links.email}</a>
                </p>
              ) : null}
            </div>
            <div className="ctas">
              <AppLink to={site.links.signup} className="cta">
                {c.cta} <Arrow />
              </AppLink>
              <AppLink to={site.links.login} className="cta ghost">
                {c.login}
              </AppLink>
            </div>
          </div>
        </section>
      </main>

      <footer>
        <a className="logo" href="#top" aria-label={site.name}>
          <Logo />
        </a>
        <nav>
          <a href="#comment">Comment ça marche</a>
          <a href="#tarif">Tarif</a>
          <a href="#faq">FAQ</a>
          <AppLink to={site.links.login}>{L.footer.account}</AppLink>
          <Link href="/mentions-legales">{L.footer.legal}</Link>
        </nav>
        <span style={{ opacity: 0.5 }}>© 2026 {site.name}</span>
      </footer>
    </div>
  );
}
