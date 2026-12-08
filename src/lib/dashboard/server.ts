/**
 * Accès aux données de l'espace client dans Cloudflare D1 (côté serveur uniquement).
 * Transforme les lignes SQL (cloudflare/migrations/0001_initial.sql) en DashboardState pour l'interface.
 */
import { DAILY_MODIFICATION_LIMIT } from "./constants";
import type {
  ActivityItem,
  BusinessType,
  ClientProfile,
  DashboardState,
  DesignStyle,
  InvoiceRecord,
  MediaAsset,
  MenuCategory,
  ModificationCategory,
  ModificationRequest,
  OpeningHour,
  PlanTier,
  SiteContent,
  SiteStatus,
} from "./types";

const TIME_ZONE = "Europe/Paris";

export const BUSINESS_TYPES: BusinessType[] = [
  "restaurant",
  "cafe",
  "boulangerie",
  "coiffeur",
  "artisan",
  "commerce",
];

export const DEFAULT_HOURS: OpeningHour[] = [
  "Lundi",
  "Mardi",
  "Mercredi",
  "Jeudi",
  "Vendredi",
  "Samedi",
  "Dimanche",
].map((day) => ({ day, closed: false, lunch: "", dinner: "" }));

// ---------------------------------------------------------------------------
// Dates
// ---------------------------------------------------------------------------

/** Les dates SQLite datetime('now') sont en UTC sans « Z ». */
function parseSqlDate(value: string | null | undefined): Date | null {
  if (!value) return null;
  const iso = /[zZ]|[+-]\d\d:?\d\d$/.test(value) ? value : `${value.replace(" ", "T")}Z`;
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? null : date;
}

function toIso(value: string | null | undefined): string | null {
  return parseSqlDate(value)?.toISOString() ?? null;
}

/** Jour AAAA-MM-JJ à l'heure de Paris : sert au quota de demandes par jour. */
export function parisDayKey(date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

function formatDateTime(value: string | null | undefined): string {
  const date = parseSqlDate(value);
  if (!date) return "";
  const minutes = Math.round((Date.now() - date.getTime()) / 60_000);
  if (minutes < 2) return "À l'instant";
  if (minutes < 60) return `Il y a ${minutes} min`;
  const sameDay = parisDayKey(date) === parisDayKey();
  const time = new Intl.DateTimeFormat("fr-FR", { timeZone: TIME_ZONE, hour: "2-digit", minute: "2-digit" }).format(date);
  if (sameDay) return `Aujourd'hui, ${time}`;
  return new Intl.DateTimeFormat("fr-FR", {
    timeZone: TIME_ZONE,
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
}

function formatDay(value: string | null | undefined): string {
  const date = parseSqlDate(value);
  if (!date) return "";
  return new Intl.DateTimeFormat("fr-FR", { timeZone: TIME_ZONE, day: "numeric", month: "long", year: "numeric" }).format(date);
}

function monthsBetween(startIso: string | null, now = new Date()): number {
  if (!startIso) return 0;
  const start = new Date(`${startIso}T00:00:00Z`);
  if (Number.isNaN(start.getTime())) return 0;
  const months = (now.getUTCFullYear() - start.getUTCFullYear()) * 12 + (now.getUTCMonth() - start.getUTCMonth());
  return Math.max(0, months + (now.getUTCDate() >= start.getUTCDate() ? 1 : 0));
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} o`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} Ko`;
  return `${(bytes / (1024 * 1024)).toFixed(1).replace(".", ",")} Mo`;
}

function parseJson<T>(value: string | null | undefined, fallback: T): T {
  if (!value) return fallback;
  try {
    return JSON.parse(value) as T;
  } catch {
    return fallback;
  }
}

// ---------------------------------------------------------------------------
// Lignes SQL
// ---------------------------------------------------------------------------

export interface ClientRow {
  id: string;
  user_id: string;
  owner_name: string;
  business_name: string;
  business_type: BusinessType;
  city: string;
  plan: PlanTier;
  monthly_price_ht_cents: number;
  design_style: DesignStyle;
  site_status: SiteStatus | "suspended";
  preview_url: string | null;
  live_domain: string | null;
  domain_owner_verified: number;
  ssl_active: number;
  preview_revisions_used: number;
  preview_revisions_max: number;
  stripe_customer_id: string | null;
  stripe_subscription_id: string | null;
  payment_method_label: string | null;
  commitment_start_date: string | null;
  commitment_months: number;
  next_billing_date: string | null;
  subscription_status: string | null;
  cancel_at: string | null;
  created_at: string;
  updated_at: string;
}

interface ContentRow {
  tagline: string;
  short_description: string;
  phone: string;
  address: string;
  google_maps_url: string;
  booking_url: string;
  instagram_handle: string;
  primary_cta_label: string;
  hours_json: string;
  menu_json: string;
  extra_notes: string;
  submitted_at: string | null;
  updated_at: string;
}

interface MediaRow {
  id: string;
  kind: MediaAsset["kind"];
  filename: string;
  r2_key: string;
  mime_type: string;
  size_bytes: number;
  caption: string | null;
  retouched: number;
  created_at: string;
}

interface ModificationRow {
  id: string;
  billing_month: string;
  day: string;
  category: ModificationCategory;
  title: string;
  details: string;
  status: ModificationRequest["status"];
  counts_toward_quota: number;
  turnaround_minutes: number | null;
  attachment_names_json: string;
  admin_note: string | null;
  created_at: string;
  completed_at: string | null;
}

interface InvoiceRow {
  id: string;
  number: string;
  period_label: string;
  issued_at: string;
  amount_ht_cents: number;
  status: InvoiceRecord["status"];
  stripe_invoice_pdf_url: string | null;
}

interface ActivityRow {
  id: string;
  kind: ActivityItem["kind"];
  title: string;
  description: string;
  created_at: string;
}

// ---------------------------------------------------------------------------
// Lecture
// ---------------------------------------------------------------------------

export async function getClientByUserId(db: D1Database, userId: string) {
  return db.prepare("SELECT * FROM clients WHERE user_id = ?").bind(userId).first<ClientRow>();
}

export function mediaUrl(id: string) {
  return `/api/dashboard/media/${id}`;
}

function mapMedia(row: MediaRow): MediaAsset {
  const isImage = row.mime_type.startsWith("image/");
  return {
    id: row.id,
    kind: row.kind,
    filename: row.filename,
    sizeLabel: formatFileSize(row.size_bytes),
    caption: row.caption ?? "",
    retouched: row.retouched === 1,
    uploadedAt: formatDateTime(row.created_at),
    previewColor: row.kind === "menu_pdf" ? "#16a34a" : "#1f5bff",
    // Adresse servie par /api/dashboard/media/[id] (fichier lu dans R2 après vérification du compte).
    dataUrl: isImage ? mediaUrl(row.id) : undefined,
  };
}

export async function loadDashboardState(
  db: D1Database,
  user: { email: string },
  client: ClientRow
): Promise<DashboardState> {
  const [content, media, modifications, invoices, activity] = await db.batch([
    db.prepare("SELECT * FROM site_contents WHERE client_id = ?").bind(client.id),
    db
      .prepare("SELECT * FROM media_assets WHERE client_id = ? AND kind != 'modification_attachment' ORDER BY created_at DESC")
      .bind(client.id),
    db.prepare("SELECT * FROM modification_requests WHERE client_id = ? ORDER BY created_at DESC, rowid DESC LIMIT 100").bind(client.id),
    db.prepare("SELECT * FROM invoices WHERE client_id = ? ORDER BY issued_at DESC").bind(client.id),
    db.prepare("SELECT * FROM activity_logs WHERE client_id = ? ORDER BY created_at DESC, rowid DESC LIMIT 20").bind(client.id),
  ]);

  const contentRow = (content.results[0] as ContentRow | undefined) ?? null;

  const profile: ClientProfile = {
    id: client.id,
    email: user.email,
    ownerName: client.owner_name,
    businessName: client.business_name,
    businessType: client.business_type,
    city: client.city,
    plan: client.plan,
    monthlyPriceHt: client.monthly_price_ht_cents / 100,
    designStyle: client.design_style,
    // « suspended » n'a pas d'écran dédié : affiché comme en attente de contenu.
    siteStatus: client.site_status === "suspended" ? "content_pending" : client.site_status,
    previewUrl: client.preview_url ?? "",
    liveDomain: client.live_domain ?? "",
    domainOwnerVerified: client.domain_owner_verified === 1,
    sslActive: client.ssl_active === 1,
    previewRevisionsUsed: client.preview_revisions_used,
    previewRevisionsMax: client.preview_revisions_max,
    paymentMethodLabel: client.payment_method_label ?? "",
    commitmentStartDate: client.commitment_start_date ?? "",
    commitmentMonths: client.commitment_months,
    monthsCompleted: monthsBetween(client.commitment_start_date),
    nextBillingDate: client.next_billing_date ?? "",
    subscriptionStatus: client.subscription_status ?? "",
    cancelAt: client.cancel_at ?? "",
    stripePortalUrl: null,
    lastUpdatedAt: toIso(client.updated_at) ?? new Date().toISOString(),
    memberSince: new Intl.DateTimeFormat("fr-FR", { timeZone: TIME_ZONE, month: "long", year: "numeric" }).format(
      parseSqlDate(client.created_at) ?? new Date()
    ),
  };

  const siteContent: SiteContent = {
    tagline: contentRow?.tagline ?? "",
    shortDescription: contentRow?.short_description ?? "",
    phone: contentRow?.phone ?? "",
    address: contentRow?.address ?? "",
    googleMapsUrl: contentRow?.google_maps_url ?? "",
    bookingUrl: contentRow?.booking_url ?? "",
    instagramHandle: contentRow?.instagram_handle ?? "",
    primaryCtaLabel: contentRow?.primary_cta_label ?? "Appeler ou commander",
    hours: parseJson<OpeningHour[]>(contentRow?.hours_json, DEFAULT_HOURS),
    menu: parseJson<MenuCategory[]>(contentRow?.menu_json, []),
    extraNotes: contentRow?.extra_notes ?? "",
    submittedAt: toIso(contentRow?.submitted_at),
    lastSavedAt: toIso(contentRow?.updated_at) ?? "",
  };
  if (siteContent.hours.length === 0) siteContent.hours = DEFAULT_HOURS;

  return {
    client: profile,
    content: siteContent,
    media: (media.results as MediaRow[]).map(mapMedia),
    modifications: (modifications.results as ModificationRow[]).map((row) => ({
      id: row.id,
      billingMonth: row.billing_month,
      day: row.day,
      category: row.category,
      title: row.title,
      details: row.details,
      status: row.status,
      countsTowardQuota: row.counts_toward_quota === 1,
      turnaroundMinutes: row.turnaround_minutes,
      attachments: parseJson<string[]>(row.attachment_names_json, []),
      adminNote: row.admin_note,
      createdAt: formatDateTime(row.created_at),
      completedAt: row.completed_at ? formatDateTime(row.completed_at) : null,
    })),
    invoices: (invoices.results as InvoiceRow[]).map((row) => ({
      id: row.id,
      number: row.number,
      periodLabel: row.period_label,
      issuedAt: formatDay(row.issued_at),
      amountHt: row.amount_ht_cents / 100,
      status: row.status,
      pdfUrl: row.stripe_invoice_pdf_url,
    })),
    activity: (activity.results as ActivityRow[]).map((row) => ({
      id: row.id,
      kind: row.kind,
      title: row.title,
      description: row.description,
      timestamp: formatDateTime(row.created_at),
    })),
  };
}

// ---------------------------------------------------------------------------
// Écriture
// ---------------------------------------------------------------------------

function newId(prefix: string) {
  return `${prefix}_${crypto.randomUUID().replace(/-/g, "")}`;
}

export function activityStatement(db: D1Database, clientId: string, kind: ActivityItem["kind"], title: string, description: string) {
  return db
    .prepare("INSERT INTO activity_logs (id, client_id, kind, title, description) VALUES (?, ?, ?, ?, ?)")
    .bind(newId("act"), clientId, kind, title, description);
}

export interface OnboardingInput {
  ownerName: string;
  businessName: string;
  businessType: BusinessType;
  city: string;
  phone: string;
}

export async function createClient(db: D1Database, userId: string, input: OnboardingInput) {
  const clientId = newId("cli");
  await db.batch([
    db
      .prepare(
        `INSERT INTO clients (id, user_id, owner_name, business_name, business_type, city, design_style)
         VALUES (?, ?, ?, ?, ?, ?, ?)`
      )
      .bind(
        clientId,
        userId,
        input.ownerName,
        input.businessName,
        input.businessType,
        input.city,
        input.businessType === "restaurant" ? "street" : "clair"
      ),
    db
      .prepare("INSERT INTO site_contents (client_id, phone, hours_json) VALUES (?, ?, ?)")
      .bind(clientId, input.phone, JSON.stringify(DEFAULT_HOURS)),
    activityStatement(
      db,
      clientId,
      "site",
      "Espace client créé",
      "Complétez votre carte, vos horaires et vos photos : on s'occupe du reste."
    ),
  ]);
  return clientId;
}

const MAX_TEXT = 2000;

function text(value: unknown, max = 300): string {
  return typeof value === "string" ? value.slice(0, max) : "";
}

/** Nettoie le contenu envoyé par le navigateur (on ne fait pas confiance aux types côté client). */
export function sanitizeContent(raw: Partial<SiteContent>): Omit<SiteContent, "submittedAt" | "lastSavedAt"> {
  const hours = Array.isArray(raw.hours)
    ? raw.hours.slice(0, 7).map((h) => ({
        day: text(h?.day, 20),
        closed: Boolean(h?.closed),
        lunch: text(h?.lunch, 40),
        dinner: text(h?.dinner, 40),
      }))
    : DEFAULT_HOURS;
  const menu = Array.isArray(raw.menu)
    ? raw.menu.slice(0, 40).map((cat) => ({
        id: text(cat?.id, 60),
        title: text(cat?.title, 120),
        items: Array.isArray(cat?.items)
          ? cat.items.slice(0, 100).map((item) => ({
              id: text(item?.id, 60),
              name: text(item?.name, 160),
              description: text(item?.description, 600),
              price: text(item?.price, 40),
            }))
          : [],
      }))
    : [];

  return {
    tagline: text(raw.tagline, 200),
    shortDescription: text(raw.shortDescription, MAX_TEXT),
    phone: text(raw.phone, 40),
    address: text(raw.address, 300),
    googleMapsUrl: text(raw.googleMapsUrl, 600),
    bookingUrl: text(raw.bookingUrl, 600),
    instagramHandle: text(raw.instagramHandle, 80),
    primaryCtaLabel: text(raw.primaryCtaLabel, 60) || "Appeler ou commander",
    hours,
    menu,
    extraNotes: text(raw.extraNotes, MAX_TEXT),
  };
}

export async function saveContent(db: D1Database, client: ClientRow, raw: Partial<SiteContent>, submit: boolean) {
  const c = sanitizeContent(raw);
  const statements = [
    db
      .prepare(
        `INSERT INTO site_contents (client_id, tagline, short_description, phone, address, google_maps_url, booking_url,
           instagram_handle, primary_cta_label, hours_json, menu_json, extra_notes, submitted_at, updated_at)
         VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, CASE WHEN ?13 THEN datetime('now') END, datetime('now'))
         ON CONFLICT(client_id) DO UPDATE SET
           tagline = excluded.tagline, short_description = excluded.short_description, phone = excluded.phone,
           address = excluded.address, google_maps_url = excluded.google_maps_url, booking_url = excluded.booking_url,
           instagram_handle = excluded.instagram_handle, primary_cta_label = excluded.primary_cta_label,
           hours_json = excluded.hours_json, menu_json = excluded.menu_json, extra_notes = excluded.extra_notes,
           submitted_at = CASE WHEN ?13 THEN datetime('now') ELSE site_contents.submitted_at END,
           updated_at = datetime('now')`
      )
      .bind(
        client.id,
        c.tagline,
        c.shortDescription,
        c.phone,
        c.address,
        c.googleMapsUrl,
        c.bookingUrl,
        c.instagramHandle,
        c.primaryCtaLabel,
        JSON.stringify(c.hours),
        JSON.stringify(c.menu),
        c.extraNotes,
        submit ? 1 : 0
      ),
    db.prepare("UPDATE clients SET updated_at = datetime('now') WHERE id = ?").bind(client.id),
  ];

  if (submit) {
    if (client.site_status === "content_pending") {
      statements.push(db.prepare("UPDATE clients SET site_status = 'building' WHERE id = ?").bind(client.id));
    }
    statements.push(
      activityStatement(
        db,
        client.id,
        "content",
        "Contenu transmis à l'équipe STD35",
        "Vos informations, horaires et carte ont bien été enregistrés."
      )
    );
  }

  await db.batch(statements);
}

export type ModificationResult = { ok: true } | { ok: false; error: string };

export async function createModification(
  db: D1Database,
  client: ClientRow,
  input: { title?: unknown; details?: unknown; attachments?: unknown }
): Promise<ModificationResult> {
  const title = text(input.title, 160).trim();
  const details = text(input.details, 4000).trim();
  const attachments = Array.isArray(input.attachments)
    ? input.attachments.filter((a): a is string => typeof a === "string").slice(0, 10).map((a) => a.slice(0, 200))
    : [];

  if (!title || !details) {
    return { ok: false, error: "Indiquez un objet court et le détail de la modification souhaitée." };
  }

  // La catégorie est décidée ici, pas par le navigateur : retouche d'aperçu tant qu'il en reste.
  const isPreviewRevision =
    client.site_status === "preview_ready" && client.preview_revisions_used < client.preview_revisions_max;
  const today = parisDayKey();

  if (!isPreviewRevision) {
    const used = await db
      .prepare(
        "SELECT COUNT(*) AS n FROM modification_requests WHERE client_id = ? AND day = ? AND counts_toward_quota = 1"
      )
      .bind(client.id, today)
      .first<{ n: number }>();
    if ((used?.n ?? 0) >= DAILY_MODIFICATION_LIMIT) {
      return {
        ok: false,
        error: `Vos ${DAILY_MODIFICATION_LIMIT} demandes du jour sont envoyées. Le compteur repart à zéro à minuit.`,
      };
    }
  }

  const statements = [
    db
      .prepare(
        `INSERT INTO modification_requests
           (id, client_id, billing_month, day, category, title, details, counts_toward_quota, attachment_names_json)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .bind(
        newId("mod"),
        client.id,
        today.slice(0, 7),
        today,
        isPreviewRevision ? "retouche_apercu" : "design",
        title,
        details,
        isPreviewRevision ? 0 : 1,
        JSON.stringify(attachments)
      ),
    activityStatement(
      db,
      client.id,
      "modification",
      `Demande envoyée : ${title}`,
      "Prise en charge prévue sous 24 h ouvrées (moyenne STD35 : 15 min)."
    ),
  ];
  if (isPreviewRevision) {
    statements.push(
      db.prepare("UPDATE clients SET preview_revisions_used = preview_revisions_used + 1 WHERE id = ?").bind(client.id)
    );
  }
  await db.batch(statements);
  return { ok: true };
}

export async function validatePreview(db: D1Database, client: ClientRow): Promise<ModificationResult> {
  if (client.site_status !== "preview_ready") {
    return { ok: false, error: "Il n'y a pas d'aperçu à valider pour le moment." };
  }
  await goLive(db, client);
  return { ok: true };
}

/**
 * Passe le site de « Aperçu prêt » à « En ligne », une seule fois : le bouton de validation, le webhook Stripe
 * et la page de retour du paiement peuvent tous l'appeler. Renvoie true si c'est cet appel qui a fait le passage.
 */
export async function goLive(db: D1Database, client: ClientRow, extra: D1PreparedStatement[] = []): Promise<boolean> {
  const result = await db
    .prepare(
      "UPDATE clients SET site_status = 'live', ssl_active = 1, updated_at = datetime('now') WHERE id = ? AND site_status = 'preview_ready'"
    )
    .bind(client.id)
    .run();
  if (!result.meta.changes) return false;
  await db.batch([
    ...extra,
    activityStatement(
      db,
      client.id,
      "site",
      "Aperçu validé — mise en ligne déclenchée",
      client.live_domain
        ? `Connexion DNS sur ${client.live_domain} et activation HTTPS en cours.`
        : "On branche votre nom de domaine et on vous envoie le lien final."
    ),
  ]);
  return true;
}

// ---------------------------------------------------------------------------
// Fichiers (R2)
// ---------------------------------------------------------------------------

export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;
const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp", "image/heic", "image/svg+xml", "application/pdf"];

export async function addMedia(
  env: CloudflareEnv,
  client: ClientRow,
  file: File,
  kind: MediaAsset["kind"]
): Promise<ModificationResult> {
  if (!env.MEDIA) {
    return { ok: false, error: "L'envoi de photos n'est pas encore activé. Envoyez-les à contact@std35.com en attendant." };
  }
  if (!["logo", "photo", "menu_pdf"].includes(kind)) return { ok: false, error: "Type de fichier inconnu." };
  if (file.size > MAX_UPLOAD_BYTES) return { ok: false, error: "Fichier trop lourd (10 Mo maximum)." };
  if (!ALLOWED_TYPES.includes(file.type)) {
    return { ok: false, error: "Format accepté : JPG, PNG, WebP, HEIC, SVG ou PDF." };
  }

  const id = newId("med");
  const safeName = file.name.replace(/[^\w.\-]+/g, "_").slice(-80) || "fichier";
  const key = `clients/${client.id}/${id}-${safeName}`;
  await env.MEDIA.put(key, await file.arrayBuffer(), { httpMetadata: { contentType: file.type } });

  const statements = [];
  // Un seul logo : l'ancien est remplacé.
  if (kind === "logo") {
    const old = await env.DB.prepare("SELECT id, r2_key FROM media_assets WHERE client_id = ? AND kind = 'logo'")
      .bind(client.id)
      .all<{ id: string; r2_key: string }>();
    if (old.results.length > 0) {
      await env.MEDIA.delete(old.results.map((r) => r.r2_key));
      statements.push(env.DB.prepare("DELETE FROM media_assets WHERE client_id = ? AND kind = 'logo'").bind(client.id));
    }
  }
  statements.push(
    env.DB.prepare(
      `INSERT INTO media_assets (id, client_id, kind, filename, r2_key, mime_type, size_bytes, caption)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    ).bind(
      id,
      client.id,
      kind,
      file.name.slice(0, 200),
      key,
      file.type,
      file.size,
      kind === "logo" ? "Logo importé" : kind === "menu_pdf" ? "Carte PDF" : "Photo réelle ajoutée"
    )
  );
  await env.DB.batch(statements);
  return { ok: true };
}

export async function getMedia(db: D1Database, clientId: string, mediaId: string) {
  return db
    .prepare("SELECT * FROM media_assets WHERE id = ? AND client_id = ?")
    .bind(mediaId, clientId)
    .first<MediaRow>();
}

export async function removeMedia(env: CloudflareEnv, client: ClientRow, mediaId: string) {
  const row = await getMedia(env.DB, client.id, mediaId);
  if (!row) return;
  if (env.MEDIA) await env.MEDIA.delete(row.r2_key);
  await env.DB.prepare("DELETE FROM media_assets WHERE id = ?").bind(row.id).run();
}
