import type { ModificationCategory, ModificationStatus, SiteStatus } from "@/lib/dashboard/types";
import type { Tone } from "./ui";

export interface SiteStageMeta {
  key: SiteStatus;
  label: string;
  shortLabel: string;
  description: string;
  tone: Tone;
}

export const SITE_STAGES: SiteStageMeta[] = [
  {
    key: "contract_signed",
    label: "Contrat validé",
    shortLabel: "Contrat",
    description: "Votre offre STD35 est activée. Il ne reste plus qu'à envoyer vos contenus.",
    tone: "neutral",

  },
  {
    key: "content_pending",
    label: "Contenu attendu",
    shortLabel: "Contenu",
    description: "Complétez vos horaires, votre carte et vos photos pour lancer la création.",
    tone: "warn",

  },
  {
    key: "building",
    label: "Site en création",
    shortLabel: "Création",
    description: "Nous construisons votre site à partir de vos éléments. Livraison sous 7 jours max.",
    tone: "accent",

  },
  {
    key: "preview_ready",
    label: "Aperçu prêt à valider",
    shortLabel: "Aperçu",
    description: "Testez votre site sur téléphone et ordinateur. 2 séries de retouches comprises.",
    tone: "warn",

  },
  {
    key: "live",
    label: "Site en ligne",
    shortLabel: "En ligne",
    description: "Votre site est publié, sécurisé en HTTPS et indexé sur Google.",
    tone: "ok",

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
  { label: string; helper: string; tone: Tone }
> = {
  design: {
    label: "Design / mise en page",
    helper: "Changement de mise en page, de couleurs, de police, section ajoutée ou retirée",
    tone: "neutral",
  },
  menu: {
    label: "Menu / Tarifs",
    helper: "Ajout d'un plat, changement de prix, nouvelle formule ou carte saisonnière",
    tone: "neutral",
  },
  horaires: {
    label: "Horaires",
    helper: "Fermeture exceptionnelle, nouveaux horaires d'été ou jours fériés",
    tone: "accent",
  },
  photos: {
    label: "Photos",
    helper: "Remplacement ou ajout de vraies photos (détourage & retouche inclus)",
    tone: "warn",
  },
  coordonnees: {
    label: "Texte & Coordonnées",
    helper: "Téléphone, lien de réservation, bandeau d'info ou réseaux sociaux",
    tone: "neutral",
  },
  retouche_apercu: {
    label: "Retouche d'aperçu",
    helper: "Hors quota mensuel (2 séries de retouches incluses avant mise en ligne)",
    tone: "accent",
  },
};

export const MODIFICATION_STATUS_META: Record<
  ModificationStatus,
  { label: string; tone: Tone }
> = {
  pending: {
    label: "Envoyée",
    tone: "warn",

  },
  in_progress: {
    label: "En cours",
    tone: "accent",

  },
  done: {
    label: "En ligne",
    tone: "ok",

  },
};

export const DESIGN_STYLE_LABELS = {
  street: "Style Street",
  nuit: "Style Nuit",
  clair: "Style Clair",
} as const;
