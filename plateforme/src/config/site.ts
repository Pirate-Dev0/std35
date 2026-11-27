/**
 * Contenu de la landing STD35.
 * Tout le texte et les liens sont ici : les composants ne contiennent pas de copie en dur.
 */

export const site = {
  /** Nom provisoire : à changer ici quand le nom définitif est choisi. */
  name: "STD35",
  title: "STD35 — Votre site pro pour 35 € par mois",
  description:
    "On crée le site de votre commerce gratuitement. Un seul abonnement à 35 € HT par mois : hébergement, nom de domaine et mises à jour compris.",

  links: {
    /**
     * Lien de prise de rendez-vous (Cal.com par exemple). Décision encore ouverte.
     * Les trois boutons (« Je veux mon site » ×2, « Réserver un appel ») y mènent dès qu'il est rempli.
     */
    booking: "",
    /** Laisser vide pour masquer le lien Instagram du pied de page (page mentions légales). */
    instagram: "",
  },

  hero: {
    badge: "Création offerte pour les commerces.",
    badgeLink: "Voir l'offre",
    title: "Votre site pro, en ligne pour",
    titleAccent: "35 € par mois.",
    status: "En ligne en 7 jours maximum",
    lead: "On crée le site de votre commerce",
    leadAccent: "gratuitement",
    typedPrefix: "Un seul abonnement, et on s'occupe de",
    /** Défile dans la machine à écrire, à la suite de « on s'occupe de ». */
    typed: [
      "l'hébergement",
      "votre nom de domaine",
      "vos mises à jour",
      "votre visibilité sur Google",
      "tout",
    ],
    /** Version lue par les lecteurs d'écran à la place de l'animation. */
    typedSr:
      "Un seul abonnement, et on s'occupe de tout : hébergement, nom de domaine, mises à jour et visibilité sur Google.",
    cta: "Je veux mon site",
    ctaSecondary: "Réserver un appel",
  },
} as const;

/** Destination des boutons d'action : le lien de réservation, sinon rien (`#`) tant qu'il n'est pas choisi. */
export const ctaLink = site.links.booking
  ? { href: site.links.booking, target: "_blank", rel: "noopener noreferrer" }
  : { href: "#" };
