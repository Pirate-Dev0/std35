/**
 * Contenu de la landing STD35.
 * Tout le texte et les liens sont ici : les composants ne contiennent pas de copie en dur.
 * Offre de référence : README (35 € HT/mois, création offerte, carte/horaires/photos modifiés
 * par le client depuis son espace, 3 demandes de modification par jour,
 * en ligne en 7 jours maximum, engagement 12 mois puis résiliable chaque mois).
 */

/** Préfixe d'URL (GitHub Pages sert le site sous /std35/). Vide sur Cloudflare et en local. */
export const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

/** Un avis client affiché dans la section « Avis » de la landing. */
export type Review = {
  /** Le texte de l'avis, tel que le client l'a écrit. */
  quote: string;
  /** Prénom (et initiale du nom) de la personne. */
  name: string;
  /** Son rôle : « Gérante », « Chef et patron »… */
  role: string;
  /** Nom du restaurant. */
  resto: string;
  /** Ville du restaurant. */
  city: string;
  /** Note sur 5 (entier). Laisser vide pour ne pas afficher d'étoiles. */
  rating?: 1 | 2 | 3 | 4 | 5;
  /** Photo (portrait ou devanture), carrée, dans public/lp/avis/ : « avis/nom.jpg ». Optionnelle. */
  photo?: string;
  /** Adresse du site qu'on a fait pour lui : affiche un lien « Voir son site ». Optionnelle. */
  url?: string;
};

export const site = {
  /** Nom provisoire : à changer ici quand le nom définitif est choisi. */
  name: "STD35",
  title: "STD35 — Le site de ton resto pour 35 € HT par mois",
  description:
    "On crée le site de ton restaurant gratuitement. Un seul abonnement à 35 € HT par mois : hébergement, nom de domaine et modifications compris.",

  links: {
    /**
     * Espace client (dashboard) : création de compte (Google ou email + mot de passe) et connexion.
     * Chemins internes à l'app ou adresses complètes si le dashboard est servi ailleurs.
     */
    signup: "/dashboard/inscription",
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
      { href: "#faq", label: "Questions" },
    ],
    hero: {
      kick: "Ton site",
      wordLabel: "STD35, le site de ton restaurant",
      punch: ["Tu cuisines.", "On gère ton site."],
      sticker: ["35\u00a0€", "HT/mois"],
      sub: "Création offerte. Hébergement, nom de domaine et 3 demandes de modification par jour compris.",
      cta: "Je veux mon site",
    },
    steps: {
      title: "En ligne en 7 jours",
      sub: "Tu n'as rien à installer ni à apprendre. Tu nous donnes ton contenu, on fait le reste.",
      items: [
        { when: "Jour 1", title: "On s'appelle", text: "Ta carte, tes photos, tes horaires et l'ambiance que tu veux. Un appel suffit." },
        { when: "Jours 2 à 6", title: "On construit ton site", text: "À ton image, pensé d'abord pour le téléphone. On améliore tes vraies photos, jamais de faux plats." },
        { when: "Jour 7", title: "Il est en ligne", text: "Sur ton nom de domaine, avec ta carte, tes horaires et un bouton pour appeler ou réserver." },
        { when: "Ensuite", title: "Tu gardes la main", text: "Nouveau plat, horaires d'été, photos : tu changes tout toi-même depuis ton espace. Pour le reste, on s'en occupe." },
      ],
    },
    pricing: {
      title: "Un seul prix, tout compris",
      sub: "Pas de devis, pas de frais de création, pas de supplément pour l'hébergement.",
      cardTitle: "L'abonnement",
      items: [
        { label: "Création du site sur mesure", value: "offerte" },
        { label: "Ta carte en ligne, lisible sur téléphone", value: "inclus" },
        { label: "Bouton appeler ou réserver, adresse et horaires", value: "inclus" },
        { label: "Nom de domaine à ton nom", value: "inclus" },
        { label: "Visible sur Google", value: "inclus" },
        { label: "Hébergement et HTTPS", value: "inclus" },
        { label: "3\u00a0demandes de modification par jour", value: "inclus" },
      ],
      total: "Total",
      price: "35\u00a0€",
      per: "HT/mois",
      note: "Engagement 12 mois, puis résiliable chaque mois.",
      cta: "Je veux mon site",
      launch: {
        title: "Offre de lancement",
        text: "Pour les 10 premiers restaurants : 35\u00a0€ HT/mois bloqué à vie, et rien à payer tant que ton site n'est pas en ligne et validé.",
      },
    },
    reviews: {
      navLabel: "Avis",
      title: "Ce qu'en disent les restos",
      sub: "Ils ont confié leur site à STD35.",
      /** Lien vers les avis Google ou autre page publique d'avis. Laisser vide pour le masquer. */
      allLink: "",
      allLabel: "Voir tous les avis",
      siteLabel: "Voir son site",
      /**
       * La section (et son lien dans le menu) n'apparaît que s'il y a au moins un avis.
       * Le premier est mis en avant en grand. 3 ou 4 au total, c'est l'idéal.
       */
      items: [] as Review[],
    },
    faq: {
      title: "Questions",
      items: [
        { q: "Pourquoi la création est offerte ?", a: "Parce que tu prends un abonnement de 12 mois qui couvre le site, l'hébergement, le nom de domaine et les modifications. Pas de gros chèque au départ." },
        { q: "Je peux modifier ma carte ?", a: "Oui, toi-même et quand tu veux : menu, horaires, photos et coordonnées se changent depuis ton espace client. Pour une retouche du design ou du site, tu nous envoies une demande (jusqu'à 3 par jour)." },
        { q: "En combien de temps mon site est en ligne ?", a: "7 jours maximum une fois qu'on a ton contenu (menu, photos, horaires, logo)." },
        { q: "Le nom de domaine est à qui ?", a: "À toi : il est enregistré à ton nom." },
        { q: "Qu'est-ce qui n'est pas compris ?", a: "La refonte complète du site, la rédaction de longs textes, le shooting photo et la création de logo." },
        { q: "Et si je veux arrêter ?", a: "L'abonnement dure 12 mois, ensuite tu peux le résilier chaque mois." },
        { q: "Vous faites que les restaurants ?", a: "On commence par les restaurants. D'autres métiers arrivent bientôt." },
      ],
    },
    contact: {
      title: "On s'occupe du tien ?",
      sub: "Crée ton espace client : tu suis la création de ton site et tu nous envoies ton contenu au même endroit.",
      cta: "Je veux mon site",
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
