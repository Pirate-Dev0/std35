/**
 * Types de domaine de l'Espace Client STD35.
 * Alignés 1-pour-1 sur le schéma Cloudflare D1 (cloudflare/schema.sql).
 */

export type SiteStatus =
  | "contract_signed"
  | "content_pending"
  | "building"
  | "preview_ready"
  | "live";

export type PlanTier = "fondateur" | "standard";

export type DesignStyle = "street" | "nuit" | "clair";

export type BusinessType =
  | "restaurant"
  | "cafe"
  | "boulangerie"
  | "coiffeur"
  | "artisan"
  | "commerce";

export interface ClientProfile {
  id: string;
  email: string;
  ownerName: string;
  businessName: string;
  businessType: BusinessType;
  city: string;
  plan: PlanTier;
  monthlyPriceHt: number;
  designStyle: DesignStyle;
  siteStatus: SiteStatus;
  /** Site coupé parce que l'abonnement est terminé (résilié ou impayé) : il revient en ligne quand le client repaie. */
  siteSuspended: boolean;
  previewUrl: string;
  liveDomain: string;
  domainOwnerVerified: boolean;
  sslActive: boolean;
  previewRevisionsUsed: number;
  previewRevisionsMax: number;
  paymentMethodLabel: string;
  /** Début du premier abonnement (YYYY-MM-DD), vide tant qu'il n'a pas démarré. Plus d'engagement depuis 2026-12. */
  commitmentStartDate: string;
  nextBillingDate: string; // YYYY-MM-DD
  /** État de l'abonnement Stripe (« active », « past_due », « canceled »…), vide tant qu'il n'a pas démarré. */
  subscriptionStatus: string;
  /** Dernier jour payé si une résiliation est programmée (YYYY-MM-DD), vide sinon. */
  cancelAt: string;
  stripePortalUrl: string | null;
  lastUpdatedAt: string;
  /** Mois de création de l'espace, déjà mis en forme (« décembre 2026 »). */
  memberSince: string;
}

export interface OpeningHour {
  day: string;
  closed: boolean;
  lunch: string;
  dinner: string;
}

export interface MenuItem {
  id: string;
  name: string;
  description: string;
  price: string;
}

export interface MenuCategory {
  id: string;
  title: string;
  items: MenuItem[];
}

export interface MediaAsset {
  id: string;
  kind: "logo" | "photo" | "menu_pdf";
  filename: string;
  sizeLabel: string;
  caption: string;
  retouched: boolean;
  uploadedAt: string;
  previewColor: string;
  dataUrl?: string;
}

export interface SiteContent {
  tagline: string;
  shortDescription: string;
  phone: string;
  address: string;
  googleMapsUrl: string;
  bookingUrl: string;
  instagramHandle: string;
  primaryCtaLabel: string;
  hours: OpeningHour[];
  menu: MenuCategory[];
  extraNotes: string;
  submittedAt: string | null;
  lastSavedAt: string;
}

/** « design » : seule catégorie proposée aujourd'hui (le client gère seul carte, horaires, photos, coordonnées).
 *  Les autres restent pour l'historique des anciennes demandes. */
export type ModificationCategory =
  | "design"
  | "menu"
  | "horaires"
  | "photos"
  | "coordonnees"
  | "retouche_apercu";

export type ModificationStatus = "pending" | "in_progress" | "done";

export interface ModificationRequest {
  id: string;
  billingMonth: string; // YYYY-MM
  /** Jour d'envoi (AAAA-MM-JJ, heure locale) : sert au quota de 3 demandes par jour. */
  day?: string;
  category: ModificationCategory;
  title: string;
  details: string;
  status: ModificationStatus;
  countsTowardQuota: boolean;
  turnaroundMinutes: number | null;
  attachments: string[];
  adminNote: string | null;
  createdAt: string;
  completedAt: string | null;
}

export interface InvoiceRecord {
  id: string;
  number: string;
  periodLabel: string;
  issuedAt: string;
  amountHt: number;
  status: "paid" | "open" | "failed";
  pdfUrl: string | null;
}

export interface ActivityItem {
  id: string;
  kind: "site" | "content" | "modification" | "billing";
  title: string;
  description: string;
  timestamp: string;
}

export interface DashboardState {
  client: ClientProfile;
  content: SiteContent;
  media: MediaAsset[];
  modifications: ModificationRequest[];
  invoices: InvoiceRecord[];
  activity: ActivityItem[];
}
