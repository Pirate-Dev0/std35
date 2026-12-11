import { site } from "@/config/site";

/**
 * https://std35.com/llms.txt : fiche de présentation de STD35 écrite pour les IA (ChatGPT, Claude,
 * Perplexity…), au format llms.txt (Markdown simple). Générée à partir de src/config/site.ts :
 * quand l'offre, les étapes ou la FAQ changent sur la landing, ce fichier suit tout seul.
 */
export function GET() {
  const L = site.landing;
  const lines = [
    `# ${site.name}`,
    "",
    `> ${site.description}`,
    "",
    `${site.name} crée et héberge des sites internet sur mesure pour les restaurants en France (fast-food, burgers, tacos, pizzerias, cafés, bistrots, sushis). La création est offerte ; le restaurateur paie un seul abonnement de ${L.pricing.price} ${L.pricing.per}, sans engagement. D'autres commerces de proximité (coiffeurs, instituts, boulangeries, artisans) arrivent ensuite.`,
    "",
    "## L'offre",
    "",
    ...L.pricing.items.map((i) => `- ${i.label} : ${i.value}`),
    `- Prix : ${L.pricing.price} ${L.pricing.per}. ${L.pricing.note}`,
    `- ${L.pricing.launch.title} : ${L.pricing.launch.text}`,
    "",
    "## Comment ça marche",
    "",
    ...L.steps.items.map((s) => `- ${s.when} — ${s.title} : ${s.text}`),
    "",
    "## Questions fréquentes",
    "",
    ...L.faq.items.flatMap((f) => [`### ${f.q}`, "", f.a, ""]),
    "## Liens",
    "",
    `- [Site et tarif](${site.url}/)`,
    `- [Créer son espace client](${site.url}${site.links.signup})`,
    `- [Conditions générales de vente](${site.url}/cgv)`,
    `- [Mentions légales](${site.url}/mentions-legales)`,
    ...(site.links.instagram ? [`- [Instagram](${site.links.instagram})`] : []),
    "",
  ];
  return new Response(lines.join("\n").replace(/ /g, " "), {
    headers: { "Content-Type": "text/markdown; charset=utf-8" },
  });
}
