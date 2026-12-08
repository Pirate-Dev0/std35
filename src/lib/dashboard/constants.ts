import type { BusinessType } from "./types";

/** Demandes de modification (design / code) comprises : 3 par jour, remises à zéro chaque nuit à minuit (heure de Paris). */
export const DAILY_MODIFICATION_LIMIT = 3;

/** Jour courant au format AAAA-MM-JJ, à l'heure de Paris (même calcul que le serveur). */
export function todayKey(date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/Paris",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

/** Libellés des types de commerce (barre latérale, profil, onboarding). */
export const BUSINESS_LABELS: Record<BusinessType, string> = {
  restaurant: "Restaurant",
  cafe: "Café",
  boulangerie: "Boulangerie",
  coiffeur: "Salon",
  artisan: "Artisan",
  commerce: "Commerce",
};
