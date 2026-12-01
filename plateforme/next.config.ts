import type { NextConfig } from "next";
import { initOpenNextCloudflareForDev } from "@opennextjs/cloudflare";

// Plus d'export statique : l'espace client (connexion, dashboard) a besoin de code serveur.
// Le site est adapté pour Cloudflare Workers par OpenNext (voir wrangler.jsonc et open-next.config.ts).
const nextConfig: NextConfig = {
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

// Donne accès aux bindings Cloudflare pendant `next dev`.
initOpenNextCloudflareForDev();
