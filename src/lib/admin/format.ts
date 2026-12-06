/** Dates de l'admin, mises en forme côté serveur (heure de Paris) pour être envoyées telles quelles à l'écran. */

function parseSqlDate(value: string | null | undefined): Date | null {
  if (!value) return null;
  const iso = /[zZ]|[+-]\d\d:?\d\d$/.test(value) ? value : `${value.replace(" ", "T")}Z`;
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? null : date;
}

/** « 6 déc. 2026, 21:40 » ; chaîne vide si absente. */
export function adminDateTime(value: string | null | undefined): string {
  const date = parseSqlDate(value);
  if (!date) return "";
  return new Intl.DateTimeFormat("fr-FR", {
    timeZone: "Europe/Paris",
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

/** « 6 déc. 2026 » ; chaîne vide si absente. */
export function adminDate(value: string | null | undefined): string {
  const date = parseSqlDate(value);
  if (!date) return "";
  return new Intl.DateTimeFormat("fr-FR", {
    timeZone: "Europe/Paris",
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
}

export function fileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} o`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} Ko`;
  return `${(bytes / (1024 * 1024)).toFixed(1).replace(".", ",")} Mo`;
}
