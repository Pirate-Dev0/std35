/**
 * Types des bindings Cloudflare utilisés par le code (complète cloudflare-env.d.ts, généré par `npm run cf-typegen`).
 * Les types viennent de @cloudflare/workers-types en import, pour ne pas mélanger les globaux du runtime
 * Workers avec ceux du navigateur.
 */
import type {
  D1Database as CfD1Database,
  D1PreparedStatement as CfD1PreparedStatement,
  Fetcher as CfFetcher,
  R2Bucket as CfR2Bucket,
} from "@cloudflare/workers-types";

declare global {
  type D1Database = CfD1Database;
  type D1PreparedStatement = CfD1PreparedStatement;
  type R2Bucket = CfR2Bucket;
  type Fetcher = CfFetcher;

  interface CloudflareEnv {
    /** Bucket R2 des photos clients : absent tant que R2 n'est pas activé (voir wrangler.jsonc). */
    MEDIA?: R2Bucket;
    /** Secrets (wrangler secret put / .dev.vars). */
    BETTER_AUTH_SECRET?: string;
    GOOGLE_CLIENT_ID?: string;
    GOOGLE_CLIENT_SECRET?: string;
    RESEND_API_KEY?: string;
    /** Expéditeur des emails, ex. « STD35 <compte@std35.com> » (domaine vérifié sur Resend). */
    EMAIL_FROM?: string;
    /** Emails ayant accès à /admin, séparés par des virgules (secret : le dépôt est public). */
    ADMIN_EMAILS?: string;
    /** Clé secrète Stripe (sk_test_… en test, sk_live_… en réel). Absente : la validation met en ligne sans paiement. */
    STRIPE_SECRET_KEY?: string;
    /** Secret de signature du webhook Stripe (whsec_…), donné par le tableau de bord ou par `stripe listen`. */
    STRIPE_WEBHOOK_SECRET?: string;
    /** Optionnel : prix Stripe à utiliser (price_…). Par défaut, le prix dont la clé de recherche est std35_mensuel. */
    STRIPE_PRICE_ID?: string;
  }
}

export {};
