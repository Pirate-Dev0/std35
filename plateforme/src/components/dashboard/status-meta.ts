import type { ModificationCategory, ModificationStatus, SiteStatus } from "@/lib/dashboard/types";

export interface SiteStageMeta {
  key: SiteStatus;
  label: string;
  shortLabel: string;
  description: string;
  badgeClass: string;
  dotClass: string;
}

export const SITE_STAGES: SiteStageMeta[] = [
  {
    key: "contract_signed",
    label: "Contrat validé",
    shortLabel: "Contrat",
    description: "Votre offre STD35 est activée. Il ne reste plus qu'à envoyer vos contenus.",
    badgeClass: "bg-neutral-100 text-neutral-700 border-neutral-200",
    dotClass: "bg-neutral-500",
  },
  {
    key: "content_pending",
    label: "Contenu attendu",
    shortLabel: "Contenu",
    description: "Complétez vos horaires, votre carte et vos photos pour lancer la création.",
    badgeClass: "bg-amber-50 text-amber-800 border-amber-200/80",
    dotClass: "bg-amber-500",
  },
  {
    key: "building",
    label: "Site en création",
    shortLabel: "Création",
    description: "Nous construisons votre site à partir de vos éléments. Livraison sous 7 jours max.",
    badgeClass: "bg-indigo-50 text-indigo-700 border-indigo-200/80",
    dotClass: "bg-indigo-500",
  },
  {
    key: "preview_ready",
    label: "Aperçu prêt à valider",
    shortLabel: "Aperçu",
    description: "Testez votre site sur téléphone et ordinateur. 2 séries de retouches comprises.",
    badgeClass: "bg-amber-50 text-amber-800 border-amber-200/80",
    dotClass: "bg-amber-500",
  },
  {
    key: "live",
    label: "Site en ligne",
    shortLabel: "En ligne",
    description: "Votre site est publié, sécurisé en HTTPS et indexé sur Google.",
    badgeClass: "bg-emerald-50 text-emerald-700 border-emerald-200/80",
    dotClass: "bg-emerald-500",
  },
];

export function getSiteStageMeta(status: SiteStatus): SiteStageMeta {
  return SITE_STAGES.find((stage) => stage.key === status) ?? SITE_STAGES[0];
}

export function getSiteStageIndex(status: SiteStatus): number {
  return Math.max(
    0,
    SITE_STAGES.findIndex((stage) => stage.key === status)
  );
}

export const MODIFICATION_CATEGORY_META: Record<
  ModificationCategory,
  { label: string; helper: string; badgeClass: string }
> = {
  menu: {
    label: "Menu / Tarifs",
    helper: "Ajout d'un plat, changement de prix, nouvelle formule ou carte saisonnière",
    badgeClass: "bg-neutral-100 text-neutral-700 border-neutral-200/80",
  },
  horaires: {
    label: "Horaires",
    helper: "Fermeture exceptionnelle, nouveaux horaires d'été ou jours fériés",
    badgeClass: "bg-sky-50 text-sky-700 border-sky-200/80",
  },
  photos: {
    label: "Photos",
    helper: "Remplacement ou ajout de vraies photos (détourage & retouche inclus)",
    badgeClass: "bg-amber-50 text-amber-800 border-amber-200/80",
  },
  coordonnees: {
    label: "Texte & Coordonnées",
    helper: "Téléphone, lien de réservation, bandeau d'info ou réseaux sociaux",
    badgeClass: "bg-violet-50 text-violet-700 border-violet-200/80",
  },
  retouche_apercu: {
    label: "Retouche d'aperçu",
    helper: "Hors quota mensuel (2 séries de retouches incluses avant mise en ligne)",
    badgeClass: "bg-indigo-50 text-indigo-700 border-indigo-200/80",
  },
};

export const MODIFICATION_STATUS_META: Record<
  ModificationStatus,
  { label: string; badgeClass: string; dotClass: string }
> = {
  pending: {
    label: "Envoyée",
    badgeClass: "bg-amber-50 text-amber-800 border-amber-200/80",
    dotClass: "bg-amber-500",
  },
  in_progress: {
    label: "En cours",
    badgeClass: "bg-indigo-50 text-indigo-700 border-indigo-200/80",
    dotClass: "bg-indigo-500",
  },
  done: {
    label: "En ligne",
    badgeClass: "bg-emerald-50 text-emerald-700 border-emerald-200/80",
    dotClass: "bg-emerald-500",
  },
};

export const DESIGN_STYLE_LABELS = {
  street: "Style Street",
  nuit: "Style Nuit",
  clair: "Style Clair",
} as const;
