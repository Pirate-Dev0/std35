/**
 * Articles du blog, lus dans articles.generated.json (écrit par scripts/blog-build.mjs
 * à partir de content/blog/*.md, avant chaque dev / build).
 */
import data from "./articles.generated.json";

export type Cible = "restaurants" | "local" | "metiers";

export type Article = {
  /** Adresse : /blog/<slug> (nom du fichier .md). */
  slug: string;
  /** Titre affiché (H1). */
  titre: string;
  /** Titre pour Google (<title>), s'il diffère du H1. */
  titreSeo: string | null;
  description: string;
  /** Publication, AAAA-MM-JJ. */
  date: string;
  /** Dernière mise à jour, AAAA-MM-JJ. */
  maj: string | null;
  cible: Cible;
  /** Recherche Google visée. */
  motCle: string;
  /** Couverture (chemin dans public/). */
  image: string | null;
  imageAlt: string | null;
  brouillon: boolean;
  mots: number;
  minutes: number;
  markdown: string;
};

/** Libellé de chaque cible, affiché sur les articles. */
export const CIBLES: Record<Cible, string> = {
  restaurants: "Restaurants",
  local: "Près de chez vous",
  metiers: "Commerces et artisans",
};

const ARTICLES = data.articles as unknown as Article[];
/** Largeur et hauteur des images de public/ utilisées par les articles. */
export const IMAGES = data.images as unknown as Record<string, [number, number]>;

/** Tous les articles publiés, du plus récent au plus ancien. */
export function getArticles(): Article[] {
  return ARTICLES;
}

export function getArticle(slug: string): Article | undefined {
  return ARTICLES.find((a) => a.slug === slug);
}

/** « À lire aussi » : d'abord les articles de la même cible, puis les plus récents. */
export function relatedArticles(article: Article, count = 3): Article[] {
  const others = ARTICLES.filter((a) => a.slug !== article.slug);
  const same = others.filter((a) => a.cible === article.cible);
  const rest = others.filter((a) => a.cible !== article.cible);
  return [...same, ...rest].slice(0, count);
}

/** Titre pour Google : titreSeo, sinon le H1. */
export function seoTitle(article: Article): string {
  return article.titreSeo ?? article.titre;
}

/** « 9 janvier 2027 » */
export function formatDate(day: string): string {
  return new Date(`${day}T12:00:00Z`).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
}
