/**
 * Contenu de la landing STD35.
 * Tout le texte et les liens sont ici : les composants ne contiennent pas de copie en dur.
 * Offre de référence : README (35 € HT/mois, création offerte, carte/horaires/photos modifiés
 * par le client depuis son espace, 3 demandes de modification par jour,
 * en ligne en 7 jours maximum, sans engagement : site hors ligne tant que l'abonnement n'est pas payé).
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
  /** Adresse du site en ligne : sert au sitemap, au robots.txt, aux liens canoniques et aux données structurées. */
  url: "https://std35.com",
  /** Titre et description lus par Google et les IA : garder « site internet » et « restaurant » dedans. */
  title: "STD35 — Site internet pour restaurant à 35 € HT/mois, création offerte",
  description:
    "Le site internet de votre restaurant créé gratuitement, puis 35 € HT par mois tout compris : hébergement, nom de domaine, carte en ligne et modifications. En ligne en 7 jours, sans engagement.",

  links: {
    /**
     * Espace client (dashboard) : création de compte (Google ou email + mot de passe) et connexion.
     * Chemins internes à l'app ou adresses complètes si le dashboard est servi ailleurs.
     */
    signup: "/dashboard/inscription",
    login: "/dashboard/connexion",
    /** Lien de prise de rendez-vous (Cal.com par exemple). Décision encore ouverte. */
    booking: "",
    /**
     * Laisser vide pour masquer le lien Instagram du pied de page.
     * Repris aussi dans les données structurées (sameAs) pour que Google relie le compte à la marque.
     */
    instagram: "https://www.instagram.com/std3_5/",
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
      /** Page à part (pas une section de la landing). */
      { href: "/blog", label: "Blog" },
    ],
    hero: {
      kick: "Votre site",
      /** Texte du titre principal (h1) lu par Google et les lecteurs d'écran, à la place du mot qui défile. */
      wordLabel: "STD35 : création de site internet pour restaurant, 35 € HT par mois",
      punch: ["Vous cuisinez.", "On gère votre site."],
      sticker: ["35\u00a0€", "HT/mois"],
      sub: "Création offerte. Hébergement, nom de domaine et 3 demandes de modification par jour compris.",
      cta: "Je veux mon site",
    },
    steps: {
      title: "En ligne en 7 jours",
      sub: "Vous n'avez rien à installer ni à apprendre. Vous nous donnez votre contenu, on fait le reste.",
      items: [
        { when: "Jour 1", title: "On s'appelle", text: "Votre carte, vos photos, vos horaires et l'ambiance que vous voulez. Un appel suffit." },
        { when: "Jours 2 à 6", title: "On construit votre site", text: "À votre image, pensé d'abord pour le téléphone. On améliore vos vraies photos, jamais de faux plats." },
        { when: "Jour 7", title: "Il est en ligne", text: "Sur votre nom de domaine, avec votre carte, vos horaires et un bouton pour appeler ou réserver." },
        { when: "Ensuite", title: "Vous gardez la main", text: "Nouveau plat, horaires d'été, photos : vous changez tout vous-même depuis votre espace. Pour le reste, on s'en occupe." },
      ],
    },
    pricing: {
      title: "Un seul prix, tout compris",
      sub: "Pas de devis, pas de frais de création, pas de supplément pour l'hébergement.",
      cardTitle: "L'abonnement",
      items: [
        { label: "Création du site sur mesure", value: "offerte" },
        { label: "Votre carte en ligne, lisible sur téléphone", value: "inclus" },
        { label: "Bouton appeler ou réserver, adresse et horaires", value: "inclus" },
        { label: "Nom de domaine à votre nom", value: "inclus" },
        { label: "Visible sur Google", value: "inclus" },
        { label: "Hébergement et HTTPS", value: "inclus" },
        { label: "3\u00a0demandes de modification par jour", value: "inclus" },
      ],
      total: "Total",
      price: "35\u00a0€",
      per: "HT/mois",
      note: "Sans engagement, résiliable à tout moment.",
      cta: "Je veux mon site",
      launch: {
        title: "Offre de lancement",
        text: "Pour les 10 premiers restaurants : 35\u00a0€ HT/mois bloqué à vie, et rien à payer tant que votre site n'est pas en ligne et validé.",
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
        { q: "Pourquoi la création est offerte ?", a: "Parce que l'abonnement mensuel couvre le site, l'hébergement, le nom de domaine et les modifications. Pas de gros chèque au départ, et vous ne payez rien tant que votre site n'est pas en ligne." },
        { q: "Je peux modifier ma carte ?", a: "Oui, vous-même et quand vous voulez : menu, horaires, photos et coordonnées se changent depuis votre espace client. Pour une retouche du design ou du site, vous nous envoyez une demande (jusqu'à 3 par jour)." },
        { q: "En combien de temps mon site est en ligne ?", a: "7 jours maximum une fois qu'on a votre contenu (menu, photos, horaires, logo)." },
        { q: "Le nom de domaine est à qui ?", a: "À vous : il est enregistré à votre nom." },
        { q: "Qu'est-ce qui n'est pas compris ?", a: "La refonte complète du site, la rédaction de longs textes, le shooting photo et la création de logo." },
        { q: "Et si je veux arrêter ?", a: "Vous résiliez quand vous voulez, sans engagement : l'arrêt prend effet à la fin du mois payé et votre site passe hors ligne. Vos contenus sont gardés 14 jours : reprenez l'abonnement dans ce délai et il revient en ligne tel quel." },
        { q: "Vous ne faites que les restaurants ?", a: "On commence par les restaurants. D'autres métiers arrivent bientôt." },
      ],
    },
    contact: {
      title: "On s'occupe du vôtre ?",
      sub: "Créez votre espace client : vous suivez la création de votre site et vous nous envoyez votre contenu au même endroit.",
      cta: "Je veux mon site",
      login: "J'ai déjà un compte",
      emailLabel: "Une question ? Écrivez-nous :",
    },
    footer: {
      account: "Espace client",
      cgv: "CGV",
      legal: "Mentions légales",
    },
  },

  /**
   * Mesure des pubs (pixel TikTok). Laisser l'ID vide pour tout couper : ni pixel, ni bandeau cookies.
   * L'ID se trouve dans TikTok Ads Manager → Outils → Événements → Web → ton pixel (ex. « CABCD1234EFGH5678 »).
   * Le pixel ne se charge qu'après « Accepter » sur le bandeau (règle CNIL), jamais dans /admin.
   */
  tracking: {
    tiktokPixelId: "",
  },

  /** Bandeau cookies (affiché seulement si un pixel est configuré ci-dessus). */
  cookies: {
    title: "Cookies",
    text: "Avec votre accord, on utilise le pixel TikTok pour mesurer l'efficacité de nos publicités (visites et inscriptions venant de TikTok). Rien n'est déposé si vous refusez.",
    accept: "Accepter",
    refuse: "Refuser",
    more: "En savoir plus",
    /** Lien du pied de page pour changer d'avis. */
    manage: "Cookies",
  },

  /** Textes du blog (/blog). Les articles eux-mêmes sont dans content/blog/. */
  blog: {
    title: "Le blog",
    /** <title> et description de la page /blog. */
    seoTitle: "Blog STD35 : site internet pour restaurants et commerces",
    seoDescription:
      "Prix, carte en ligne, Google, commandes : des réponses claires aux questions que se posent les restaurateurs et les commerçants sur leur site internet.",
    sub: "Des réponses claires aux questions que se posent les restaurateurs et les commerçants sur leur site internet.",
    empty: "Les premiers articles arrivent très bientôt.",
    author: "L'équipe STD35",
    toc: "Dans cet article",
    related: "À lire aussi",
    readMore: "Lire l'article",
    minutes: "min de lecture",
    updated: "Mis à jour le",
    /** Encadré de l'offre (fin d'article, et là où l'article met <!-- offre -->). */
    offer: {
      title: "Le site de votre restaurant, création offerte",
      text: "On crée votre site sur mesure en 7 jours, puis un seul abonnement : hébergement, nom de domaine, carte en ligne que vous modifiez vous-même et 3 demandes de modification par jour. Sans engagement.",
      cta: "Je veux mon site",
      more: "Voir ce qui est compris",
    },
    /** Encadré des articles « metiers » : l'offre n'est pas encore ouverte aux autres commerces. */
    waitlist: {
      title: "Bientôt pour votre métier",
      text: "STD35 crée aujourd'hui les sites des restaurants. Coiffeurs, boulangeries, instituts, artisans : on arrive. Laissez votre email, vous serez prévenu en premier.",
      restaurant: "Vous tenez un restaurant ? Voir l'offre",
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
