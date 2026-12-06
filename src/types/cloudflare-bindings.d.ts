/**
 * Types des bindings Cloudflare utilisés par le code (complète cloudflare-env.d.ts, généré par `npm run cf-typegen`).
 * Les types viennent de @cloudflare/workers-types en import, pour ne pas mélanger les globaux du runtime
 * Workers avec ceux du navigateur.
 */
import type {
  D1Database as CfD1Database,
  Fetcher as CfFetcher,
  R2Bucket as CfR2Bucket,
} from "@cloudflare/workers-types";

declare global {
  type D1Database = CfD1Database;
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
  }
}

export {};
