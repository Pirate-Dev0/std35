/**
 * Admin : suivi des créations automatiques (skill n°1) pour la page « Créations Claude » et la fiche client.
 * Lecture seule ; les actions (Valider, Refaire) passent par /api/admin/clients/[id]/build.
 */
import { adminAgo, adminDateTime } from "@/lib/admin/format";
import { buildLooksStuck, previewUrlFor } from "@/lib/sites/server";
import type { BuildState } from "@/lib/sites/server";

/** Rapport envoyé par l'Action (publier.ts quand c'est prêt, echec.ts sinon). Tous les champs sont optionnels. */
export interface BuildReport {
  ok?: boolean;
  erreur?: string;
  journal?: string;
  notes?: string;
  bloquants?: string[];
  avertissements?: string[];
  manques?: string[];
  captures?: string[];
  siret?: { statut?: string; message?: string };
}

export interface BuildRow {
  id: string;
  business_name: string;
  business_type: string;
  city: string;
  site_status: string;
  slug: string | null;
  build_state: BuildState | null;
  build_feedback: string | null;
  build_attempts: number;
  build_report_json: string | null;
  build_updated_at: string | null;
  site_version: number;
  published_version: number;
}

export function parseReport(value: string | null | undefined): BuildReport {
  if (!value) return {};
  try {
    const data = JSON.parse(value) as unknown;
    return data && typeof data === "object" ? (data as BuildReport) : {};
  } catch {
    return {};
  }
}

const strings = (value: unknown) => (Array.isArray(value) ? value.filter((v): v is string => typeof v === "string") : []);

/** Rapport nettoyé : seulement des chaînes et des listes de chaînes, rien d'autre ne part vers le navigateur. */
export function cleanReport(report: BuildReport) {
  const journal = typeof report.journal === "string" && report.journal.startsWith("https://github.com/") ? report.journal : "";
  return {
    erreur: typeof report.erreur === "string" ? report.erreur : "",
    journal,
    notes: typeof report.notes === "string" ? report.notes.slice(0, 4000) : "",
    bloquants: strings(report.bloquants),
    avertissements: strings(report.avertissements),
    manques: strings(report.manques),
    captures: strings(report.captures).filter((c) => c.startsWith("https://")),
  };
}

/** Lien signé vers une version pas encore validée (même calcul que le Worker std35-sites, src/apercu.ts). */
export async function signedPreviewUrl(env: CloudflareEnv, slug: string, version: number): Promise<string> {
  const base = previewUrlFor(env, slug);
  const secret = env.SITES_PREVIEW_SECRET?.trim();
  if (!secret || version < 1) return "";
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const mac = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(`${slug}:${version}`));
  const signature = [...new Uint8Array(mac)]
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("")
    .slice(0, 32);
  return `${base}/?apercu=${version}.${signature}`;
}

const BUILD_COLUMNS = `id, business_name, business_type, city, site_status, slug, build_state, build_feedback, build_attempts,
  build_report_json, build_updated_at, site_version, published_version`;

/** Toutes les créations lancées au moins une fois, les plus récentes en haut. */
export async function listBuilds(db: D1Database): Promise<BuildRow[]> {
  const { results } = await db
    .prepare(
      `SELECT ${BUILD_COLUMNS} FROM clients WHERE build_state IS NOT NULL
       ORDER BY COALESCE(build_updated_at, updated_at) DESC`,
    )
    .all<BuildRow>();
  return results ?? [];
}

export async function getBuild(db: D1Database, clientId: string): Promise<BuildRow | null> {
  return db.prepare(`SELECT ${BUILD_COLUMNS} FROM clients WHERE id = ?`).bind(clientId).first<BuildRow>();
}

/** Ce que l'écran reçoit pour une création (page « Créations Claude » et fiche client). */
export interface AdminBuildItem {
  clientId: string;
  businessName: string;
  businessType: string;
  city: string;
  siteStatus: string;
  /** null : aucune création lancée pour ce client. */
  state: BuildState | null;
  /** « En cours » sans nouvelles depuis plus de 70 min : l'Action est morte, on peut relancer. */
  stuck: boolean;
  attempts: number;
  feedback: string;
  version: number;
  publishedVersion: number;
  updatedAt: string;
  ago: string;
  /** Aperçu de la dernière version (lien signé tant qu'elle n'est pas validée). */
  previewUrl: string;
  report: ReturnType<typeof cleanReport>;
}

export async function toBuildItem(env: CloudflareEnv, row: BuildRow): Promise<AdminBuildItem> {
  let previewUrl = "";
  if (row.slug && row.site_version > 0) {
    previewUrl =
      row.site_version === row.published_version
        ? previewUrlFor(env, row.slug)
        : await signedPreviewUrl(env, row.slug, row.site_version);
  }
  return {
    clientId: row.id,
    businessName: row.business_name,
    businessType: row.business_type,
    city: row.city,
    siteStatus: row.site_status,
    state: row.build_state,
    stuck: row.build_state === "running" && buildLooksStuck(row.build_updated_at),
    attempts: row.build_attempts,
    feedback: row.build_feedback ?? "",
    version: row.site_version,
    publishedVersion: row.published_version,
    updatedAt: adminDateTime(row.build_updated_at),
    ago: adminAgo(row.build_updated_at),
    previewUrl,
    report: cleanReport(parseReport(row.build_report_json)),
  };
}

/** Compteurs du menu : aperçus à valider, créations en cours. */
export async function getBuildCounts(db: D1Database) {
  const row = await db
    .prepare(
      `SELECT SUM(build_state = 'awaiting_ethan') AS review, SUM(build_state IN ('queued', 'running')) AS running
       FROM clients`,
    )
    .first<{ review: number | null; running: number | null }>();
  return { review: row?.review ?? 0, running: row?.running ?? 0 };
}
