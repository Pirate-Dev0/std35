import type { DashboardState } from "./types";

/**
 * Mois de facturation courant utilisé pour le compteur de modification (1/mois).
 */
export const CURRENT_BILLING_MONTH = "2026-12";

/** Demandes de modification (design / code) comprises : 3 par jour, remises à zéro chaque nuit à minuit. */
export const DAILY_MODIFICATION_LIMIT = 3;

/** Jour courant au format AAAA-MM-JJ, à l'heure locale du navigateur. */
export function todayKey(date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/**
 * Jeu de données réaliste d'un premier client fondateur STD35.
 * Utilisé en mode autonome tant que NEXT_PUBLIC_DASHBOARD_API_URL (Cloudflare Worker) n'est pas configuré.
 */
export const INITIAL_DASHBOARD_STATE: DashboardState = {
  client: {
    id: "cli_smash_braise_01",
    email: "karim@smash-et-braise.fr",
    ownerName: "Karim Benali",
    businessName: "Smash & Braise",
    businessType: "restaurant",
    city: "Lyon 3e",
    plan: "fondateur",
    monthlyPriceHt: 35,
    designStyle: "street",
    siteStatus: "live",
    previewUrl: "https://apercu-smash-braise.std35.com",
    liveDomain: "smash-et-braise.fr",
    domainOwnerVerified: true,
    sslActive: true,
    previewRevisionsUsed: 1,
    previewRevisionsMax: 2,
    paymentMethodLabel: "Prélèvement SEPA · FR76 •••• 4821",
    commitmentStartDate: "2026-10-01",
    commitmentMonths: 12,
    monthsCompleted: 3,
    nextBillingDate: "2027-01-01",
    stripePortalUrl: null,
    lastUpdatedAt: "2026-11-28T16:40:00Z",
  },
  content: {
    tagline: "Smash burgers maison & frites fraîches au cœur de Lyon 3e.",
    shortDescription:
      "Steaks hachés du matin, pain potato bun boulanger et sauces préparées sur place chaque midi et chaque soir. Sur place, à emporter ou en commande rapide.",
    phone: "04 72 18 45 90",
    address: "42 cours Gambetta, 69003 Lyon",
    googleMapsUrl: "https://maps.google.com/?q=42+cours+Gambetta+69003+Lyon",
    bookingUrl: "tel:+33472184590",
    instagramHandle: "@smashetbraise.lyon",
    primaryCtaLabel: "Appeler pour commander",
    hours: [
      { day: "Lundi", closed: true, lunch: "", dinner: "" },
      { day: "Mardi", closed: false, lunch: "11:45 – 14:30", dinner: "18:30 – 22:30" },
      { day: "Mercredi", closed: false, lunch: "11:45 – 14:30", dinner: "18:30 – 22:30" },
      { day: "Jeudi", closed: false, lunch: "11:45 – 14:30", dinner: "18:30 – 22:30" },
      { day: "Vendredi", closed: false, lunch: "11:45 – 14:30", dinner: "18:30 – 23:30" },
      { day: "Samedi", closed: false, lunch: "12:00 – 15:00", dinner: "18:30 – 23:30" },
      { day: "Dimanche", closed: false, lunch: "", dinner: "18:30 – 22:30" },
    ],
    menu: [
      {
        id: "cat_burgers",
        title: "Smash Burgers",
        items: [
          {
            id: "item_1",
            name: "Le Classique Double",
            description: "Double steak smashé, cheddar affiné, pickles maison, oignons confits, sauce braise.",
            price: "11,50 €",
          },
          {
            id: "item_2",
            name: "Le Truffe & Comté",
            description: "Double steak, comté 18 mois, mayonnaise à la truffe noire, roquette fraîche.",
            price: "13,90 €",
          },
          {
            id: "item_3",
            name: "Le Crispy Chicken",
            description: "Poulet mariné pané minute, coleslaw croquant, sauce miel-moutarde.",
            price: "11,90 €",
          },
        ],
      },
      {
        id: "cat_sides",
        title: "Accompagnements & Boissons",
        items: [
          {
            id: "item_4",
            name: "Frites fraîches maison",
            description: "Pommes de terre Bintje double cuisson, sel fumé.",
            price: "3,90 €",
          },
          {
            id: "item_5",
            name: "Menu Complet",
            description: "Un burger au choix + frites fraîches + boisson 33 cl.",
            price: "+ 4,50 €",
          },
        ],
      },
    ],
    extraNotes:
      "Bien mettre en avant le bouton Appeler sur mobile et notre note Google 4,8/5.",
    submittedAt: "2026-09-25T14:20:00Z",
    lastSavedAt: "2026-11-28T16:40:00Z",
  },
  media: [
    {
      id: "med_logo",
      kind: "logo",
      filename: "logo-smash-et-braise.svg",
      sizeLabel: "42 Ko",
      caption: "Logo principal (fond transparent)",
      retouched: true,
      uploadedAt: "25 sept. 2026",
      previewColor: "#171717",
    },
    {
      id: "med_1",
      kind: "photo",
      filename: "double-smash-hero.jpg",
      sizeLabel: "2,4 Mo",
      caption: "Le Classique Double — photo comptoir",
      retouched: true,
      uploadedAt: "25 sept. 2026",
      previewColor: "#f59e0b",
    },
    {
      id: "med_2",
      kind: "photo",
      filename: "truffe-comte-burger.jpg",
      sizeLabel: "1,9 Mo",
      caption: "Le Truffe & Comté — détouré pour la carte",
      retouched: true,
      uploadedAt: "14 nov. 2026",
      previewColor: "#d97706",
    },
    {
      id: "med_3",
      kind: "photo",
      filename: "devanture-cours-gambetta.jpg",
      sizeLabel: "3,1 Mo",
      caption: "Devanture du restaurant, soir",
      retouched: true,
      uploadedAt: "25 sept. 2026",
      previewColor: "#2563eb",
    },
    {
      id: "med_4",
      kind: "menu_pdf",
      filename: "carte-hiver-2026.pdf",
      sizeLabel: "890 Ko",
      caption: "Carte complète imprimée",
      retouched: false,
      uploadedAt: "14 nov. 2026",
      previewColor: "#10b981",
    },
  ],
  modifications: [
    {
      id: "mod_nov_01",
      billingMonth: "2026-11",
      category: "menu",
      title: "Ajout du burger Truffe & Comté + photo",
      details:
        "Ajouter le nouveau burger d'hiver « Le Truffe & Comté » à 13,90 € en deuxième position de la carte, avec la photo jointe.",
      status: "done",
      countsTowardQuota: true,
      turnaroundMinutes: 14,
      attachments: ["truffe-comte-burger.jpg"],
      adminNote: "Photo détourée et ajoutée sur la carte mobile et ordinateur.",
      createdAt: "14 nov. 2026 · 10:15",
      completedAt: "14 nov. 2026 · 10:29",
    },
    {
      id: "mod_oct_01",
      billingMonth: "2026-10",
      category: "horaires",
      title: "Ouverture jusqu'à 23h30 vendredi et samedi",
      details:
        "Passer la fermeture du vendredi et du samedi soir de 22h30 à 23h30 sur le site et dans le pied de page.",
      status: "done",
      countsTowardQuota: true,
      turnaroundMinutes: 9,
      attachments: [],
      adminNote: "Horaires mis à jour et vérifiés sur mobile.",
      createdAt: "18 oct. 2026 · 15:02",
      completedAt: "18 oct. 2026 · 15:11",
    },
    {
      id: "mod_sep_01",
      billingMonth: "2026-09",
      category: "retouche_apercu",
      title: "Retouche aperçu #1 — agrandir le bouton Appeler",
      details:
        "Rendre le bouton d'appel plus visible tout en haut sur iPhone et inverser l'ordre des deux photos de la galerie.",
      status: "done",
      countsTowardQuota: false,
      turnaroundMinutes: 18,
      attachments: [],
      adminNote: "Retouche incluse avant mise en ligne (1/2 utilisée).",
      createdAt: "28 sept. 2026 · 17:40",
      completedAt: "28 sept. 2026 · 17:58",
    },
  ],
  invoices: [
    {
      id: "inv_2026_12",
      number: "STD35-2026-0042",
      periodLabel: "Décembre 2026 · Abonnement mensuel",
      issuedAt: "1 déc. 2026",
      amountHt: 35,
      status: "paid",
      pdfUrl: null,
    },
    {
      id: "inv_2026_11",
      number: "STD35-2026-0029",
      periodLabel: "Novembre 2026 · Abonnement mensuel",
      issuedAt: "1 nov. 2026",
      amountHt: 35,
      status: "paid",
      pdfUrl: null,
    },
    {
      id: "inv_2026_10",
      number: "STD35-2026-0014",
      periodLabel: "Octobre 2026 · Abonnement mensuel",
      issuedAt: "1 oct. 2026",
      amountHt: 35,
      status: "paid",
      pdfUrl: null,
    },
  ],
  activity: [
    {
      id: "act_1",
      kind: "billing",
      title: "Facture de décembre réglée",
      description: "Prélèvement SEPA de 35,00 € HT confirmé · Mois 3 / 12.",
      timestamp: "1 déc. 2026",
    },
    {
      id: "act_2",
      kind: "modification",
      title: "Modification publiée en 14 min",
      description: "Ajout du burger Truffe & Comté avec détourage photo inclus.",
      timestamp: "14 nov. 2026",
    },
    {
      id: "act_3",
      kind: "site",
      title: "Site mis en ligne sur smash-et-braise.fr",
      description: "Domaine enregistré à votre nom, HTTPS actif et checklist qualité validée.",
      timestamp: "30 sept. 2026",
    },
  ],
};
