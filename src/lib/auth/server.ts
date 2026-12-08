/**
 * Comptes clients STD35 (Better Auth) : email + mot de passe, et connexion Google.
 * Les comptes et sessions sont stockés dans la base Cloudflare D1 (binding DB, voir wrangler.jsonc).
 * Une instance est créée par environnement Cloudflare : utiliser getAuth() côté serveur.
 */
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { betterAuth } from "better-auth";
import { APIError } from "better-auth/api";
import { nextCookies } from "better-auth/next-js";
import { headers } from "next/headers";
import { sendEmail } from "@/lib/email";

export function isGoogleConfigured(env: CloudflareEnv) {
  return Boolean(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET);
}

function createAuth(env: CloudflareEnv) {
  return betterAuth({
    appName: "STD35",
    baseURL: env.BETTER_AUTH_URL,
    secret: env.BETTER_AUTH_SECRET,
    // Adresse officielle : std35.com. L'ancienne adresse workers.dev reste acceptée le temps de la transition.
    trustedOrigins: ["https://std35.com", "https://std35.pirate-dev.workers.dev"],
    // D1 est reconnu directement par Better Auth (tables : cloudflare/migrations/0001_initial.sql).
    database: env.DB,

    emailAndPassword: {
      enabled: true,
      minPasswordLength: 8,
      maxPasswordLength: 128,
      autoSignIn: true,
      // Pas de blocage tant que les emails ne partent pas (pas encore de domaine) : à passer à true ensuite.
      requireEmailVerification: false,
      revokeSessionsOnPasswordReset: true,
      resetPasswordTokenExpiresIn: 60 * 60, // 1 h
      async sendResetPassword({ user, url }) {
        await sendEmail(env, {
          to: user.email,
          subject: "Réinitialiser votre mot de passe STD35",
          heading: "Nouveau mot de passe",
          body: "Vous avez demandé à changer le mot de passe de votre espace client STD35. Cliquez sur le bouton pour en choisir un nouveau.",
          actionLabel: "Choisir un nouveau mot de passe",
          actionUrl: url,
          footnote: "Ce lien est valable 1 heure. Si vous n'êtes pas à l'origine de cette demande, ignorez cet email : votre mot de passe ne change pas.",
        });
      },
    },

    emailVerification: {
      sendOnSignUp: true,
      autoSignInAfterVerification: true,
      expiresIn: 60 * 60 * 24, // 24 h
      async sendVerificationEmail({ user, url }) {
        await sendEmail(env, {
          to: user.email,
          subject: "Confirmez votre adresse email STD35",
          heading: "Bienvenue chez STD35",
          body: "Confirmez votre adresse email pour sécuriser votre espace client et recevoir les nouvelles de votre site.",
          actionLabel: "Confirmer mon adresse",
          actionUrl: url,
          footnote: "Ce lien est valable 24 heures. Si vous n'avez pas créé de compte STD35, ignorez cet email.",
        });
      },
    },

    socialProviders: isGoogleConfigured(env)
      ? {
          google: {
            clientId: env.GOOGLE_CLIENT_ID!,
            clientSecret: env.GOOGLE_CLIENT_SECRET!,
            prompt: "select_account",
          },
        }
      : {},

    account: {
      // Même adresse email avec Google puis avec un mot de passe (ou l'inverse) = un seul compte.
      accountLinking: {
        enabled: true,
        trustedProviders: ["google"],
      },
    },

    user: {
      deleteUser: {
        enabled: true,
        async beforeDelete(user) {
          const client = await env.DB.prepare(
            "SELECT id, stripe_subscription_id FROM clients WHERE user_id = ?"
          )
            .bind(user.id)
            .first<{ id: string; stripe_subscription_id: string | null }>();

          // Abonnement en cours : on ne supprime pas le compte sans passer par la résiliation.
          if (client?.stripe_subscription_id) {
            throw new APIError("BAD_REQUEST", {
              message:
                "Votre abonnement est en cours : écrivez à contact@std35.com pour le résilier avant de supprimer le compte.",
            });
          }

          // Fichiers du client sur R2 (les lignes D1 partent en cascade avec le compte).
          if (client && env.MEDIA) {
            const { results } = await env.DB.prepare("SELECT r2_key FROM media_assets WHERE client_id = ?")
              .bind(client.id)
              .all<{ r2_key: string }>();
            const keys = results.map((row) => row.r2_key);
            if (keys.length > 0) await env.MEDIA.delete(keys);
          }
        },
      },
    },

    session: {
      expiresIn: 60 * 60 * 24 * 30, // 30 jours
      updateAge: 60 * 60 * 24, // prolongée au plus une fois par jour
      cookieCache: { enabled: true, maxAge: 5 * 60 },
    },

    advanced: {
      ipAddress: { ipAddressHeaders: ["cf-connecting-ip"] },
    },

    // Doit rester en dernier : pose les cookies quand une action serveur appelle l'API d'auth.
    plugins: [nextCookies()],
  });
}

export type Auth = ReturnType<typeof createAuth>;

const instances = new WeakMap<CloudflareEnv, Auth>();

export function authFor(env: CloudflareEnv): Auth {
  let auth = instances.get(env);
  if (!auth) {
    auth = createAuth(env);
    instances.set(env, auth);
  }
  return auth;
}

export async function getEnv(): Promise<CloudflareEnv> {
  const { env } = await getCloudflareContext({ async: true });
  return env;
}

export async function getAuth(): Promise<Auth> {
  return authFor(await getEnv());
}

/** Session de la requête en cours (pages et routes serveur), ou null si personne n'est connecté. */
export async function getSession({ fresh = false }: { fresh?: boolean } = {}) {
  const auth = await getAuth();
  return auth.api.getSession({
    headers: await headers(),
    // fresh : relit la base au lieu du cache de 5 min (droits admin, adresse tout juste confirmée).
    query: fresh ? { disableCookieCache: true } : undefined,
  });
}

/**
 * Accès à /admin : email listé dans le secret ADMIN_EMAILS ET adresse confirmée
 * (connexion Google, ou lien de confirmation reçu par email). Sans la confirmation, n'importe qui
 * pourrait créer un compte avec l'adresse de l'admin avant lui.
 */
export function adminEmails(env: CloudflareEnv): string[] {
  return (env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean);
}

export function isAdminUser(env: CloudflareEnv, user: { email: string; emailVerified: boolean }) {
  return user.emailVerified && adminEmails(env).includes(user.email.toLowerCase());
}

/** Session admin de la requête en cours, ou null. */
export async function getAdminSession() {
  const session = await getSession({ fresh: true });
  if (!session) return null;
  const env = await getEnv();
  return isAdminUser(env, session.user) ? { ...session, env } : null;
}
