/** Mise en forme des dates AAAA-MM-JJ de l'abonnement (début d'engagement, prochain prélèvement). */

function parseDay(iso: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return null;
  const date = new Date(`${iso}T12:00:00Z`);
  return Number.isNaN(date.getTime()) ? null : date;
}

/** « 1 octobre 2027 » (ou « 1 oct. 2027 » en court). Chaîne vide si la date est absente. */
export function formatDay(iso: string, short = false): string {
  const date = parseDay(iso);
  if (!date) return "";
  return new Intl.DateTimeFormat("fr-FR", {
    day: "numeric",
    month: short ? "short" : "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(date);
}

/** Date de fin d'engagement : début + n mois, au même format. */
export function commitmentEnd(startIso: string, months: number): string {
  const date = parseDay(startIso);
  if (!date) return "";
  date.setUTCMonth(date.getUTCMonth() + months);
  return formatDay(date.toISOString().slice(0, 10));
}
