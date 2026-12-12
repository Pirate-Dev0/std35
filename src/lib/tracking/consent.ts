/**
 * Consentement aux cookies publicitaires (pixel TikTok), gardé dans le navigateur.
 * Le choix (accepter ou refuser) est redemandé au bout de 6 mois, comme le recommande la CNIL.
 */

export type Consent = "ok" | "non";

const KEY = "std35_cookies";
/** Après cet événement (sur window), relire le consentement. */
export const CONSENT_EVENT = "std35:consent";
/** Événement qui rouvre le bandeau (lien « Cookies » du pied de page). */
export const OPEN_BANNER_EVENT = "std35:cookies-ouvrir";

const SIX_MONTHS_MS = 182 * 24 * 60 * 60 * 1000;

/** Le choix en cours, ou null s'il n'y en a pas (ou s'il a plus de 6 mois). */
export function readConsent(): Consent | null {
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return null;
    const { v, at } = JSON.parse(raw) as { v?: unknown; at?: unknown };
    if ((v !== "ok" && v !== "non") || typeof at !== "number") return null;
    if (Date.now() - at > SIX_MONTHS_MS) return null;
    return v;
  } catch {
    return null;
  }
}

export function saveConsent(v: Consent) {
  try {
    window.localStorage.setItem(KEY, JSON.stringify({ v, at: Date.now() }));
  } catch {
    // Stockage bloqué (navigation privée stricte) : le choix vaut pour cette page seulement.
  }
  window.dispatchEvent(new Event(CONSENT_EVENT));
}

export function openCookieBanner() {
  window.dispatchEvent(new Event(OPEN_BANNER_EVENT));
}
