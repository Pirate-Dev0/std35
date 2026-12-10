/**
 * Conditions générales de vente de STD35, affichées sur /cgv.
 * Source : le doc « CGV STD35 » (Claude). Toute modification se fait dans les deux.
 *
 * Mise en forme du texte :
 * - **gras**
 * - [[texte]] = passage encore à compléter (affiché en orange sur la page tant qu'il reste là).
 * L'article 1 (qui vend) est rempli depuis src/config/legal.ts.
 */

export type CgvBlock =
  | string
  | { list: "bullets" | "numbers"; items: string[] };

export interface CgvArticle {
  id: string;
  title: string;
  blocks: CgvBlock[];
}

export const cgv = {
  /** Change à chaque nouvelle version : elle est enregistrée avec l'acceptation du client (Stripe). */
  version: "2026-12-10",
  versionLabel: "10 décembre 2026",

  articles: [
    {
      id: "objet",
      title: "Article 2 — À quoi servent ces CGV",
      blocks: [
        "Les présentes conditions générales de vente (CGV) encadrent l'abonnement au service STD35 souscrit en ligne par toute personne, professionnelle ou particulière (ci-après « le Client »). Elles s'appliquent à toute souscription et prévalent sur tout autre document du Client.",
        "Lorsqu'une clause ne vise que les clients particuliers (consommateurs au sens du Code de la consommation), elle le précise. Les autres clauses s'appliquent à tous les clients.",
      ],
    },
    {
      id: "service",
      title: "Article 3 — Le service",
      blocks: [
        "L'abonnement STD35 comprend :",
        {
          list: "numbers",
          items: [
            "**La création d'un site vitrine** pour l'activité du Client, incluse dans l'abonnement sans frais supplémentaires.",
            "**L'hébergement et la mise en ligne** du site pendant toute la durée de l'abonnement.",
            "**La maintenance technique** du site (mises à jour, sécurité, correction des dysfonctionnements).",
            "**Un espace client** depuis lequel le Client modifie lui-même les contenus courants de son site : carte ou menu, horaires, photos, coordonnées.",
            "**Des demandes de modification** du design ou du code du site, dans la limite de trois (3) demandes par jour. STD35 traite chaque demande dans un délai raisonnable et peut refuser une demande qui sortirait du cadre d'un site vitrine (boutique en ligne, application, développement spécifique lourd…).",
          ],
        },
        "Le site est mis en ligne sur un nom de domaine enregistré au nom du Client, inclus dans l'abonnement.",
      ],
    },
    {
      id: "prix",
      title: "Article 4 — Prix",
      blocks: [
        "L'abonnement coûte **35 € par mois**. TVA non applicable, article 293 B du CGI : le prix indiqué est le prix total payé par le Client.",
        "STD35 peut modifier le prix en prévenant le Client par e-mail au moins un (1) mois à l'avance ; le Client qui refuse le nouveau prix peut résilier sans frais avant son entrée en vigueur.",
        "**Clients fondateurs :** le prix accordé aux clients fondateurs (offre de lancement réservée aux premiers clients) est bloqué tant que leur abonnement court sans interruption. Il ne peut pas être augmenté. Si l'abonnement prend fin puis reprend, le prix public en vigueur à la reprise s'applique.",
      ],
    },
    {
      id: "souscription",
      title: "Article 5 — Souscription",
      blocks: [
        "La souscription se fait en ligne depuis l'espace client. Le Client choisit son moyen de paiement puis coche la case « J'accepte les CGV ». Sans cette case cochée, la souscription n'est pas possible.",
        "Le contrat est conclu au moment où le premier paiement est accepté. STD35 envoie alors une confirmation par e-mail. Les CGV acceptées restent consultables à tout moment sur std35.com/cgv.",
      ],
    },
    {
      id: "duree",
      title: "Article 6 — Durée, sans engagement",
      blocks: [
        "L'abonnement est souscrit **sans engagement de durée**. Il se renouvelle automatiquement de mois en mois tant que le Client ne le résilie pas.",
        "Le site reste en ligne tant que le Client paie son abonnement.",
      ],
    },
    {
      id: "resiliation",
      title: "Article 7 — Résiliation",
      blocks: [
        "**Par le Client.** Le Client peut résilier à tout moment, sans frais, depuis le bouton « Résilier » de son espace client, toujours accessible. La résiliation prend effet à la fin du mois d'abonnement en cours : aucune nouvelle mensualité n'est prélevée et le site reste en ligne jusqu'à cette date.",
        "**Par STD35.** STD35 peut résilier l'abonnement en cas de manquement grave du Client (contenus illicites, impayé persistant au sens de l'article 9…), après une mise en demeure par e-mail restée sans effet pendant quinze (15) jours.",
        "**Fin de l'abonnement.** À la date de fin, le site est mis hors ligne. Le Client peut le remettre en ligne tel quel en reprenant l'abonnement depuis son espace client dans les quatorze (14) jours (voir article 12). Le code, le design et l'hébergement du site ne sont pas remis au Client (voir article 12).",
      ],
    },
    {
      id: "paiement",
      title: "Article 8 — Paiement",
      blocks: [
        "Le paiement est mensuel et automatique, à la date anniversaire de la souscription, par carte bancaire ou par prélèvement SEPA. Les paiements sont traités par Stripe ; STD35 n'a jamais accès aux numéros complets de carte ou de compte.",
        "En souscrivant, le Client autorise STD35 à débiter chaque mois le moyen de paiement enregistré. Il peut le changer depuis son espace client.",
      ],
    },
    {
      id: "impayes",
      title: "Article 9 — Retard de paiement et impayés",
      blocks: [
        "En cas d'échec d'un paiement, le Client est prévenu par e-mail et le paiement est retenté automatiquement les jours suivants.",
        "Si l'échéance n'est toujours pas réglée **quatorze (14) jours** après sa date, l'abonnement prend fin et le site est mis hors ligne. Le Client peut le remettre en ligne tel quel en reprenant l'abonnement depuis son espace client dans les quatorze (14) jours (voir article 12).",
        "**Clients professionnels :** tout retard entraîne de plein droit des pénalités égales à trois fois le taux d'intérêt légal et une indemnité forfaitaire pour frais de recouvrement de 40 € (article L441-10 du Code de commerce).",
      ],
    },
    {
      id: "retractation",
      title: "Article 10 — Droit de rétractation (clients particuliers)",
      blocks: [
        "Le Client particulier dispose de **14 jours** à compter de la souscription pour se rétracter, sans avoir à se justifier. Il lui suffit d'envoyer une déclaration claire à contact@std35.com, ou d'utiliser le formulaire en annexe.",
        "En cochant la case de souscription, le Client demande expressément que la création de son site commence avant la fin de ce délai. S'il se rétracte ensuite, il paie seulement la part du service fournie jusqu'à sa rétractation, calculée au prorata du prix mensuel. Le reste lui est remboursé sous 14 jours, avec le même moyen de paiement.",
        "Ce droit de rétractation ne s'applique pas aux clients professionnels.",
      ],
    },
    {
      id: "obligations",
      title: "Article 11 — Engagements du Client",
      blocks: [
        "Le Client s'engage à :",
        {
          list: "bullets",
          items: [
            "fournir des informations exactes sur lui et son activité ;",
            "ne publier sur son site que des contenus licites, dont il détient les droits (textes, photos, logos, marques) ;",
            "garder ses identifiants de connexion confidentiels.",
          ],
        },
        "Le Client est seul responsable des contenus qu'il ajoute ou fait ajouter à son site. STD35 peut retirer sans délai tout contenu manifestement illicite.",
      ],
    },
    {
      id: "propriete",
      title: "Article 12 — Propriété",
      blocks: [
        "**Ce qui appartient à STD35.** Le code, le design, les modèles et les outils utilisés pour créer et faire fonctionner le site restent la propriété de STD35. Pendant l'abonnement, le Client bénéficie d'un droit d'utilisation du site pour son activité. Ce droit prend fin avec l'abonnement, et rien de ce qui précède n'est remis au Client.",
        "**Ce qui appartient au Client.** Le Client reste propriétaire de ses propres contenus (textes, photos, logo, carte). Après la fin de l'abonnement, STD35 les conserve pendant quatorze (14) jours pour que le Client puisse remettre son site en ligne en reprenant l'abonnement, puis les supprime. Pendant ce délai, le Client peut en demander une copie à contact@std35.com.",
        "**Nom de domaine.** Le nom de domaine du site est enregistré au nom du Client et lui appartient. Pendant l'abonnement, STD35 en paie le renouvellement. Après la fin de l'abonnement, le Client le garde : STD35 lui remet sur simple demande à contact@std35.com le code de transfert, pour qu'il le gère lui-même ou le confie à un autre prestataire. À défaut de transfert, STD35 n'est plus tenu de le renouveler.",
      ],
    },
    {
      id: "responsabilite",
      title: "Article 13 — Disponibilité et responsabilité",
      blocks: [
        "STD35 fait ses meilleurs efforts pour que le site reste accessible en permanence, mais ne peut garantir une disponibilité sans interruption (maintenance, panne de l'hébergeur, cas de force majeure). Le site est hébergé par Cloudflare.",
        "**Clients professionnels :** la responsabilité de STD35 est limitée aux dommages directs et plafonnée au montant payé par le Client au cours des douze (12) derniers mois. STD35 ne répond pas des pertes de chiffre d'affaires ou de clientèle.",
      ],
    },
    {
      id: "donnees",
      title: "Article 14 — Données personnelles",
      blocks: [
        "STD35 traite les données du Client pour gérer son abonnement et son site. Le détail de ces traitements et des droits du Client figure dans la section « Données personnelles » des mentions légales, sur std35.com/mentions-legales.",
      ],
    },
    {
      id: "modification",
      title: "Article 15 — Modification des CGV",
      blocks: [
        "STD35 peut modifier les présentes CGV. Le Client en est informé par e-mail au moins un (1) mois avant leur entrée en vigueur. Le Client qui les refuse peut résilier sans frais avant leur entrée en vigueur.",
      ],
    },
    {
      id: "mediation",
      title: "Article 16 — Médiation (clients particuliers)",
      blocks: [
        "En cas de litige, le Client particulier contacte d'abord STD35 à contact@std35.com. À défaut d'accord, il peut saisir gratuitement le médiateur de la consommation : [[nom, adresse et site du médiateur]].",
      ],
    },
    {
      id: "droit",
      title: "Article 17 — Droit applicable et litiges",
      blocks: [
        "Les présentes CGV sont soumises au droit français. Pour les clients professionnels, tout litige relève des tribunaux du ressort du siège de STD35. Les clients particuliers peuvent saisir la juridiction de leur domicile ou celle du lieu de leur choix prévue par la loi.",
      ],
    },
    {
      id: "formulaire",
      title: "Annexe — Formulaire de rétractation",
      blocks: [
        "_À compléter et renvoyer uniquement si vous souhaitez vous rétracter._",
        "À l'attention de STD35, contact@std35.com :",
        "Je vous notifie par la présente ma rétractation du contrat portant sur l'abonnement STD35.",
        {
          list: "bullets",
          items: [
            "Souscrit le : …",
            "Nom du client : …",
            "Adresse du client : …",
            "Date : …",
            "Signature (seulement si le formulaire est envoyé sur papier) : …",
          ],
        },
      ],
    },
  ] satisfies CgvArticle[],
};
