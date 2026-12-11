/**
 * Création automatique des sites (skill n°1).
 *
 * Parcours : le client envoie sa fiche → `triggerBuild` lance la GitHub Action du repo std35-sites
 * (repository_dispatch « creer-site ») → l'Action lit la source par /api/sites/clients/[id], code le site
 * avec Claude Code, lance les vérifs, puis renvoie son état par /api/sites/clients/[id]/build
 * → Ethan valide ou relance depuis l'admin (/api/admin/clients/[id]/build).
 *
 * Les routes /api/sites/* sont réservées à l'Action : jeton SITES_API_TOKEN dans l'en-tête Authorization.
 */
import { NextResponse } from "next/server";
import type { MediaAsset, MenuCategory, OpeningHour } from "@/lib/dashboard/types";
import { DEFAULT_HOURS, type ClientRow } from "@/lib/dashboard/server";

/** Types de commerce dont le site est créé tout seul à l'envoi de la fiche. Les autres : lancement manuel depuis l'admin. */
export const AUTO_BUILD_TYPES: ClientRow["business_type"][] = ["restaurant", "cafe"];

export const BUILD_STATES = ["queued", "running", "awaiting_ethan", "approved", "failed"] as const;
export type BuildState = (typeof BUILD_STATES)[number];

const DEFAULT_SITES_REPO = "Pirate-Dev0/std35-sites";
const DEFAULT_SITES_DOMAIN = "std35.com";
const MAX_REPORT_BYTES = 200_000;
const MAX_FEEDBACK = 4000;

/** Sous-domaines jamais donnés à un client. */
const RESERVED_SLUGS = new Set([
  "www", "std35", "admin", "api", "app", "dashboard", "mail", "email", "contact", "aide", "support",
  "status", "blog", "cdn", "static", "assets", "media", "demo", "test", "preview", "apercu",
]);

export function sitesDomain(env: CloudflareEnv) {
  return env.SITES_DOMAIN?.trim() || DEFAULT_SITES_DOMAIN;
}

export function previewUrlFor(env: CloudflareEnv, slug: string) {
  return `https://${slug}.${sitesDomain(env)}`;
}

// ---------------------------------------------------------------------------
// Jeton de l'Action
// ---------------------------------------------------------------------------

function sameSecret(a: string, b: string) {
  const enc = new TextEncoder();
  const x = enc.encode(a);
  const y = enc.encode(b);
  let diff = x.length ^ y.length;
  for (let i = 0; i < Math.max(x.length, y.length); i++) diff |= (x[i] ?? 0) ^ (y[i] ?? 0);
  return diff === 0;
}

/** null si la requête porte le bon jeton, sinon la réponse d'erreur à renvoyer telle quelle. */
export function checkSitesToken(request: Request, env: CloudflareEnv): Response | null {
  const expected = env.SITES_API_TOKEN?.trim();
  if (!expected) return NextResponse.json({ ok: false, error: "SITES_API_TOKEN n'est pas configuré." }, { status: 503 });
  const header = request.headers.get("authorization") ?? "";
  const token = header.startsWith("Bearer ") ? header.slice(7).trim() : "";
  if (!token || !sameSecret(token, expected)) {
    return NextResponse.json({ ok: false, error: "Jeton invalide." }, { status: 401 });
  }
  return null;
}

// ---------------------------------------------------------------------------
// Adresse de l'aperçu (slug)
// ---------------------------------------------------------------------------

export function slugify(value: string) {
  return value
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/&/g, " et ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40)
    .replace(/-+$/g, "");
}

/** Donne au client un slug libre (nom du commerce, puis nom + ville, puis un numéro) s'il n'en a pas encore. */
export async function ensureSlug(db: D1Database, client: ClientRow): Promise<string> {
  if (client.slug) return client.slug;
  const name = slugify(client.business_name) || "site";
  const withCity = slugify(`${client.business_name} ${client.city}`) || name;
  const candidates = [name, withCity];
  for (let n = 2; n <= 50; n++) candidates.push(`${withCity}-${n}`);

  for (const candidate of candidates) {
    if (candidate.length < 3 || RESERVED_SLUGS.has(candidate)) continue;
    // L'index unique tranche si deux créations tombent sur le même slug au même moment.
    const result = await db
      .prepare(
        `UPDATE clients SET slug = ?1 WHERE id = ?2 AND slug IS NULL
           AND NOT EXISTS (SELECT 1 FROM clients WHERE slug = ?1)`
      )
      .bind(candidate, client.id)
      .run()
      .catch(() => null);
    if (result?.meta.changes) return candidate;
  }
  throw new Error("Impossible de trouver une adresse libre pour ce site.");
}

// ---------------------------------------------------------------------------
// Lancement de la GitHub Action
// ---------------------------------------------------------------------------

export type TriggerResult =
  | { ok: true; slug: string; dispatched: true }
  | { ok: true; slug: string; dispatched: false; reason: string }
  | { ok: false; error: string };

/** Vrai si une création « en cours » n'a pas donné de nouvelles depuis plus de 70 min (dates D1 en UTC). */
export function buildLooksStuck(updatedAt: string | null | undefined) {
  if (!updatedAt) return true;
  const time = Date.parse(`${updatedAt.replace(" ", "T")}Z`);
  return Number.isNaN(time) || Date.now() - time > 70 * 60_000;
}

async function getClient(db: D1Database, clientId: string) {
  return db.prepare("SELECT * FROM clients WHERE id = ?").bind(clientId).first<ClientRow>();
}

/**
 * Met la création en file (`queued`) et prévient la GitHub Action.
 * Sans GITHUB_DISPATCH_TOKEN (en local, par exemple), la création reste en file sans être lancée.
 */
export async function triggerBuild(
  env: CloudflareEnv,
  clientId: string,
  options: { feedback?: string } = {}
): Promise<TriggerResult> {
  const client = await getClient(env.DB, clientId);
  if (!client) return { ok: false, error: "Client introuvable." };
  // « En cours » depuis plus de 70 min (l'Action est coupée à 60) : elle est morte sans prévenir, on peut relancer.
  if (client.build_state === "running" && !buildLooksStuck(client.build_updated_at)) {
    return { ok: false, error: "Une création est déjà en cours pour ce site : attends qu'elle se termine." };
  }

  const slug = await ensureSlug(env.DB, client);
  const feedback = (options.feedback ?? "").trim().slice(0, MAX_FEEDBACK);
  const attempt = client.build_attempts + 1;
  await env.DB.prepare(
    `UPDATE clients SET build_state = 'queued', build_feedback = ?, build_attempts = ?,
       build_updated_at = datetime('now'), updated_at = datetime('now') WHERE id = ?`
  )
    .bind(feedback || null, attempt, client.id)
    .run();

  const token = env.GITHUB_DISPATCH_TOKEN?.trim();
  if (!token) return { ok: true, slug, dispatched: false, reason: "GITHUB_DISPATCH_TOKEN n'est pas configuré." };

  const repo = env.SITES_REPO?.trim() || DEFAULT_SITES_REPO;
  const response = await fetch(`https://api.github.com/repos/${repo}/dispatches`, {
    method: "POST",
    headers: {
      Accept: "application/vnd.github+json",
      Authorization: `Bearer ${token}`,
      "User-Agent": "std35-app",
      "X-GitHub-Api-Version": "2022-11-28",
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      event_type: "creer-site",
      client_payload: { clientId: client.id, slug, feedback, essai: attempt },
    }),
  }).catch(() => null);

  if (!response || !response.ok) {
    const status = response ? `HTTP ${response.status}` : "pas de réponse";
    return { ok: true, slug, dispatched: false, reason: `GitHub n'a pas accepté le lancement (${status}).` };
  }
  return { ok: true, slug, dispatched: true };
}

// ---------------------------------------------------------------------------
// Source du site (lue par l'Action)
// ---------------------------------------------------------------------------

function parse<T>(value: string | null | undefined, fallback: T): T {
  if (!value) return fallback;
  try {
    return JSON.parse(value) as T;
  } catch {
    return fallback;
  }
}

export interface SiteSource {
  client: {
    id: string;
    slug: string;
    ownerName: string;
    businessName: string;
    businessType: string;
    city: string;
    previewUrl: string;
    liveDomain: string;
  };
  content: {
    tagline: string;
    shortDescription: string;
    phone: string;
    address: string;
    googleMapsUrl: string;
    bookingUrl: string;
    instagramHandle: string;
    primaryCtaLabel: string;
    hours: OpeningHour[];
    menu: MenuCategory[];
    extraNotes: string;
    submittedAt: string | null;
  };
  media: {
    id: string;
    kind: MediaAsset["kind"] | "modification_attachment";
    filename: string;
    mimeType: string;
    sizeBytes: number;
    caption: string;
    /** Chemin à appeler avec le même jeton pour télécharger le fichier. */
    downloadPath: string;
  }[];
  legal: { legalName: string; siret: string; legalAddress: string };
  build: {
    state: string | null;
    feedback: string;
    attempt: number;
    siteVersion: number;
    publishedVersion: number;
  };
}

export async function getSiteSource(env: CloudflareEnv, clientId: string): Promise<SiteSource | null> {
  const client = await getClient(env.DB, clientId);
  if (!client) return null;
  const slug = await ensureSlug(env.DB, client);

  const content = await env.DB.prepare("SELECT * FROM site_contents WHERE client_id = ?")
    .bind(client.id)
    .first<Record<string, string | null>>();
  const media = await env.DB.prepare(
    `SELECT id, kind, filename, mime_type, size_bytes, caption FROM media_assets
     WHERE client_id = ? AND kind IN ('logo', 'photo', 'menu_pdf') ORDER BY created_at ASC`
  )
    .bind(client.id)
    .all<{ id: string; kind: SiteSource["media"][number]["kind"]; filename: string; mime_type: string; size_bytes: number; caption: string | null }>();

  return {
    client: {
      id: client.id,
      slug,
      ownerName: client.owner_name,
      businessName: client.business_name,
      businessType: client.business_type,
      city: client.city,
      previewUrl: previewUrlFor(env, slug),
      liveDomain: client.live_domain ?? "",
    },
    content: {
      tagline: content?.tagline ?? "",
      shortDescription: content?.short_description ?? "",
      phone: content?.phone ?? "",
      address: content?.address ?? "",
      googleMapsUrl: content?.google_maps_url ?? "",
      bookingUrl: content?.booking_url ?? "",
      instagramHandle: content?.instagram_handle ?? "",
      primaryCtaLabel: content?.primary_cta_label ?? "Appeler ou commander",
      hours: parse<OpeningHour[]>(content?.hours_json, DEFAULT_HOURS),
      menu: parse<MenuCategory[]>(content?.menu_json, []),
      extraNotes: content?.extra_notes ?? "",
      submittedAt: content?.submitted_at ?? null,
    },
    media: media.results.map((m) => ({
      id: m.id,
      kind: m.kind,
      filename: m.filename,
      mimeType: m.mime_type,
      sizeBytes: m.size_bytes,
      caption: m.caption ?? "",
      downloadPath: `/api/sites/clients/${client.id}/media/${m.id}`,
    })),
    legal: {
      legalName: client.legal_name ?? "",
      siret: client.siret ?? "",
      legalAddress: client.legal_address ?? "",
    },
    build: {
      state: client.build_state,
      feedback: client.build_feedback ?? "",
      attempt: client.build_attempts,
      siteVersion: client.site_version,
      publishedVersion: client.published_version,
    },
  };
}

// ---------------------------------------------------------------------------
// État envoyé par l'Action
// ---------------------------------------------------------------------------

export interface BuildUpdate {
  state?: unknown;
  /** Numéro de version envoyé dans R2 (sites/<slug>/v<N>/), avec state = awaiting_ethan. */
  version?: unknown;
  /** Rapport des vérifs (objet JSON libre : vérifs, captures, manques, doutes). */
  report?: unknown;
  /** Mentions légales trouvées (seulement si elles sont sûres). */
  legal?: { legalName?: unknown; siret?: unknown; legalAddress?: unknown };
  /** Textes écrits par Claude : rangés dans la fiche seulement si le client n'a rien écrit. */
  texts?: { tagline?: unknown; shortDescription?: unknown };
}

export type UpdateResult = { ok: true } | { ok: false; error: string; status?: number };

const str = (value: unknown, max: number) => (typeof value === "string" ? value.trim().slice(0, max) : "");

export async function applyBuildUpdate(env: CloudflareEnv, clientId: string, update: BuildUpdate): Promise<UpdateResult> {
  const client = await getClient(env.DB, clientId);
  if (!client) return { ok: false, error: "Client introuvable.", status: 404 };
  if (client.build_state !== "queued" && client.build_state !== "running") {
    // Une Action en retard ne doit pas écraser un aperçu déjà validé ou une nouvelle demande.
    return { ok: false, error: `Aucune création en cours (état : ${client.build_state ?? "aucun"}).`, status: 409 };
  }

  const state = update.state;
  if (state !== "running" && state !== "awaiting_ethan" && state !== "failed") {
    return { ok: false, error: "state doit valoir running, awaiting_ethan ou failed." };
  }

  let report: string | null = null;
  if (update.report !== undefined) {
    report = JSON.stringify(update.report);
    if (report.length > MAX_REPORT_BYTES) return { ok: false, error: "Rapport trop lourd (200 Ko maximum)." };
  }

  if (state === "running") {
    await env.DB.prepare(
      "UPDATE clients SET build_state = 'running', build_updated_at = datetime('now') WHERE id = ?"
    )
      .bind(client.id)
      .run();
    return { ok: true };
  }

  if (state === "failed") {
    await env.DB.prepare(
      `UPDATE clients SET build_state = 'failed', build_report_json = COALESCE(?, build_report_json),
         build_updated_at = datetime('now') WHERE id = ?`
    )
      .bind(report, client.id)
      .run();
    return { ok: true };
  }

  // awaiting_ethan : une nouvelle version est dans R2, prête à être relue dans l'admin.
  const version = typeof update.version === "number" && Number.isInteger(update.version) ? update.version : NaN;
  if (!(version > client.site_version)) {
    return { ok: false, error: `version doit être un entier supérieur à ${client.site_version}.` };
  }
  if (!client.slug) return { ok: false, error: "Le site n'a pas encore d'adresse (slug)." };

  const siret = str(update.legal?.siret, 20).replace(/\s+/g, "");
  if (siret && !/^\d{14}$/.test(siret)) return { ok: false, error: "SIRET invalide (14 chiffres)." };
  const legalName = str(update.legal?.legalName, 200);
  const legalAddress = str(update.legal?.legalAddress, 300);

  const statements = [
    env.DB.prepare(
      `UPDATE clients SET build_state = 'awaiting_ethan', site_version = ?, preview_url = ?,
         build_report_json = COALESCE(?, build_report_json),
         legal_name = COALESCE(NULLIF(?, ''), legal_name), siret = COALESCE(NULLIF(?, ''), siret),
         legal_address = COALESCE(NULLIF(?, ''), legal_address),
         build_updated_at = datetime('now'), updated_at = datetime('now') WHERE id = ?`
    ).bind(version, previewUrlFor(env, client.slug), report, legalName, siret, legalAddress, client.id),
  ];

  const tagline = str(update.texts?.tagline, 200);
  const description = str(update.texts?.shortDescription, 2000);
  if (tagline || description) {
    statements.push(
      env.DB.prepare(
        `UPDATE site_contents SET
           tagline = CASE WHEN tagline = '' THEN ? ELSE tagline END,
           short_description = CASE WHEN short_description = '' THEN ? ELSE short_description END
         WHERE client_id = ?`
      ).bind(tagline, description, client.id)
    );
  }
  await env.DB.batch(statements);
  return { ok: true };
}

/**
 * Ethan valide l'aperçu : la création est close et cette version devient celle que voient le client
 * et les visiteurs (le passage à « Aperçu prêt » se fait par updateClient).
 */
export async function markApproved(db: D1Database, clientId: string) {
  await db
    .prepare(
      `UPDATE clients SET build_state = 'approved', published_version = site_version,
         build_updated_at = datetime('now') WHERE id = ?`
    )
    .bind(clientId)
    .run();
}
