import { site } from "@/config/site";

/**
 * Données structurées (schema.org, JSON-LD) de la landing : elles disent à Google et aux IA,
 * dans un format qu'ils lisent sans deviner, qui est STD35, ce qu'on vend, à quel prix,
 * et les réponses de la FAQ. Tout vient de src/config/site.ts.
 */
export function landingJsonLd() {
  const L = site.landing;
  const org = `${site.url}/#organisation`;
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": org,
        name: site.name,
        url: site.url,
        logo: `${site.url}/brand/std35-icone-512.png`,
        description: site.description,
        areaServed: { "@type": "Country", name: "France" },
        // Comptes officiels de STD35 (réseaux sociaux) : Google les relie à la marque.
        sameAs: [site.links.instagram].filter(Boolean),
      },
      {
        "@type": "WebSite",
        "@id": `${site.url}/#site`,
        url: site.url,
        name: site.name,
        inLanguage: "fr-FR",
        publisher: { "@id": org },
      },
      {
        "@type": "Service",
        "@id": `${site.url}/#service`,
        name: "Création et hébergement de site internet pour restaurant",
        serviceType: "Création de site internet",
        description: site.description,
        provider: { "@id": org },
        areaServed: { "@type": "Country", name: "France" },
        audience: { "@type": "BusinessAudience", audienceType: "Restaurants et commerces de proximité" },
        offers: {
          "@type": "Offer",
          url: `${site.url}/#tarif`,
          availability: "https://schema.org/InStock",
          priceCurrency: "EUR",
          price: "35",
          priceSpecification: {
            "@type": "UnitPriceSpecification",
            price: "35",
            priceCurrency: "EUR",
            valueAddedTaxIncluded: false,
            unitText: "mois",
            billingDuration: "P1M",
          },
          description: L.pricing.items.map((i) => `${i.label} (${i.value})`).join(", "),
        },
      },
      {
        "@type": "FAQPage",
        "@id": `${site.url}/#faq`,
        mainEntity: L.faq.items.map((f) => ({
          "@type": "Question",
          name: f.q,
          acceptedAnswer: { "@type": "Answer", text: f.a },
        })),
      },
    ],
  };
}

/** Le JSON prêt à mettre dans une balise <script type="application/ld+json"> (« < » échappé). */
export function jsonLdString(data: unknown) {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}

/** Blog : la page /blog (liste des articles) + fil d'Ariane. */
export function blogJsonLd(articles: { slug: string; titre: string }[]) {
  const org = `${site.url}/#organisation`;
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Blog",
        "@id": `${site.url}/blog#blog`,
        url: `${site.url}/blog`,
        name: `Le blog ${site.name}`,
        inLanguage: "fr-FR",
        publisher: { "@id": org },
        blogPost: articles.map((a) => ({ "@type": "BlogPosting", headline: a.titre, url: `${site.url}/blog/${a.slug}` })),
      },
      breadcrumb([{ name: "Accueil", url: `${site.url}/` }, { name: "Blog", url: `${site.url}/blog` }]),
    ],
  };
}

/** Un article : BlogPosting signé « L'équipe STD35 » (l'entreprise) + fil d'Ariane. */
export function articleJsonLd(a: {
  slug: string;
  titre: string;
  description: string;
  date: string;
  maj: string | null;
  motCle: string;
  image: string | null;
  mots: number;
}) {
  const org = `${site.url}/#organisation`;
  const url = `${site.url}/blog/${a.slug}`;
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BlogPosting",
        "@id": `${url}#article`,
        url,
        mainEntityOfPage: url,
        headline: a.titre,
        description: a.description,
        image: `${site.url}${a.image ?? "/og.jpg"}`,
        datePublished: a.date,
        dateModified: a.maj ?? a.date,
        inLanguage: "fr-FR",
        keywords: a.motCle,
        wordCount: a.mots,
        author: { "@type": "Organization", "@id": org, name: `L'équipe ${site.name}`, url: site.url },
        publisher: { "@id": org },
        isPartOf: { "@id": `${site.url}/blog#blog` },
      },
      breadcrumb([
        { name: "Accueil", url: `${site.url}/` },
        { name: "Blog", url: `${site.url}/blog` },
        { name: a.titre, url },
      ]),
    ],
  };
}

function breadcrumb(items: { name: string; url: string }[]) {
  return {
    "@type": "BreadcrumbList",
    itemListElement: items.map((it, i) => ({ "@type": "ListItem", position: i + 1, name: it.name, item: it.url })),
  };
}
