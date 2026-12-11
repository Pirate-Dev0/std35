/**
 * Blog : relit un article avant publication (SEO, honnêteté, style maison).
 *
 *   node scripts/blog-verifier.mjs <adresse> [<adresse>…]     (sans adresse : tous les articles)
 *   ou : npm run blog:verifier -- <adresse>
 *
 * ✖ bloquant : à corriger avant d'ouvrir la PR (code de sortie 1).
 * ⚠ à revoir : pas bloquant, mais chaque avertissement doit être corrigé ou justifié dans la PR.
 * Le format lui-même (champs, dates, images présentes) est vérifié par scripts/blog-build.mjs.
 */
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import matter from "gray-matter";

const ROOT = path.resolve(import.meta.dirname, "..");
const SRC = path.join(ROOT, "content/blog");

/** Mots ignorés quand on cherche le mot-clé dans un titre. */
const STOP = new Set(
  "a au aux avec ce ces comment d de des du en est et il la le les l mon ma mes ne ou par pas pour quel quelle quels quelles qui que quoi sa sans se ses son sur ta un une vos votre y faut-il".split(" "),
);

/** Tournures creuses repérées dans les textes écrits par IA (comparaison sans accents, en minuscules). */
const SLOP = [
  ["dans un monde ou", "phrase d'ouverture creuse"],
  ["a l'ere du numerique", "cliché"],
  ["a l'heure du numerique", "cliché"],
  ["de nos jours", "cliché"],
  ["n'hesitez pas", "formule creuse : dire directement quoi faire"],
  ["en conclusion", "pas de « en conclusion » : finir sur une action concrète"],
  ["en somme", "formule de remplissage"],
  ["il est important de noter", "formule de remplissage"],
  ["il convient de", "formule de remplissage"],
  ["il est essentiel de", "formule de remplissage"],
  ["plongeons", "ton IA"],
  ["decouvrons ensemble", "ton IA"],
  ["sans plus attendre", "formule de remplissage"],
  ["le saviez-vous", "ton IA"],
  ["incontournable", "mot creux"],
  ["booster", "anglicisme marketing"],
  ["revolutionn", "promesse creuse"],
  ["veritable levier", "mot creux"],
  ["levier de croissance", "mot creux"],
  ["que vous soyez", "tournure IA « que vous soyez… ou… »"],
  ["un atout majeur", "mot creux"],
  ["un jeu d'enfant", "cliché"],
  ["vous l'aurez compris", "ton IA"],
  ["game changer", "anglicisme"],
  ["must-have", "anglicisme"],
];

/** Affirmations qu'on ne peut pas faire tant que STD35 n'a pas de vrais clients (pas de faux chiffres ni d'avis). */
const CLAIMS = [/\bnos clients\b/, /\bclients satisfaits\b/, /\bdes (centaines|milliers|dizaines) de (restaurants|clients|commer)/, /\bnous accompagnons (deja|plus de)\b/];

const norm = (s) =>
  s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[’`]/g, "'");

/** « prix site internet restaurants » → ["prix", "site", "internet", "restaurant"] (sans pluriel). */
const keyWords = (s) =>
  norm(s)
    .split(/[^a-z0-9-]+/)
    .filter((w) => w.length > 1 && !STOP.has(w))
    .map((w) => w.replace(/(s|x)$/, ""));

/** Tous les mots-clés présents dans le texte (au singulier ou au pluriel). */
function containsKey(text, motCle) {
  const words = new Set(keyWords(text));
  return keyWords(motCle).every((w) => words.has(w));
}

const plain = (md) =>
  md
    .replace(/<!--[\s\S]*?-->/g, " ")
    .replace(/!\[[^\]]*\]\([^)]*\)/g, " ")
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/[*_`>#|]/g, " ");

const wordCount = (s) => plain(s).split(/\s+/).filter(Boolean).length;

function today() {
  return new Date(Date.now() + 3_600_000).toISOString().slice(0, 10); // ~ heure de Paris, à un jour près
}

async function check(file, all) {
  const errors = [];
  const warns = [];
  const raw = await readFile(path.join(SRC, file), "utf8");
  const { data, content } = matter(raw);
  const slug = file.replace(/\.md$/, "").replace(/^_/, "");
  const md = content.trim();
  const body = md.replace(/<!--[\s\S]*?-->/g, (c) => (/^<!--\s*offre\s*-->$/i.test(c) ? c : ""));
  const text = norm(plain(body));
  const motCle = typeof data.motCle === "string" ? data.motCle.trim() : "";
  const titreSeo = (data.titreSeo || data.titre || "").trim();
  const description = (data.description || "").trim();

  // --- Titre, description, mot-clé
  if (titreSeo.length > 65) errors.push(`titre Google (titreSeo, sinon titre) trop long : ${titreSeo.length} caractères (60 max, Google coupe)`);
  else if (titreSeo.length > 60) warns.push(`titre Google un peu long : ${titreSeo.length} caractères (viser 50 à 60)`);
  else if (titreSeo.length < 30) warns.push(`titre Google court : ${titreSeo.length} caractères (viser 50 à 60)`);
  if (description.length < 100 || description.length > 170) errors.push(`description : ${description.length} caractères (120 à 160)`);
  else if (description.length < 120 || description.length > 160) warns.push(`description : ${description.length} caractères (viser 120 à 160)`);
  if (motCle) {
    if (!containsKey(titreSeo, motCle)) errors.push(`le mot-clé « ${motCle} » n'est pas dans le titre Google`);
    if (!containsKey(description, motCle)) warns.push(`le mot-clé « ${motCle} » n'est pas dans la description`);
    const firstPara = body.split(/\n\s*\n/).map((b) => b.trim()).find((b) => b && !/^(#|<!--|!\[|\||>|-|\d+\.)/.test(b)) ?? "";
    if (!containsKey(plain(firstPara), motCle)) warns.push("le mot-clé n'est pas dans le premier paragraphe");
    if (wordCount(firstPara) > 80) warns.push(`premier paragraphe long (${wordCount(firstPara)} mots) : la réponse doit tenir en 2 ou 3 phrases`);
    if (norm(firstPara) === norm(description)) warns.push("le premier paragraphe répète la description (déjà affichée sous le titre)");
    const h2s = [...body.matchAll(/^##\s+(.+)$/gm)].map((m) => m[1]);
    if (!h2s.some((h) => containsKey(h, motCle) || keyWords(motCle).filter((w) => keyWords(h).includes(w)).length >= 2)) {
      warns.push("aucun H2 ne reprend le mot-clé (ou une variante proche)");
    }
    const twin = all.find((a) => a.slug !== slug && norm(a.motCle) === norm(motCle));
    if (twin) errors.push(`mot-clé déjà visé par l'article « ${twin.slug} » : deux articles se feraient concurrence sur Google`);
  }

  // --- Structure
  if (/^#\s/m.test(body)) errors.push("un titre « # » (H1) dans le texte : le H1 est le champ titre, commencer à « ## »");
  const h2 = (body.match(/^##\s/gm) ?? []).length;
  if (h2 < 3) errors.push(`${h2} parties H2 : 3 minimum (le sommaire apparaît à partir de 3)`);
  else if (h2 > 10) warns.push(`${h2} parties H2 : trop découpé (viser 4 à 8)`);
  const words = wordCount(body);
  if (words < 900) errors.push(`${words} mots : 900 minimum (viser 1 200 à 2 000)`);
  else if (words < 1200 || words > 2500) warns.push(`${words} mots (viser 1 200 à 2 000)`);
  for (const p of body.split(/\n\s*\n/)) {
    const n = wordCount(p);
    if (n > 110 && !/^(\||[-*+]\s|\d+\.\s)/.test(p.trim())) warns.push(`paragraphe de ${n} mots (couper au-delà de ~90) : « ${plain(p).trim().slice(0, 50)}… »`);
  }
  const offers = (body.match(/<!--\s*offre\s*-->/gi) ?? []).length;
  if (offers > 1) errors.push(`${offers} encadrés <!-- offre --> : un seul dans le texte (un autre est ajouté tout seul à la fin)`);
  if (offers === 0) warns.push("pas de <!-- offre --> : l'offre n'apparaîtra qu'à la fin de l'article");

  // --- Liens
  const links = [...body.matchAll(/(?<!!)\[([^\]]*)\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g)].map((m) => ({ text: m[1], href: m[2] }));
  const internal = links.filter((l) => l.href.startsWith("/") || /^https?:\/\/(www\.)?std35\.com/.test(l.href));
  const external = links.filter((l) => /^https?:\/\//.test(l.href) && !internal.includes(l));
  if (internal.length === 0) errors.push("aucun lien interne (vers /#tarif, une autre page ou un autre article)");
  else if (internal.length < 2) warns.push("un seul lien interne (viser 2 à 4)");
  for (const l of internal) {
    const m = l.href.replace(/^https?:\/\/(www\.)?std35\.com/, "").match(/^\/blog\/([^/#?]+)/);
    if (m && !all.some((a) => a.slug === m[1])) errors.push(`lien vers un article qui n'existe pas : ${l.href}`);
    if (/^(ici|cliquez ici|ce lien|en savoir plus|lien)$/i.test(l.text.trim())) warns.push(`texte de lien vague : « ${l.text} » (dire où il mène)`);
  }
  for (const l of links) if (/^http:\/\//.test(l.href)) errors.push(`lien en http (pas sécurisé) : ${l.href}`);
  const figures = (plain(body).match(/\d[\d\s.,]*\s?(%|€|euros)/g) ?? []).length;
  if (external.length === 0 && figures > 0) warns.push(`${figures} chiffre(s) (€ ou %) sans aucune source externe : citer d'où ils viennent`);
  if (data.cible === "local" && external.length < 2) warns.push("article local avec moins de 2 sources : le contenu local doit être vérifiable");

  // --- Honnêteté et offre
  if (/\b(todo|xxx|lorem|a completer)\b|\?\?\?/.test(text)) errors.push("texte provisoire (TODO, XXX, « à compléter »…) oublié");
  for (const re of CLAIMS) {
    const m = text.match(re);
    if (m) errors.push(`« ${m[0]} » : STD35 n'a pas encore de clients à citer (pas de faux chiffres ni d'avis)`);
  }
  for (const m of plain(body).matchAll(/35\s?€(.{0,14})/g)) {
    if (!/\bHT\b/.test(m[1])) errors.push(`« 35 € » sans « HT » juste après : le prix STD35 est toujours écrit « 35 € HT »`);
  }

  // --- Style maison
  for (const [needle, why] of SLOP) if (text.includes(needle)) warns.push(`« ${needle} » : ${why}`);
  if (/\b(tu|toi|ton|tes|t'as)\b/.test(text)) warns.push("tutoiement repéré : le blog vouvoie, comme la landing");
  const dashes = (body.match(/—/g) ?? []).length;
  if (dashes > 0) warns.push(`${dashes} tiret(s) long(s) « — » : préférer deux-points, virgule ou point`);
  const bangs = (body.match(/!(?!\[)/g) ?? []).length;
  if (bangs > 2) warns.push(`${bangs} points d'exclamation (2 max)`);

  // --- Images et date
  if (!data.image) warns.push("pas d'image de couverture (scripts/blog-couverture.mjs)");
  for (const m of body.matchAll(/!\[([^\]]*)\]/g)) if (m[1].trim().length < 10) errors.push(`image sans texte alternatif utile : « ${m[1]} »`);
  const date = data.date instanceof Date ? data.date.toISOString().slice(0, 10) : String(data.date ?? "");
  if (date > today()) warns.push(`date dans le futur (${date}) : mettre le jour où la PR est ouverte`);

  return { file, slug, errors, warns, words };
}

async function main() {
  const files = (await readdir(SRC)).filter((f) => f.endsWith(".md"));
  const all = [];
  for (const f of files) {
    if (f.startsWith("_")) continue;
    const { data } = matter(await readFile(path.join(SRC, f), "utf8"));
    all.push({ slug: f.replace(/\.md$/, ""), motCle: String(data.motCle ?? "") });
  }
  const asked = process.argv.slice(2).map((a) => a.replace(/^content\/blog\//, "").replace(/\.md$/, ""));
  const targets = asked.length ? asked.map((s) => `${s}.md`) : files.filter((f) => !f.startsWith("_"));
  if (!targets.length) {
    console.log("Aucun article à vérifier.");
    return;
  }

  let blocking = 0;
  for (const file of targets) {
    if (!files.includes(file)) {
      console.error(`✖ content/blog/${file} introuvable`);
      blocking++;
      continue;
    }
    const r = await check(file, all);
    blocking += r.errors.length;
    const status = r.errors.length ? "✖" : r.warns.length ? "⚠" : "✔";
    console.log(`\n${status} ${r.slug} (${r.words} mots) : ${r.errors.length} bloquant(s), ${r.warns.length} à revoir`);
    for (const e of r.errors) console.log(`  ✖ ${e}`);
    for (const w of r.warns) console.log(`  ⚠ ${w}`);
  }
  console.log("");
  if (blocking) process.exit(1);
}

main().catch((e) => {
  console.error(`✖ Vérification : ${e.message}`);
  process.exit(1);
});
