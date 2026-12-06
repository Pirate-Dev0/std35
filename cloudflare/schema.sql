-- Schéma Cloudflare D1 (SQLite) pour l'Espace Client STD35
-- Commandes de déploiement :
--   wrangler d1 create std35-db
--   wrangler d1 execute std35-db --file=./cloudflare/schema.sql

PRAGMA foreign_keys = ON;

-- 1. Comptes clients (commerces abonnés STD35)
CREATE TABLE IF NOT EXISTS clients (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  owner_name TEXT NOT NULL,
  business_name TEXT NOT NULL,
  business_type TEXT NOT NULL, -- 'restaurant' | 'cafe' | 'boulangerie' | 'coiffeur' | 'artisan' | 'commerce'
  city TEXT NOT NULL,
  plan TEXT NOT NULL DEFAULT 'fondateur', -- 'fondateur' (35€ bloqué à vie) | 'standard'
  monthly_price_ht_cents INTEGER NOT NULL DEFAULT 3500,
  design_style TEXT NOT NULL DEFAULT 'street', -- 'street' | 'nuit' | 'clair'
  site_status TEXT NOT NULL DEFAULT 'content_pending',
  -- 'contract_signed' | 'content_pending' | 'building' | 'preview_ready' | 'live' | 'suspended'
  preview_url TEXT,
  live_domain TEXT,
  domain_owner_verified INTEGER NOT NULL DEFAULT 1,
  ssl_active INTEGER NOT NULL DEFAULT 0,
  preview_revisions_used INTEGER NOT NULL DEFAULT 0,
  preview_revisions_max INTEGER NOT NULL DEFAULT 2,
  stripe_customer_id TEXT,
  stripe_subscription_id TEXT,
  payment_method_label TEXT,
  commitment_start_date TEXT NOT NULL, -- ISO YYYY-MM-DD
  commitment_months INTEGER NOT NULL DEFAULT 12,
  next_billing_date TEXT NOT NULL,     -- ISO YYYY-MM-DD
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- 2. Jetons de connexion par lien magique (Cloudflare Workers + Resend/MailChannels)
CREATE TABLE IF NOT EXISTS magic_links (
  token_hash TEXT PRIMARY KEY,
  client_id TEXT NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
  expires_at TEXT NOT NULL,
  used_at TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_magic_links_client ON magic_links(client_id);

-- 3. Contenu du site envoyé par le commerçant (1 fiche structurée par client)
CREATE TABLE IF NOT EXISTS site_contents (
  client_id TEXT PRIMARY KEY REFERENCES clients(id) ON DELETE CASCADE,
  tagline TEXT NOT NULL DEFAULT '',
  short_description TEXT NOT NULL DEFAULT '',
  phone TEXT NOT NULL DEFAULT '',
  address TEXT NOT NULL DEFAULT '',
  google_maps_url TEXT NOT NULL DEFAULT '',
  booking_url TEXT NOT NULL DEFAULT '',
  instagram_handle TEXT NOT NULL DEFAULT '',
  primary_cta_label TEXT NOT NULL DEFAULT 'Appeler ou commander',
  hours_json TEXT NOT NULL DEFAULT '[]',     -- JSON OpeningHour[]
  menu_json TEXT NOT NULL DEFAULT '[]',      -- JSON MenuCategory[]
  extra_notes TEXT NOT NULL DEFAULT '',
  submitted_at TEXT,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- 4. Fichiers médias stockés sur Cloudflare R2 (logo, photos réelles, PDF carte)
CREATE TABLE IF NOT EXISTS media_assets (
  id TEXT PRIMARY KEY,
  client_id TEXT NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
  kind TEXT NOT NULL, -- 'logo' | 'photo' | 'menu_pdf' | 'modification_attachment'
  filename TEXT NOT NULL,
  r2_key TEXT NOT NULL UNIQUE,
  mime_type TEXT NOT NULL,
  size_bytes INTEGER NOT NULL,
  caption TEXT DEFAULT '',
  retouched INTEGER NOT NULL DEFAULT 0, -- 1 = détouré / retouché par STD35
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_media_client ON media_assets(client_id, kind);

-- 5. Demandes de modification mensuelles (1 incluse / mois : menu, horaires, photos)
CREATE TABLE IF NOT EXISTS modification_requests (
  id TEXT PRIMARY KEY,
  client_id TEXT NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
  billing_month TEXT NOT NULL, -- 'YYYY-MM' (facturation) ; quota = 3 demandes par jour, calculé sur created_at
  category TEXT NOT NULL,      -- 'design' | 'retouche_apercu' (anciennes : 'menu' | 'horaires' | 'photos' | 'coordonnees')
  title TEXT NOT NULL,
  details TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending', -- 'pending' | 'in_progress' | 'done'
  counts_toward_quota INTEGER NOT NULL DEFAULT 1, -- 0 pour les 2 séries de retouches avant mise en ligne
  turnaround_minutes INTEGER,
  attachment_names_json TEXT NOT NULL DEFAULT '[]',
  admin_note TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  completed_at TEXT
);

CREATE INDEX IF NOT EXISTS idx_modifs_client_month
  ON modification_requests(client_id, billing_month);

-- 6. Factures synchronisées via webhook Stripe -> Cloudflare Worker
CREATE TABLE IF NOT EXISTS invoices (
  id TEXT PRIMARY KEY,
  client_id TEXT NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
  number TEXT NOT NULL UNIQUE,
  period_label TEXT NOT NULL,
  issued_at TEXT NOT NULL,
  amount_ht_cents INTEGER NOT NULL,
  vat_cents INTEGER NOT NULL DEFAULT 0, -- TVA non applicable, art. 293 B du CGI tant que sous seuil
  status TEXT NOT NULL DEFAULT 'paid', -- 'paid' | 'open' | 'failed'
  stripe_invoice_pdf_url TEXT
);

CREATE INDEX IF NOT EXISTS idx_invoices_client ON invoices(client_id, issued_at DESC);

-- 7. Journal d'activité affiché sur la vue d'ensemble
CREATE TABLE IF NOT EXISTS activity_logs (
  id TEXT PRIMARY KEY,
  client_id TEXT NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
  kind TEXT NOT NULL, -- 'site' | 'content' | 'modification' | 'billing'
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_activity_client ON activity_logs(client_id, created_at DESC);
