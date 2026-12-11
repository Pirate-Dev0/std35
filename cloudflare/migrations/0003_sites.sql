-- Skill n°1 : création automatique des sites par Claude Code (GitHub Action du repo std35-sites).
-- Voir la section « Création automatique des sites » de cloudflare/worker-api-spec.md.
--   npm run db:migrate:local   puis   npm run db:migrate:remote

-- Adresse de l'aperçu : <slug>.std35.com. Fixée au premier lancement de la création, ne change plus ensuite.
ALTER TABLE clients ADD COLUMN slug TEXT;
CREATE UNIQUE INDEX IF NOT EXISTS idx_clients_slug ON clients(slug);

-- Mentions légales du site du client (éditeur = le commerce). Trouvées par la GitHub Action
-- sur l'API Recherche d'entreprises ; en cas de doute, laissées vides et signalées dans le rapport.
ALTER TABLE clients ADD COLUMN legal_name TEXT;
ALTER TABLE clients ADD COLUMN siret TEXT;
ALTER TABLE clients ADD COLUMN legal_address TEXT;

-- Création automatique (suivi interne, jamais montré au client) :
-- NULL (jamais lancée) | 'queued' (demandée) | 'running' (l'Action travaille)
-- | 'awaiting_ethan' (aperçu prêt, à valider dans l'admin) | 'approved' (validé, envoyé au client) | 'failed'
ALTER TABLE clients ADD COLUMN build_state TEXT;
-- Commentaire d'Ethan pour la prochaine version (« Refaire »).
ALTER TABLE clients ADD COLUMN build_feedback TEXT;
-- Nombre de lancements (premier essai + chaque « Refaire »).
ALTER TABLE clients ADD COLUMN build_attempts INTEGER NOT NULL DEFAULT 0;
-- Dernier rapport des vérifs automatiques (JSON : vérifs, captures, champs manquants, doutes SIRET).
ALTER TABLE clients ADD COLUMN build_report_json TEXT;
ALTER TABLE clients ADD COLUMN build_updated_at TEXT;
-- Dernière version créée par l'Action (dossier sites/<slug>/v<N>/ dans R2), visible seulement dans l'admin. 0 = aucune.
ALTER TABLE clients ADD COLUMN site_version INTEGER NOT NULL DEFAULT 0;
-- Version validée par Ethan : la seule que le Worker std35-sites montre au client et aux visiteurs. 0 = aucune.
ALTER TABLE clients ADD COLUMN published_version INTEGER NOT NULL DEFAULT 0;

CREATE INDEX IF NOT EXISTS idx_clients_build_state ON clients(build_state);
