import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Export statique (dossier out/) : servi tel quel par Cloudflare Workers (voir wrangler.jsonc).
  // À retirer quand il faudra du code serveur (Stripe, espace client) → adaptateur OpenNext.
  // (cacheComponents / partialPrefetching désactivés : incompatibles avec l'export statique.)
  output: "export",
  // Préfixe d'URL pour GitHub Pages (site servi sous /std35/). Vide partout ailleurs (Cloudflare, local).
  // Défini uniquement par le workflow .github/workflows/github-pages.yml.
  basePath: process.env.PAGES_BASE_PATH || "",
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
