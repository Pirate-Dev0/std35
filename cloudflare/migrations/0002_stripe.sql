-- Abonnement Stripe : état de l'abonnement et date de fin en cas de résiliation.
-- Rempli par les webhooks Stripe (src/lib/billing/stripe.ts).
--   npm run db:migrate:local   puis   npm run db:migrate:remote

-- 'active' | 'past_due' | 'unpaid' | 'canceled' | 'incomplete' | 'incomplete_expired' | 'trialing' | 'paused'
ALTER TABLE clients ADD COLUMN subscription_status TEXT;

-- ISO YYYY-MM-DD : dernier jour payé quand une résiliation est programmée (vide sinon).
ALTER TABLE clients ADD COLUMN cancel_at TEXT;

CREATE INDEX IF NOT EXISTS idx_clients_stripe_customer ON clients(stripe_customer_id);
