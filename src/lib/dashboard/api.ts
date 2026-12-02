import type { DashboardState, ModificationRequest, SiteContent } from "./types";

/**
 * Adaptateur API Cloudflare Workers.
 * Si NEXT_PUBLIC_DASHBOARD_API_URL est défini, les actions appellent le Worker Cloudflare (D1 + R2).
 * Sinon, le store fonctionne en mode autonome local (localStorage) pour la démo et le développement.
 */

const API_BASE = process.env.NEXT_PUBLIC_DASHBOARD_API_URL?.replace(/\/$/, "") ?? "";

export const isCloudflareApiEnabled = Boolean(API_BASE);

async function apiFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE}${path}`, {
    ...init,
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
  });

  if (!response.ok) {
    throw new Error(`Erreur API Cloudflare (${response.status})`);
  }

  return (await response.json()) as T;
}

export const cloudflareApi = {
  requestMagicLink(email: string) {
    if (!isCloudflareApiEnabled) {
      return Promise.resolve({ ok: true, mode: "local" as const });
    }
    return apiFetch<{ ok: boolean }>("/auth/magic-link", {
      method: "POST",
      body: JSON.stringify({ email }),
    });
  },

  fetchDashboard() {
    if (!isCloudflareApiEnabled) return Promise.resolve(null);
    return apiFetch<DashboardState>("/dashboard");
  },

  saveContent(content: SiteContent) {
    if (!isCloudflareApiEnabled) return Promise.resolve({ ok: true });
    return apiFetch<{ ok: boolean }>("/dashboard/content", {
      method: "PUT",
      body: JSON.stringify(content),
    });
  },

  createModification(payload: Pick<ModificationRequest, "category" | "title" | "details" | "attachments">) {
    if (!isCloudflareApiEnabled) return Promise.resolve({ ok: true });
    return apiFetch<{ ok: boolean }>("/dashboard/modifications", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  validatePreview() {
    if (!isCloudflareApiEnabled) return Promise.resolve({ ok: true });
    return apiFetch<{ ok: boolean }>("/dashboard/site/validate", {
      method: "POST",
    });
  },

  openStripePortal() {
    if (!isCloudflareApiEnabled) return Promise.resolve({ url: null as string | null });
    return apiFetch<{ url: string }>("/billing/portal", {
      method: "POST",
    });
  },
};
