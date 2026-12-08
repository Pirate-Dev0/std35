/**
 * Données de l'écran admin (/admin) : tous les clients, leur fiche complète, et les actions
 * de l'équipe STD35 (état du site, adresses, demandes de modification). Côté serveur uniquement.
 */
import { sendEmail } from "@/lib/email";
import type { ClientRow } from "@/lib/dashboard/server";
import type { ModificationStatus, SiteStatus } from "@/lib/dashboard/types";

export type AdminSiteStatus = SiteStatus | "suspended";

export const ADMIN_SITE_STATUSES: { value: AdminSiteStatus; label: string }[] = [
  { value: "content_pending", label: "Contenu attendu" },
  { value: "building", label: "Site en création" },
  { value: "preview_ready", label: "Aperçu prêt" },
  { value: "live", label: "En ligne" },
  { value: "suspended", label: "Suspendu" },
  { value: "contract_signed", label: "Contrat validé" },
];

export interface AdminClientListRow {
  id: string;
  business_name: string;
  business_type: string;
  city: string;
  owner_name: string;
  email: string;
  site_status: AdminSiteStatus;
  preview_url: string | null;
  live_domain: string | null;
  created_at: string;
  submitted_at: string | null;
  open_requests: number;
  media_count: number;
  updated_at: string;
  monthly_price_ht_cents: number;
  preview_revisions_used: number;
  preview_revisions_max: number;
}

export interface PendingSignupRow {
  id: string;
  name: string;
  email: string;
  createdAt: string;
}

/** Tous les clients + les comptes sans fiche commerce (hors comptes admin, listés dans adminEmails). */
export async function listClients(db: D1Database, adminEmails: string[] = []) {
  const [clients, signups] = await db.batch([
    db.prepare(
      `SELECT c.id, c.business_name, c.business_type, c.city, c.owner_name, u.email, c.site_status,
              c.preview_url, c.live_domain, c.created_at, c.updated_at, c.monthly_price_ht_cents,
              c.preview_revisions_used, c.preview_revisions_max, s.submitted_at,
              (SELECT COUNT(*) FROM modification_requests m WHERE m.client_id = c.id AND m.status != 'done') AS open_requests,
              (SELECT COUNT(*) FROM media_assets a WHERE a.client_id = c.id) AS media_count
       FROM clients c
       JOIN "user" u ON u.id = c.user_id
       LEFT JOIN site_contents s ON s.client_id = c.id
       ORDER BY open_requests DESC, c.created_at DESC`,
    ),
    // Comptes créés sans avoir rempli la page « Bienvenue » : à relancer.
    db.prepare(
      `SELECT u.id, u.name, u.email, u.createdAt FROM "user" u
       LEFT JOIN clients c ON c.user_id = u.id
       WHERE c.id IS NULL ORDER BY u.createdAt DESC LIMIT 50`,
    ),
  ]);
  return {
    clients: clients.results as AdminClientListRow[],
    pendingSignups: (signups.results as PendingSignupRow[]).filter((s) => !adminEmails.includes(s.email.toLowerCase())),
  };
}

/** Compteurs de la barre latérale (toutes les pages de l'admin). */
export async function getAdminCounts(db: D1Database) {
  const row = await db
    .prepare(
      `SELECT (SELECT COUNT(*) FROM clients) AS clients,
              (SELECT COUNT(*) FROM modification_requests WHERE status != 'done') AS open_requests`,
    )
    .first<{ clients: number; open_requests: number }>();
  return { clients: row?.clients ?? 0, openRequests: row?.open_requests ?? 0 };
}

export interface AdminOverviewData {
  totals: {
    clients: number;
    live: number;
    suspended: number;
    new30: number;
    /** Somme des abonnements des sites en ligne (centimes HT) : ce qui est facturé. */
    mrrLiveCents: number;
    /** Somme des abonnements de tous les clients non suspendus : quand tout sera en ligne. */
    mrrPotentialCents: number;
  };
  byStatus: Partial<Record<AdminSiteStatus, number>>;
  /** Nouveaux clients par mois, 6 derniers mois (« 2026-12 »). */
  signupsByMonth: { month: string; count: number }[];
  requests: { pending: number; inProgress: number; done7: number; avgTurnaroundMinutes: number | null };
  openRequests: {
    id: string;
    client_id: string;
    business_name: string;
    title: string;
    category: string;
    status: ModificationStatus;
    created_at: string;
  }[];
  activity: {
    id: string;
    client_id: string;
    business_name: string;
    kind: string;
    title: string;
    created_at: string;
  }[];
  pendingSignups: PendingSignupRow[];
}

/** Vue d'ensemble de l'admin : chiffres clés, demandes à traiter, activité, inscriptions à relancer. */
export async function getAdminOverview(db: D1Database, adminEmails: string[] = []): Promise<AdminOverviewData> {
  const [totals, statuses, months, requests, open, activity, signups] = await db.batch([
    db.prepare(
      `SELECT COUNT(*) AS clients,
              COALESCE(SUM(site_status = 'live'), 0) AS live,
              COALESCE(SUM(site_status = 'suspended'), 0) AS suspended,
              COALESCE(SUM(created_at >= datetime('now', '-30 days')), 0) AS new30,
              COALESCE(SUM(CASE WHEN site_status = 'live' THEN monthly_price_ht_cents ELSE 0 END), 0) AS mrr_live,
              COALESCE(SUM(CASE WHEN site_status != 'suspended' THEN monthly_price_ht_cents ELSE 0 END), 0) AS mrr_potential
       FROM clients`,
    ),
    db.prepare("SELECT site_status, COUNT(*) AS n FROM clients GROUP BY site_status"),
    db.prepare(
      `SELECT strftime('%Y-%m', created_at) AS month, COUNT(*) AS n FROM clients
       WHERE created_at >= date('now', 'start of month', '-5 months') GROUP BY month`,
    ),
    db.prepare(
      `SELECT COALESCE(SUM(status = 'pending'), 0) AS pending,
              COALESCE(SUM(status = 'in_progress'), 0) AS in_progress,
              COALESCE(SUM(status = 'done' AND completed_at >= datetime('now', '-7 days')), 0) AS done7,
              AVG(CASE WHEN status = 'done' AND completed_at >= datetime('now', '-30 days') THEN turnaround_minutes END) AS avg_turnaround
       FROM modification_requests`,
    ),
    // Les plus anciennes d'abord : ce sont les plus urgentes.
    db.prepare(
      `SELECT m.id, m.client_id, c.business_name, m.title, m.category, m.status, m.created_at
       FROM modification_requests m JOIN clients c ON c.id = m.client_id
       WHERE m.status != 'done' ORDER BY m.created_at ASC LIMIT 6`,
    ),
    db.prepare(
      `SELECT a.id, a.client_id, c.business_name, a.kind, a.title, a.created_at
       FROM activity_logs a JOIN clients c ON c.id = a.client_id
       ORDER BY a.created_at DESC, a.rowid DESC LIMIT 8`,
    ),
    db.prepare(
      `SELECT u.id, u.name, u.email, u.createdAt FROM "user" u
       LEFT JOIN clients c ON c.user_id = u.id
       WHERE c.id IS NULL ORDER BY u.createdAt DESC LIMIT 20`,
    ),
  ]);

  const t = totals.results[0] as {
    clients: number;
    live: number;
    suspended: number;
    new30: number;
    mrr_live: number;
    mrr_potential: number;
  };
  const byStatus: Partial<Record<AdminSiteStatus, number>> = {};
  for (const row of statuses.results as { site_status: AdminSiteStatus; n: number }[]) byStatus[row.site_status] = row.n;

  // 6 derniers mois, y compris ceux sans inscription (barres à zéro).
  const counts = new Map((months.results as { month: string; n: number }[]).map((r) => [r.month, r.n]));
  const now = new Date();
  const signupsByMonth = Array.from({ length: 6 }, (_, i) => {
    const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 5 + i, 1));
    const month = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
    return { month, count: counts.get(month) ?? 0 };
  });

  const r = requests.results[0] as { pending: number; in_progress: number; done7: number; avg_turnaround: number | null };
  return {
    totals: {
      clients: t.clients,
      live: t.live,
      suspended: t.suspended,
      new30: t.new30,
      mrrLiveCents: t.mrr_live,
      mrrPotentialCents: t.mrr_potential,
    },
    byStatus,
    signupsByMonth,
    requests: {
      pending: r.pending,
      inProgress: r.in_progress,
      done7: r.done7,
      avgTurnaroundMinutes: r.avg_turnaround === null ? null : Math.round(r.avg_turnaround),
    },
    openRequests: open.results as AdminOverviewData["openRequests"],
    activity: activity.results as AdminOverviewData["activity"],
    pendingSignups: (signups.results as PendingSignupRow[]).filter((s) => !adminEmails.includes(s.email.toLowerCase())),
  };
}

export interface AdminRequestListRow {
  id: string;
  client_id: string;
  business_name: string;
  city: string;
  category: string;
  title: string;
  details: string;
  status: ModificationStatus;
  counts_toward_quota: number;
  admin_note: string | null;
  turnaround_minutes: number | null;
  created_at: string;
  completed_at: string | null;
}

/** Toutes les demandes de modification, tous clients confondus (les 500 plus récentes). */
export async function listAllModifications(db: D1Database) {
  const { results } = await db
    .prepare(
      `SELECT m.id, m.client_id, c.business_name, c.city, m.category, m.title, m.details, m.status,
              m.counts_toward_quota, m.admin_note, m.turnaround_minutes, m.created_at, m.completed_at
       FROM modification_requests m JOIN clients c ON c.id = m.client_id
       ORDER BY m.created_at DESC, m.rowid DESC LIMIT 500`,
    )
    .all<AdminRequestListRow>();
  return results;
}

export interface AdminModificationRow {
  id: string;
  category: string;
  title: string;
  details: string;
  status: ModificationStatus;
  counts_toward_quota: number;
  attachment_names_json: string;
  admin_note: string | null;
  turnaround_minutes: number | null;
  created_at: string;
  completed_at: string | null;
}

export interface AdminMediaRow {
  id: string;
  kind: string;
  filename: string;
  mime_type: string;
  size_bytes: number;
  created_at: string;
}

export interface AdminContentRow {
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

export async function getClientDetail(db: D1Database, clientId: string) {
  const client = await db
    .prepare(
      `SELECT c.*, u.email AS email, u.emailVerified AS email_verified, u.name AS account_name
       FROM clients c JOIN "user" u ON u.id = c.user_id WHERE c.id = ?`,
    )
    .bind(clientId)
    .first<ClientRow & { email: string; email_verified: number; account_name: string }>();
  if (!client) return null;

  const [content, media, modifications, activity] = await db.batch([
    db.prepare("SELECT * FROM site_contents WHERE client_id = ?").bind(clientId),
    db
      .prepare(
        "SELECT id, kind, filename, mime_type, size_bytes, created_at FROM media_assets WHERE client_id = ? ORDER BY created_at DESC",
      )
      .bind(clientId),
    db
      .prepare(
        `SELECT * FROM modification_requests WHERE client_id = ?
         ORDER BY CASE status WHEN 'pending' THEN 0 WHEN 'in_progress' THEN 1 ELSE 2 END, created_at DESC, rowid DESC LIMIT 100`,
      )
      .bind(clientId),
    db
      .prepare(
        "SELECT id, kind, title, description, created_at FROM activity_logs WHERE client_id = ? ORDER BY created_at DESC, rowid DESC LIMIT 15",
      )
      .bind(clientId),
  ]);

  return {
    client,
    content: (content.results[0] as AdminContentRow | undefined) ?? null,
    media: media.results as AdminMediaRow[],
    modifications: modifications.results as AdminModificationRow[],
    activity: activity.results as {
      id: string;
      kind: string;
      title: string;
      description: string;
      created_at: string;
    }[],
  };
}

// ---------------------------------------------------------------------------
// Actions
// ---------------------------------------------------------------------------

export type AdminResult = { ok: true } | { ok: false; error: string };

function newId(prefix: string) {
  return `${prefix}_${crypto.randomUUID().replace(/-/g, "")}`;
}

function activity(db: D1Database, clientId: string, kind: string, title: string, description: string) {
  return db
    .prepare("INSERT INTO activity_logs (id, client_id, kind, title, description) VALUES (?, ?, ?, ?, ?)")
    .bind(newId("act"), clientId, kind, title, description);
}

/** « https://exemple.fr/ » ou « exemple.fr » → « exemple.fr ». */
function cleanDomain(value: string) {
  return value
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, "")
    .replace(/\/.*$/, "");
}

function cleanUrl(value: string): string | null {
  const trimmed = value.trim();
  if (!trimmed) return "";
  const withProtocol = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    const url = new URL(withProtocol);
    return url.protocol === "https:" || url.protocol === "http:" ? url.toString().replace(/\/$/, "") : null;
  } catch {
    return null;
  }
}

const ISO_DAY = /^\d{4}-\d{2}-\d{2}$/;

export interface ClientPatch {
  siteStatus?: unknown;
  previewUrl?: unknown;
  liveDomain?: unknown;
  sslActive?: unknown;
  previewRevisionsUsed?: unknown;
  commitmentStartDate?: unknown;
  nextBillingDate?: unknown;
  paymentMethodLabel?: unknown;
}

/** Messages montrés au client (journal + email) quand l'état de son site change. */
const STATUS_NOTICES: Partial<Record<AdminSiteStatus, { title: string; text: string; email?: string }>> = {
  building: {
    title: "Création du site lancée",
    text: "On a tout ce qu'il faut : votre site est en cours de création.",
  },
  preview_ready: {
    title: "Votre aperçu est prêt",
    text: "Vérifiez-le sur votre téléphone, puis validez-le ou demandez une retouche.",
    email:
      "Votre aperçu est prêt : vérifiez-le sur votre téléphone, puis validez-le ou demandez une retouche depuis votre espace client.",
  },
  live: {
    title: "Votre site est en ligne",
    text: "Il est visible par vos clients. Les modifications se demandent depuis votre espace.",
    email:
      "Votre site est en ligne et visible par vos clients. Pour toute modification, passez par votre espace client.",
  },
};

export async function updateClient(env: CloudflareEnv, clientId: string, patch: ClientPatch): Promise<AdminResult> {
  const detail = await env.DB.prepare(
    `SELECT c.*, u.email AS email FROM clients c JOIN "user" u ON u.id = c.user_id WHERE c.id = ?`,
  )
    .bind(clientId)
    .first<ClientRow & { email: string }>();
  if (!detail) return { ok: false, error: "Client introuvable." };

  const status = (typeof patch.siteStatus === "string" ? patch.siteStatus : detail.site_status) as AdminSiteStatus;
  if (!ADMIN_SITE_STATUSES.some((s) => s.value === status)) return { ok: false, error: "État inconnu." };

  const previewUrl = typeof patch.previewUrl === "string" ? cleanUrl(patch.previewUrl) : (detail.preview_url ?? "");
  if (previewUrl === null) return { ok: false, error: "Adresse de l'aperçu invalide." };
  const liveDomain = typeof patch.liveDomain === "string" ? cleanDomain(patch.liveDomain) : (detail.live_domain ?? "");
  if (liveDomain && !/^[a-z0-9.-]+\.[a-z]{2,}$/.test(liveDomain)) {
    return { ok: false, error: "Nom de domaine invalide (ex. smash-et-braise.fr)." };
  }

  if (status === "preview_ready" && !previewUrl) {
    return { ok: false, error: "Ajoutez l'adresse de l'aperçu avant de le marquer prêt." };
  }
  if (status === "live" && !liveDomain && !previewUrl) {
    return { ok: false, error: "Ajoutez le nom de domaine (ou l'adresse du site) avant de le mettre en ligne." };
  }

  const revisions =
    typeof patch.previewRevisionsUsed === "number"
      ? Math.max(0, Math.min(detail.preview_revisions_max, Math.round(patch.previewRevisionsUsed)))
      : detail.preview_revisions_used;
  const day = (value: unknown, current: string | null) => {
    if (typeof value !== "string") return current;
    return value.trim() === "" ? null : ISO_DAY.test(value.trim()) ? value.trim() : undefined;
  };
  const commitmentStart = day(patch.commitmentStartDate, detail.commitment_start_date);
  const nextBilling = day(patch.nextBillingDate, detail.next_billing_date);
  if (commitmentStart === undefined || nextBilling === undefined) return { ok: false, error: "Date invalide." };
  const paymentLabel =
    typeof patch.paymentMethodLabel === "string"
      ? patch.paymentMethodLabel.trim().slice(0, 80) || null
      : detail.payment_method_label;
  const sslActive = typeof patch.sslActive === "boolean" ? patch.sslActive : detail.ssl_active === 1;

  const statements = [
    env.DB.prepare(
      `UPDATE clients SET site_status = ?, preview_url = ?, live_domain = ?, ssl_active = ?, preview_revisions_used = ?,
         commitment_start_date = ?, next_billing_date = ?, payment_method_label = ?, updated_at = datetime('now')
       WHERE id = ?`,
    ).bind(
      status,
      previewUrl || null,
      liveDomain || null,
      sslActive ? 1 : 0,
      revisions,
      commitmentStart,
      nextBilling,
      paymentLabel,
      clientId,
    ),
  ];

  const statusChanged = status !== detail.site_status;
  const notice = statusChanged ? STATUS_NOTICES[status] : undefined;
  if (notice) statements.push(activity(env.DB, clientId, "site", notice.title, notice.text));
  await env.DB.batch(statements);

  if (notice?.email) {
    await sendEmail(env, {
      to: detail.email,
      subject: `${notice.title} — STD35`,
      heading: notice.title,
      body: notice.email,
      actionLabel: "Ouvrir mon espace client",
      actionUrl: `${env.BETTER_AUTH_URL}/dashboard`,
    });
  }
  return { ok: true };
}

const MODIFICATION_STATUSES: ModificationStatus[] = ["pending", "in_progress", "done"];

export async function updateModification(
  db: D1Database,
  modificationId: string,
  input: { status?: unknown; adminNote?: unknown },
): Promise<AdminResult> {
  const row = await db
    .prepare("SELECT id, client_id, title, status, created_at FROM modification_requests WHERE id = ?")
    .bind(modificationId)
    .first<{ id: string; client_id: string; title: string; status: ModificationStatus; created_at: string }>();
  if (!row) return { ok: false, error: "Demande introuvable." };

  const status = typeof input.status === "string" ? (input.status as ModificationStatus) : row.status;
  if (!MODIFICATION_STATUSES.includes(status)) return { ok: false, error: "État inconnu." };
  const note = typeof input.adminNote === "string" ? input.adminNote.trim().slice(0, 1000) || null : undefined;

  const becomesDone = status === "done" && row.status !== "done";
  const statements = [
    db
      .prepare(
        `UPDATE modification_requests SET
           status = ?1,
           admin_note = CASE WHEN ?2 THEN ?3 ELSE admin_note END,
           completed_at = CASE WHEN ?1 = 'done' THEN COALESCE(completed_at, datetime('now')) ELSE NULL END,
           turnaround_minutes = CASE WHEN ?1 = 'done'
             THEN COALESCE(turnaround_minutes, CAST((julianday('now') - julianday(created_at)) * 1440 AS INTEGER))
             ELSE NULL END
         WHERE id = ?4`,
      )
      .bind(status, note !== undefined ? 1 : 0, note ?? null, modificationId),
  ];
  if (becomesDone) {
    statements.push(
      activity(
        db,
        row.client_id,
        "modification",
        `Modification faite : ${row.title}`,
        note ?? "C'est en ligne sur votre site.",
      ),
    );
  }
  await db.batch(statements);
  return { ok: true };
}
