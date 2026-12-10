import type { DashboardState, MediaAsset, SiteContent } from "./types";

/**
 * Appels du navigateur vers les routes API de l'espace client (même Worker Cloudflare, /api/dashboard/*).
 * Chaque action renvoie l'état complet relu dans D1, ou un message d'erreur prêt à afficher.
 */

export type ApiResult =
  | { ok: true; state: DashboardState; checkoutUrl?: undefined }
  | { ok: true; checkoutUrl: string; state?: undefined }
  | { ok: false; error: string; status: number };

async function call(path: string, init?: RequestInit): Promise<ApiResult> {
  try {
    const response = await fetch(path, { ...init, credentials: "same-origin" });
    const data = (await response.json().catch(() => null)) as
      | { ok: true; state: DashboardState }
      | { ok: true; checkoutUrl: string }
      | { ok: false; error?: string }
      | null;

    if (response.status === 401 && typeof window !== "undefined") {
      // Session expirée pendant l'utilisation : retour à la connexion (rechargement complet voulu, hors composant).
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination
      window.location.assign("/dashboard/connexion");
    }
    if (!response.ok || !data || !data.ok) {
      const error = data && !data.ok && data.error ? data.error : "Impossible d'enregistrer pour le moment. Réessayez.";
      return { ok: false, error, status: response.status };
    }
    return data as ApiResult;
  } catch {
    return { ok: false, error: "Pas de connexion internet. Réessayez.", status: 0 };
  }
}

function json(method: string, body?: unknown): RequestInit {
  return {
    method,
    headers: { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  };
}

export const dashboardApi = {
  fetchDashboard() {
    return call("/api/dashboard");
  },

  saveContent(content: SiteContent, submit: boolean) {
    return call("/api/dashboard/content", json("PUT", { content, submit }));
  },

  createModification(payload: { title: string; details: string; attachments: string[] }) {
    return call("/api/dashboard/modifications", json("POST", payload));
  },

  /** acceptCgv : case « J'accepte les CGV » cochée (obligatoire, vérifiée par le serveur). */
  validatePreview(acceptCgv: boolean) {
    return call("/api/dashboard/site/validate", json("POST", { acceptCgv }));
  },

  uploadMedia(file: File, kind: MediaAsset["kind"]) {
    const form = new FormData();
    form.append("file", file);
    form.append("kind", kind);
    return call("/api/dashboard/media", { method: "POST", body: form });
  },

  removeMedia(id: string) {
    return call(`/api/dashboard/media/${encodeURIComponent(id)}`, { method: "DELETE" });
  },

  /** Site suspendu : adresse du paiement Stripe pour reprendre l'abonnement et le remettre en ligne. */
  resumeSubscription(acceptCgv: boolean) {
    return call("/api/dashboard/billing/reprendre", json("POST", { acceptCgv }));
  },

  /** Résilie à la fin du mois payé (cancel = true) ou annule une résiliation programmée. */
  setCancellation(cancel: boolean) {
    return call("/api/dashboard/billing/resiliation", json("POST", { cancel }));
  },

  /** Portail Stripe (moyen de paiement, factures) : adresse à ouvrir, ou null si indisponible. */
  async openStripePortal(): Promise<{ url: string | null; error?: string }> {
    try {
      const response = await fetch("/api/dashboard/billing/portail", { method: "POST", credentials: "same-origin" });
      const data = (await response.json().catch(() => null)) as { ok: boolean; url?: string; error?: string } | null;
      return { url: data?.ok && data.url ? data.url : null, error: data?.error };
    } catch {
      return { url: null, error: "Pas de connexion internet. Réessayez." };
    }
  },
};
