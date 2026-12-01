/** Types et libellés de l'espace client (miroir de supabase/migrations). */

export type SiteStatus = "attente_contenu" | "en_creation" | "apercu" | "valide" | "en_ligne" | "suspendu";
export type RequestKind = "retouche" | "modification";
export type RequestStatus = "nouvelle" | "en_cours" | "faite";

export type Business = {
  id: string;
  name: string;
  activity: string;
  city: string | null;
  address: string | null;
  phone: string | null;
  current_website: string | null;
};

export type Site = {
  status: SiteStatus;
  style: "street" | "nuit" | "clair" | null;
  preview_url: string | null;
  live_url: string | null;
  domain: string | null;
  founder: boolean;
  admin_note: string | null;
  content_submitted_at: string | null;
  validated_at: string | null;
  launched_at: string | null;
};

export type SiteContent = {
  description: string | null;
  hours: Record<string, string>;
  menu: string | null;
  links: Record<string, string>;
  style_wish: "street" | "nuit" | "clair" | "conseil" | null;
  colors: string | null;
  notes: string | null;
  logo_path: string | null;
  photo_paths: string[];
  menu_paths: string[];
  updated_at?: string;
};

export type ChangeRequest = {
  id: string;
  kind: RequestKind;
  message: string;
  status: RequestStatus;
  created_at: string;
  done_at: string | null;
};

export type Subscription = {
  status: string | null;
  current_period_end: string | null;
  commitment_end: string | null;
};

export const ACTIVITIES: { value: string; label: string }[] = [
  { value: "restaurant", label: "Restaurant, fast-food" },
  { value: "cafe_bar", label: "Café, bar" },
  { value: "boulangerie", label: "Boulangerie, pâtisserie" },
  { value: "beaute", label: "Coiffure, beauté" },
  { value: "artisan", label: "Artisan" },
  { value: "autre", label: "Autre commerce" },
];

export const activityLabel = (v: string) => ACTIVITIES.find((a) => a.value === v)?.label ?? "Commerce";

export const STATUS_LABEL: Record<SiteStatus, { label: string; tone: "blue" | "green" | "amber" | "red" | "" }> = {
  attente_contenu: { label: "En attente de votre contenu", tone: "amber" },
  en_creation: { label: "En création", tone: "blue" },
  apercu: { label: "Aperçu à valider", tone: "amber" },
  valide: { label: "Mise en ligne en cours", tone: "blue" },
  en_ligne: { label: "En ligne", tone: "green" },
  suspendu: { label: "Suspendu", tone: "red" },
};

export const REQUEST_STATUS: Record<RequestStatus, { label: string; tone: "blue" | "green" | "amber" }> = {
  nouvelle: { label: "Reçue", tone: "amber" },
  en_cours: { label: "En cours", tone: "blue" },
  faite: { label: "Faite", tone: "green" },
};

export const DAYS = ["lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi", "dimanche"] as const;

export const LINKS: { key: string; label: string; placeholder: string }[] = [
  { key: "instagram", label: "Instagram", placeholder: "https://instagram.com/…" },
  { key: "facebook", label: "Facebook", placeholder: "https://facebook.com/…" },
  { key: "tiktok", label: "TikTok", placeholder: "https://tiktok.com/@…" },
  { key: "google", label: "Fiche Google (avis)", placeholder: "Lien de votre fiche Google Maps" },
  { key: "reservation", label: "Réservation", placeholder: "TheFork, Zenchef, Planity…" },
  { key: "livraison", label: "Livraison / commande", placeholder: "Uber Eats, Deliveroo…" },
];

export const EMPTY_CONTENT: SiteContent = {
  description: "",
  hours: {},
  menu: "",
  links: {},
  style_wish: null,
  colors: "",
  notes: "",
  logo_path: null,
  photo_paths: [],
  menu_paths: [],
};

/** Prénom + initiales à partir du nom saisi à l'inscription (comme sur Revna). */
export function identity(fullName: string, email: string) {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  return {
    firstName: parts[0] || email.split("@")[0] || "",
    initials:
      parts.length >= 2
        ? (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
        : (parts[0]?.slice(0, 2) || email.slice(0, 2) || "??").toUpperCase(),
  };
}

export const frDate = (iso: string | null | undefined, withTime = false) =>
  iso
    ? new Date(iso).toLocaleDateString("fr-FR", {
        day: "numeric",
        month: "long",
        year: "numeric",
        ...(withTime ? { hour: "2-digit", minute: "2-digit" } : {}),
        timeZone: "Europe/Paris",
      })
    : "";
