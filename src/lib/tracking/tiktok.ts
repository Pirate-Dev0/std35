/**
 * Pixel TikTok : chargé seulement après accord (voir consent.ts et components/tracking/cookie-banner.tsx).
 * Événements envoyés : PageView (chaque page), CompleteRegistration (compte créé), Subscribe (abonnement payé).
 */
import { site } from "@/config/site";
import { readConsent } from "./consent";

type Ttq = unknown[] & {
  page: () => void;
  track: (event: string, params?: Record<string, unknown>) => void;
  load: (id: string) => void;
  [method: string]: unknown;
};

declare global {
  interface Window {
    ttq?: Ttq;
    TiktokAnalyticsObject?: string;
  }
}

export const tiktokPixelId: string = site.tracking.tiktokPixelId;

/** Le pixel peut tourner : un ID est configuré et le visiteur a accepté. */
export function trackingAllowed() {
  return Boolean(tiktokPixelId) && readConsent() === "ok";
}

/**
 * Code de base officiel de TikTok, réécrit en TypeScript : une file d'attente `ttq` qui garde les appels
 * jusqu'à ce que le script events.js soit téléchargé. Ne fait rien si le pixel est déjà chargé.
 */
export function loadTikTokPixel() {
  if (!trackingAllowed() || window.ttq?.load) return;

  const methods = [
    "page", "track", "identify", "instances", "debug", "on", "off", "once", "ready", "alias", "group",
    "enableCookie", "disableCookie", "holdConsent", "revokeConsent", "grantConsent",
  ];
  window.TiktokAnalyticsObject = "ttq";
  const ttq = (window.ttq ?? []) as Ttq;
  window.ttq = ttq;
  const defer = (target: Record<string, unknown> & unknown[], method: string) => {
    target[method] = (...args: unknown[]) => {
      target.push([method, ...args]);
    };
  };
  for (const m of methods) defer(ttq, m);
  ttq.instance = (id: string) => {
    const all = ttq._i as Record<string, Ttq>;
    const inst = all[id] ?? ([] as unknown as Ttq);
    for (const m of methods) defer(inst, m);
    return inst;
  };
  ttq.load = (id: string) => {
    const src = "https://analytics.tiktok.com/i18n/pixel/events.js";
    const i = (ttq._i ??= {}) as Record<string, unknown[] & { _u?: string }>;
    i[id] = [];
    i[id]._u = src;
    ((ttq._t ??= {}) as Record<string, number>)[id] = Date.now();
    ((ttq._o ??= {}) as Record<string, unknown>)[id] = {};
    const script = document.createElement("script");
    script.async = true;
    script.src = `${src}?sdkid=${encodeURIComponent(id)}&lib=ttq`;
    document.head.appendChild(script);
  };

  ttq.load(tiktokPixelId);
  ttq.page();
}

export function trackPage() {
  if (trackingAllowed() && window.ttq?.page) window.ttq.page();
}

/** Efface les cookies TikTok déjà posés (quand le visiteur retire son accord). */
export function clearTikTokCookies() {
  const names = document.cookie
    .split(";")
    .map((c) => c.split("=")[0]?.trim() ?? "")
    .filter((n) => n.startsWith("_tt") || n.startsWith("ttcsid"));
  const host = window.location.hostname;
  const domains = ["", host, `.${host.replace(/^www\./, "")}`];
  for (const name of names) {
    for (const d of domains) {
      document.cookie = `${name}=; Max-Age=0; path=/${d ? `; domain=${d}` : ""}`;
    }
  }
}
