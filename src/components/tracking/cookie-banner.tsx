"use client";

/**
 * Bandeau cookies + chargement du pixel TikTok. Monté une fois dans le layout racine.
 * Rien ne s'affiche ni ne se charge si site.tracking.tiktokPixelId est vide, ni dans /admin.
 * « Refuser » est aussi visible que « Accepter » (exigence CNIL).
 */
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { site } from "@/config/site";
import { CONSENT_EVENT, OPEN_BANNER_EVENT, readConsent, saveConsent, type Consent } from "@/lib/tracking/consent";
import { clearTikTokCookies, loadTikTokPixel, tiktokPixelId, trackPage } from "@/lib/tracking/tiktok";

const C = site.cookies;

/** Le choix enregistré, relu à chaque changement (ce même onglet ou un autre). */
function subscribeConsent(onChange: () => void) {
  window.addEventListener(CONSENT_EVENT, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(CONSENT_EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
}

export function CookieBanner() {
  const pathname = usePathname() ?? "/";
  const isAdmin = pathname.startsWith("/admin");
  // « ssr » côté serveur : le bandeau n'apparaît qu'une fois dans le navigateur.
  const consent = useSyncExternalStore(subscribeConsent, readConsent, () => "ssr" as const);
  const [reopened, setReopened] = useState(false);
  const open = reopened || consent === null;
  const lastPage = useRef<string | null>(null);

  // Lien « Cookies » du pied de page.
  useEffect(() => {
    const reopen = () => setReopened(true);
    window.addEventListener(OPEN_BANNER_EVENT, reopen);
    return () => window.removeEventListener(OPEN_BANNER_EVENT, reopen);
  }, []);

  // Accord donné (maintenant ou lors d'une visite précédente) : on charge le pixel.
  useEffect(() => {
    if (!tiktokPixelId || isAdmin || consent !== "ok" || lastPage.current !== null) return;
    loadTikTokPixel();
    lastPage.current = pathname;
  }, [consent, isAdmin, pathname]);

  // Navigation interne (sans rechargement) : une vue de page de plus.
  useEffect(() => {
    if (isAdmin || lastPage.current === null || lastPage.current === pathname) return;
    lastPage.current = pathname;
    trackPage();
  }, [pathname, isAdmin]);

  function choose(v: Consent) {
    const before = readConsent();
    setReopened(false);
    saveConsent(v);
    if (v === "non" && before === "ok") {
      // Accord retiré : on efface les cookies TikTok et on recharge pour décharger le script.
      clearTikTokCookies();
      window.location.reload();
    }
  }

  if (!tiktokPixelId || isAdmin || !open) return null;

  return (
    <div
      role="dialog"
      aria-labelledby="cookies-titre"
      aria-describedby="cookies-texte"
      className="fixed inset-x-3 bottom-3 z-[1000] mx-auto max-w-[520px] rounded-2xl border border-[#333] bg-[#141414] p-4 text-[#fafafa] shadow-2xl sm:inset-x-auto sm:right-4 sm:bottom-4"
      style={{ fontFamily: "var(--font-inter), system-ui, sans-serif" }}
    >
      <p id="cookies-titre" className="text-sm font-semibold">
        {C.title}
      </p>
      <p id="cookies-texte" className="mt-1 text-[13px] leading-relaxed text-[#a3a3a3]">
        {C.text}{" "}
        <Link href="/mentions-legales#cookies" className="underline underline-offset-2 hover:text-[#fafafa]">
          {C.more}
        </Link>
      </p>
      <div className="mt-3 grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => choose("non")}
          className="rounded-full border border-[#444] px-4 py-2 text-sm font-semibold hover:bg-white/5"
        >
          {C.refuse}
        </button>
        <button
          type="button"
          onClick={() => choose("ok")}
          className="rounded-full border border-[#444] px-4 py-2 text-sm font-semibold hover:bg-white/5"
        >
          {C.accept}
        </button>
      </div>
    </div>
  );
}

/** Lien « Cookies » du pied de page : rouvre le bandeau. Rien si aucun pixel n'est configuré. */
export function CookieSettingsLink({ className }: { className?: string }) {
  if (!tiktokPixelId) return null;
  return (
    <button
      type="button"
      className={className}
      onClick={() => window.dispatchEvent(new Event(OPEN_BANNER_EVENT))}
    >
      {C.manage}
    </button>
  );
}

/**
 * Envoie un événement TikTok une seule fois par navigateur (clé « once »), dès que le visiteur a accepté,
 * même s'il accepte après être arrivé sur la page.
 */
export function TrackOnce({
  event,
  once,
  params,
}: {
  event: string;
  once: string;
  params?: Record<string, unknown>;
}) {
  const paramsJson = JSON.stringify(params ?? {});
  useEffect(() => {
    if (!tiktokPixelId) return;
    const key = `std35_evt_${once}`;
    const fire = () => {
      if (readConsent() !== "ok") return;
      try {
        if (window.localStorage.getItem(key)) return;
        window.localStorage.setItem(key, "1");
      } catch {
        // Stockage bloqué : on envoie quand même (au pire un doublon).
      }
      loadTikTokPixel();
      window.ttq?.track(event, JSON.parse(paramsJson) as Record<string, unknown>);
    };
    fire();
    window.addEventListener(CONSENT_EVENT, fire);
    return () => window.removeEventListener(CONSENT_EVENT, fire);
  }, [event, once, paramsJson]);
  return null;
}
