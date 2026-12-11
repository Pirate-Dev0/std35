import type { MetadataRoute } from "next";
import { site } from "@/config/site";
import { getArticles } from "@/lib/blog";

/**
 * Plan du site (https://std35.com/sitemap.xml) : la liste des pages publiques à indexer,
 * à donner à Google Search Console et Bing Webmaster Tools.
 * Nouvelle page publique : l'ajouter ici. Les articles du blog (content/blog/) s'ajoutent tout seuls.
 * Pas d'espace client ni d'admin : ces pages sont en noindex.
 */
export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();
  const articles = getArticles();
  return [
    { url: site.url, lastModified: now, changeFrequency: "weekly", priority: 1 },
    { url: `${site.url}/blog`, lastModified: articles[0]?.date ?? now, changeFrequency: "weekly", priority: 0.7 },
    ...articles.map((a) => ({
      url: `${site.url}/blog/${a.slug}`,
      lastModified: a.maj ?? a.date,
      changeFrequency: "monthly" as const,
      priority: 0.6,
    })),
    { url: `${site.url}/cgv`, lastModified: now, changeFrequency: "yearly", priority: 0.3 },
    { url: `${site.url}/mentions-legales`, lastModified: now, changeFrequency: "yearly", priority: 0.3 },
  ];
}
