-- Schéma Cloudflare D1 (SQLite) pour l'Espace Client STD35
-- Appliqué avec les migrations Wrangler (dossier cloudflare/migrations, voir wrangler.jsonc) :
--   npm run db:migrate:local   (base locale de développement)
--   npm run db:migrate:remote  (base de production std35-db)


-- 0. Comptes de connexion (tables de Better Auth, noms de colonnes imposés par la librairie)
--    Généré avec getMigrations() de better-auth (email + mot de passe, Google).
CREATE TABLE IF NOT EXISTS "user" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "name" TEXT NOT NULL,
  "email" TEXT NOT NULL UNIQUE,
  "emailVerified" INTEGER NOT NULL,
  "image" TEXT,
  "createdAt" DATE NOT NULL,
  "updatedAt" DATE NOT NULL
);

CREATE TABLE IF NOT EXISTS "session" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "expiresAt" DATE NOT NULL,
  "token" TEXT NOT NULL UNIQUE,
  "createdAt" DATE NOT NULL,
  "updatedAt" DATE NOT NULL,
  "ipAddress" TEXT,
  "userAgent" TEXT,
  "userId" TEXT NOT NULL REFERENCES "user" ("id") ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS "account" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "accountId" TEXT NOT NULL,
  "providerId" TEXT NOT NULL, -- 'credential' (email + mot de passe) | 'google'
  "userId" TEXT NOT NULL REFERENCES "user" ("id") ON DELETE CASCADE,
  "accessToken" TEXT,
  "refreshToken" TEXT,
  "idToken" TEXT,
  "accessTokenExpiresAt" DATE,
  "refreshTokenExpiresAt" DATE,
  "scope" TEXT,
  "password" TEXT,
  "createdAt" DATE NOT NULL,
  "updatedAt" DATE NOT NULL
);

CREATE TABLE IF NOT EXISTS "verification" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "identifier" TEXT NOT NULL,
  "value" TEXT NOT NULL,
  "expiresAt" DATE NOT NULL,
  "createdAt" DATE NOT NULL,
  "updatedAt" DATE NOT NULL
);

CREATE INDEX IF NOT EXISTS "session_userId_idx" ON "session" ("userId");
CREATE INDEX IF NOT EXISTS "account_userId_idx" ON "account" ("userId");
CREATE INDEX IF NOT EXISTS "verification_identifier_idx" ON "verification" ("identifier");

-- 1. Fiches commerce (1 par compte, créée à l'onboarding après l'inscription)
--    L'email et le nom de connexion vivent dans "user".
CREATE TABLE IF NOT EXISTS clients (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL UNIQUE REFERENCES "user" ("id") ON DELETE CASCADE,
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
  commitment_start_date TEXT,          -- ISO YYYY-MM-DD, vide tant que l'abonnement n'a pas démarré
  commitment_months INTEGER NOT NULL DEFAULT 12,
  next_billing_date TEXT,              -- ISO YYYY-MM-DD, vide tant que l'abonnement n'a pas démarré
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- 2. Contenu du site envoyé par le commerçant (1 fiche structurée par client)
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

-- 3. Fichiers médias stockés sur Cloudflare R2 (logo, photos réelles, PDF carte)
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

-- 4. Demandes de modification (3 par jour, design ou code du site)
CREATE TABLE IF NOT EXISTS modification_requests (
  id TEXT PRIMARY KEY,
  client_id TEXT NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
  billing_month TEXT NOT NULL, -- 'YYYY-MM' (facturation)
  day TEXT NOT NULL,           -- 'YYYY-MM-DD' heure de Paris : sert au quota de 3 demandes par jour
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

CREATE INDEX IF NOT EXISTS idx_modifs_client_day
  ON modification_requests(client_id, day);

-- 5. Factures synchronisées via webhook Stripe -> Cloudflare Worker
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

-- 6. Journal d'activité affiché sur la vue d'ensemble
CREATE TABLE IF NOT EXISTS activity_logs (
  id TEXT PRIMARY KEY,
  client_id TEXT NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
  kind TEXT NOT NULL, -- 'site' | 'content' | 'modification' | 'billing'
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_activity_client ON activity_logs(client_id, created_at DESC);
