import type { MetadataRoute } from "next";
import { site } from "@/config/site";

/**
 * Plan du site (https://std35.com/sitemap.xml) : la liste des pages publiques à indexer,
 * à donner à Google Search Console et Bing Webmaster Tools.
 * Nouvelle page publique (blog, page métier, ville…) : l'ajouter ici.
 * Pas d'espace client ni d'admin : ces pages sont en noindex.
 */
export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();
  return [
    { url: site.url, lastModified: now, changeFrequency: "weekly", priority: 1 },
    { url: `${site.url}/cgv`, lastModified: now, changeFrequency: "yearly", priority: 0.3 },
    { url: `${site.url}/mentions-legales`, lastModified: now, changeFrequency: "yearly", priority: 0.3 },
  ];
}
