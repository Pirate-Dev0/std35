/**
 * Blog : lit les articles (content/blog/*.md) et écrit src/lib/blog/articles.generated.json,
 * que lisent les pages /blog, le sitemap et le llms.txt (rien n'est lu sur le disque en ligne :
 * le Worker Cloudflare n'a pas de système de fichiers).
 *
 * Lancé tout seul avant `npm run dev` et `npm run build` (scripts predev / prebuild),
 * ou à la main : `npm run blog`.
 *
 * Un article = un fichier content/blog/<adresse>.md :
 *   ---
 *   titre: "Combien coûte un site internet pour un restaurant ?"   (le H1)
 *   titreSeo: "Prix d'un site internet de restaurant en 2027"        (facultatif : <title>, 60 caractères max)
 *   description: "…"                                                 (120 à 160 caractères)
 *   date: 2027-01-09                                                 (publication)
 *   maj: 2027-02-01                                                  (facultatif : dernière mise à jour)
 *   cible: restaurants | local | metiers
 *   motCle: "prix site internet restaurant"                          (la recherche Google visée)
 *   image: /blog/<adresse>/couverture.webp                           (facultatif, dans public/)
 *   imageAlt: "…"
 *   brouillon: true                                                  (facultatif : pas publié)
 *   ---
 *   Le texte en Markdown. <!-- offre --> place l'encadré de l'offre à cet endroit.
 *
 * Brouillons (brouillon: true, ou fichier qui commence par « _ ») : ignorés, sauf avec BLOG_BROUILLONS=1
 * (aperçu local). Une erreur (champ manquant, image introuvable…) arrête le build : rien ne part en ligne cassé.
 */
import { readdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import matter from "gray-matter";
import { imageSize } from "image-size";

// fileURLToPath plutôt que import.meta.dirname (Node 20.11+) : marche aussi sur une image de build plus ancienne.
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SRC = path.join(ROOT, "content/blog");
const PUBLIC = path.join(ROOT, "public");
const OUT = path.join(ROOT, "src/lib/blog/articles.generated.json");
const WITH_DRAFTS = process.env.BLOG_BROUILLONS === "1";

const CIBLES = ["restaurants", "local", "metiers"];
const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const WORDS_PER_MINUTE = 220;

/** gray-matter transforme 2027-01-09 en Date : on remet le texte AAAA-MM-JJ. */
function day(value) {
  if (value instanceof Date) return value.toISOString().slice(0, 10);
  return typeof value === "string" ? value.trim() : "";
}

function fail(file, message) {
  throw new Error(`content/blog/${file} : ${message}`);
}

/** Dimensions d'une image de public/ (pour width/height : la page ne saute pas au chargement). */
async function dims(file, src) {
  if (!src.startsWith("/")) return null; // image externe : pas de dimensions connues
  const abs = path.join(PUBLIC, decodeURIComponent(src.split("?")[0]));
  if (!abs.startsWith(PUBLIC)) fail(file, `chemin d'image invalide : ${src}`);
  const buf = await readFile(abs).catch(() => null);
  if (!buf) fail(file, `image introuvable dans public/ : ${src}`);
  const { width, height } = imageSize(buf);
  return [width, height];
}

async function main() {
  const files = (await readdir(SRC).catch(() => [])).filter((f) => f.endsWith(".md")).sort();
  const articles = [];
  const images = {};

  for (const file of files) {
    const raw = await readFile(path.join(SRC, file), "utf8");
    const { data, content } = matter(raw);
    const slug = file.replace(/\.md$/, "").replace(/^_/, "");
    const draft = file.startsWith("_") || data.brouillon === true;
    if (draft && !WITH_DRAFTS) continue;

    if (!SLUG.test(slug)) fail(file, "nom de fichier : minuscules, chiffres et tirets seulement (c'est l'adresse de l'article)");
    for (const key of ["titre", "description", "motCle"]) {
      if (typeof data[key] !== "string" || !data[key].trim()) fail(file, `champ « ${key} » manquant`);
    }
    const date = day(data.date);
    const maj = day(data.maj);
    if (!DATE.test(date)) fail(file, "champ « date » manquant ou pas au format AAAA-MM-JJ");
    if (maj && !DATE.test(maj)) fail(file, "champ « maj » pas au format AAAA-MM-JJ");
    if (!CIBLES.includes(data.cible)) fail(file, `champ « cible » : ${CIBLES.join(", ")}`);
    if (data.image && !data.imageAlt) fail(file, "champ « imageAlt » manquant (texte de l'image de couverture)");

    // Images : couverture + celles du texte (![texte](/blog/…))
    const srcs = [data.image, ...[...content.matchAll(/!\[[^\]]*\]\(([^)\s]+)/g)].map((m) => m[1])].filter(Boolean);
    for (const src of srcs) {
      const d = await dims(file, src);
      if (d) images[src] = d;
    }

    const words = content.replace(/<!--[\s\S]*?-->/g, " ").split(/\s+/).filter(Boolean).length;
    articles.push({
      slug,
      titre: data.titre.trim(),
      titreSeo: typeof data.titreSeo === "string" && data.titreSeo.trim() ? data.titreSeo.trim() : null,
      description: data.description.trim(),
      date,
      maj: maj || null,
      cible: data.cible,
      motCle: data.motCle.trim(),
      image: data.image || null,
      imageAlt: data.imageAlt || null,
      brouillon: draft,
      mots: words,
      minutes: Math.max(1, Math.round(words / WORDS_PER_MINUTE)),
      markdown: content.trim(),
    });
  }

  // Les plus récents d'abord ; même jour : ordre alphabétique (sortie stable, pas de diff inutile).
  articles.sort((a, b) => b.date.localeCompare(a.date) || a.slug.localeCompare(b.slug));
  const json = JSON.stringify({ articles, images }, null, 2) + "\n";
  const before = await readFile(OUT, "utf8").catch(() => "");
  if (before !== json) await writeFile(OUT, json);
  console.log(`Blog : ${articles.length} article(s)${WITH_DRAFTS ? " (brouillons compris)" : ""}.`);
}

main().catch((e) => {
  console.error(`\n✖ Blog : ${e.message}\n`);
  process.exit(1);
});
