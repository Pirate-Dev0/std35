import type { MetadataRoute } from "next";
import { site } from "@/config/site";

/**
 * robots.txt (https://std35.com/robots.txt).
 * - Tout est ouvert aux moteurs de recherche et aux IA (ChatGPT, Claude, Perplexity, Gemini…),
 *   pour que STD35 puisse être trouvé et cité dans leurs réponses.
 * - Seules les routes /api/ sont fermées. L'espace client et l'admin restent ouverts ici
 *   exprès : leurs pages portent un noindex, que Google doit pouvoir lire pour les retirer.
 * Cloudflare ajoute ses propres lignes de commentaire (Content Signals) en haut du fichier.
 */
const AI_BOTS = [
  "GPTBot",
  "OAI-SearchBot",
  "ChatGPT-User",
  "ClaudeBot",
  "Claude-SearchBot",
  "Claude-User",
  "PerplexityBot",
  "Perplexity-User",
  "Google-Extended",
  "Applebot-Extended",
  "Bingbot",
];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      { userAgent: "*", allow: "/", disallow: "/api/" },
      { userAgent: AI_BOTS, allow: "/", disallow: "/api/" },
    ],
    sitemap: `${site.url}/sitemap.xml`,
    host: site.url,
  };
}
