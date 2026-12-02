/**
 * Contenu de la landing STD35.
 * Tout le texte et les liens sont ici : les composants ne contiennent pas de copie en dur.
 * Offre de référence : README (35 € HT/mois, création offerte, 1 modification par mois,
 * en ligne en 7 jours maximum, engagement 12 mois puis résiliable chaque mois).
 */

/** Préfixe d'URL (GitHub Pages sert le site sous /std35/). Vide sur Cloudflare et en local. */
export const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

export const site = {
  /** Nom provisoire : à changer ici quand le nom définitif est choisi. */
  name: "STD35",
  title: "STD35 — Le site de ton resto pour 35 € HT par mois",
  description:
    "On crée le site de ton restaurant gratuitement. Un seul abonnement à 35 € HT par mois : hébergement, nom de domaine et une modification par mois compris.",

  links: {
    /**
     * Espace client (dashboard). Connexion par lien magique : la même page sert à
     * se connecter et à recevoir son premier accès. Chemins internes à l'app ou
     * adresses complètes (https://app.std35.com/…) si le dashboard est servi ailleurs.
     */
    signup: "/dashboard/connexion",
    login: "/dashboard/connexion",
    /** Lien de prise de rendez-vous (Cal.com par exemple). Décision encore ouverte. */
    booking: "",
    /** Laisser vide pour masquer le lien Instagram du pied de page. */
    instagram: "",
    /** Email de contact affiché en bas de la landing. Laisser vide pour le masquer. */
    email: "",
  },

  landing: {
    examples: [
      { key: "cafe", label: "Café", word: "CAFÉ" },
      { key: "sushi", label: "Sushi", word: "SUSHI" },
      { key: "burger", label: "Burger", word: "BURGER" },
      { key: "pizza", label: "Pizzeria", word: "PIZZA" },
    ],
    nav: [
      { href: "#top", label: "Exemples" },
      { href: "#comment", label: "Comment ça marche" },
      { href: "#tarif", label: "Tarif" },
      { href: "#faq", label: "FAQ" },
      { href: "#contact", label: "Contact" },
    ],
    hero: {
      over: "Création offerte · 35\u00a0€\u00a0HT par mois",
      kick: "Ton site",
      wordLabel: "STD35, le site de ton restaurant",
      punch: ["Tu cuisines.", "On gère ton site."],
      price: "35\u00a0€\u00a0HT",
      per: "/mois",
      sub: "Création offerte. Hébergement, nom de domaine et 1\u00a0modification par mois inclus.",
      cta: "Je veux mon site",
    },
    steps: {
      title: "Ton site en ligne, sans rien gérer",
      sub: "Tu n'as pas besoin de t'y connaître. On s'occupe de tout, de la première maquette à la mise en ligne.",
      items: [
        { title: "Tu nous parles de ton resto", text: "Ta carte, tes photos, tes horaires, l'ambiance que tu veux. Un appel suffit." },
        { title: "On crée ton site", text: "Un site à ton image, pensé d'abord pour le téléphone. En ligne en 7 jours maximum." },
        { title: "On s'en occupe chaque mois", text: "Hébergement, nom de domaine et une modification par mois : menu, horaires ou photos." },
      ],
    },
    included: {
      title: "Tout est compris dans l'abonnement",
      sub: "Un seul prix par mois, pas de devis à rallonge.",
      items: [
        { icon: "star", title: "Design sur mesure", text: "Tes couleurs, tes photos, ton style. On améliore tes vraies photos, jamais de faux plats." },
        { icon: "phone", title: "Parfait sur mobile", text: "Rapide et lisible sur téléphone, là où tes clients te cherchent." },
        { icon: "menu", title: "Ta carte en ligne", text: "Plats, prix, formules : lisibles d'un coup d'œil, sans PDF illisible." },
        { icon: "pin", title: "Appeler ou réserver", text: "Bouton appeler ou réserver, adresse et horaires accessibles en un geste." },
        { icon: "refresh", title: "1\u00a0modification par mois", text: "Nouveau plat, horaires d'été, nouvelles photos : tu envoies, on met à jour." },
        { icon: "shield", title: "Domaine, hébergement, HTTPS", text: "Ton nom de domaine (à ton nom), l'hébergement et la sécurité : tout est géré." },
      ],
    },
    pricing: {
      price: "35\u00a0€",
      per: "HT/mois",
      strike: "Création du site",
      free: "offerte",
      items: [
        "Création de ton site sur mesure",
        "Hébergement, nom de domaine et HTTPS",
        "1\u00a0modification par mois (menu, horaires ou photos)",
        "En ligne en 7 jours maximum",
      ],
      note: "Engagement 12 mois, puis résiliable chaque mois.",
      cta: "Je veux mon site",
    },
    faq: {
      title: "Questions fréquentes",
      items: [
        { q: "Pourquoi la création est offerte ?", a: "Parce que tu prends un abonnement de 12 mois qui couvre le site, l'hébergement, le nom de domaine et les modifications. Pas de gros chèque au départ." },
        { q: "Je peux faire modifier ma carte ?", a: "Oui, une modification par mois est comprise : menu, horaires ou photos. Tu nous envoies, on met ton site à jour." },
        { q: "En combien de temps mon site est en ligne ?", a: "7 jours maximum une fois qu'on a ton contenu (menu, photos, horaires, logo)." },
        { q: "Et si je veux arrêter ?", a: "L'abonnement dure 12 mois, ensuite tu peux le résilier chaque mois." },
        { q: "Vous faites que les restaurants ?", a: "On commence par les restaurants. D'autres métiers arrivent bientôt." },
      ],
    },
    contact: {
      title: "On s'occupe du tien ?",
      sub: "Crée ton espace client : tu suis la création de ton site et tu nous envoies ton contenu au même endroit.",
      cta: "Créer mon espace",
      login: "J'ai déjà un compte",
      emailLabel: "Une question ? Écris-nous :",
    },
    footer: {
      account: "Espace client",
      legal: "Mentions légales",
    },
  },
} as const;

/** Lien interne ou externe, avec le préfixe d'URL ajouté aux chemins internes. */
export function href(path: string) {
  return /^https?:\/\//.test(path) ? path : `${basePath}${path}`;
}

/**
 * Destination des boutons « Je veux mon site » de la nav et du pied de page (page mentions légales) :
 * le lien de réservation s'il est rempli, sinon l'inscription à l'espace client.
 */
export const ctaLink = site.links.booking
  ? { href: site.links.booking, target: "_blank", rel: "noopener noreferrer" }
  : { href: href(site.links.signup) };
