import type { NextConfig } from "next";
import { initOpenNextCloudflareForDev } from "@opennextjs/cloudflare";

const nextConfig: NextConfig = {
  // Site servi par Cloudflare Workers via l'adaptateur OpenNext (voir wrangler.jsonc et open-next.config.ts) :
  // pages, routes API (/api/...) et comptes clients tournent sur le même Worker « std35 ».
  env: {
    // Préfixe d'URL des images et du modèle 3D de la landing (vide : le site est servi à la racine).
    NEXT_PUBLIC_BASE_PATH: "",
    // Change à chaque build : ajouté aux URL des images de la landing (?v=…) pour que
    // navigateurs et CDN rechargent les nouvelles versions au lieu de garder l'ancienne en cache.
    NEXT_PUBLIC_ASSETS_V: Date.now().toString(36),
  },
  images: {
    // Pas de service d'optimisation d'images branché sur le Worker.
    unoptimized: true,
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

// En `npm run dev`, donne accès aux bindings Cloudflare (base D1 locale, variables de .dev.vars).
initOpenNextCloudflareForDev();
