import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Export statique (dossier out/) : servi tel quel par Cloudflare Workers (voir wrangler.jsonc).
  // À retirer quand il faudra du code serveur (Stripe, espace client) → adaptateur OpenNext.
  // (cacheComponents / partialPrefetching désactivés : incompatibles avec l'export statique.)
  output: "export",
  // Préfixe d'URL pour GitHub Pages (site servi sous /std35/). Vide partout ailleurs (Cloudflare, local).
  // Défini uniquement par le workflow .github/workflows/github-pages.yml.
  basePath: process.env.PAGES_BASE_PATH || "",
  // Même préfixe, lisible côté navigateur (chemins des images et du modèle 3D de la landing).
  env: {
    NEXT_PUBLIC_BASE_PATH: process.env.PAGES_BASE_PATH || "",
    // Change à chaque build : ajouté aux URL des images de la landing (?v=…) pour que
    // navigateurs et CDN rechargent les nouvelles versions au lieu de garder l'ancienne en cache.
    NEXT_PUBLIC_ASSETS_V: Date.now().toString(36),
  },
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
