/**
 * Informations des mentions légales.
 * Une valeur `null` s'affiche sur la page comme « À compléter » : tout doit être rempli avant la mise en ligne.
 */

const hosts = {
  cloudflare: {
    name: "Cloudflare, Inc.",
    address: "101 Townsend St, San Francisco, CA 94107, États-Unis",
    // Coordonnées à revérifier avant la mise en ligne.
    phone: "+1 (650) 319-8930" as string | null,
    website: "https://www.cloudflare.com",
  },
  vercel: {
    name: "Vercel Inc.",
    address: "440 N Barranca Ave #4133, Covina, CA 91723, États-Unis",
    // Numéro non publié sur le site officiel de Vercel : à demander ou à vérifier.
    phone: null as string | null,
    website: "https://vercel.com",
  },
} as const;

export type HostKey = keyof typeof hosts;

/** Choix de l'hébergeur (README : Cloudflare Pages ou Vercel Pro). */
const hostKey: HostKey = "cloudflare";

export const legal = {
  updatedAt: "26 novembre 2026",

  publisher: {
    /** Prénom et nom, tels qu'inscrits au répertoire SIRENE. */
    name: null as string | null,
    /** Mention obligatoire pour un entrepreneur individuel. */
    status: "Entrepreneur individuel (EI), micro-entreprise",
    siret: null as string | null,
    /** Adresse du domicile ou de domiciliation de la micro-entreprise. */
    address: null as string | null,
    /** Email professionnel de contact (pas une adresse perso). */
    email: null as string | null,
    phone: null as string | null,
    /** À retirer le jour où la franchise en base de TVA ne s'applique plus. */
    vatNotice: "TVA non applicable, article 293 B du Code général des impôts.",
  },

  host: hosts[hostKey],
};
