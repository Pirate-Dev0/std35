import type { Tone } from "@/components/dashboard/ui";
import type { AdminSiteStatus } from "@/lib/admin/server";

/** Libellés et couleurs des états de site, côté équipe STD35. */
export const ADMIN_STATUS_META: Record<AdminSiteStatus, { label: string; tone: Tone }> = {
  contract_signed: { label: "Contrat validé", tone: "neutral" },
  content_pending: { label: "Contenu attendu", tone: "warn" },
  building: { label: "En création", tone: "accent" },
  preview_ready: { label: "Aperçu prêt", tone: "accent" },
  live: { label: "En ligne", tone: "ok" },
  suspended: { label: "Suspendu", tone: "danger" },
};

/** Ordre du parcours, pour les filtres et le menu déroulant. */
export const ADMIN_STATUS_ORDER: AdminSiteStatus[] = [
  "content_pending",
  "building",
  "preview_ready",
  "live",
  "suspended",
  "contract_signed",
];
