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

/** « à l'instant », « il y a 3 h », « il y a 4 j », puis la date. Calculé côté serveur. */
export function adminAgo(value: string | null | undefined): string {
  const date = parseSqlDate(value);
  if (!date) return "";
  const minutes = Math.max(0, Math.round((Date.now() - date.getTime()) / 60000));
  if (minutes < 1) return "à l'instant";
  if (minutes < 60) return `il y a ${minutes} min`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `il y a ${hours} h`;
  const days = Math.round(hours / 24);
  if (days < 30) return `il y a ${days} j`;
  return adminDate(value);
}

/** Âge en minutes (pour trier ou colorer les demandes en retard). */
export function adminAgeMinutes(value: string | null | undefined): number {
  const date = parseSqlDate(value);
  return date ? Math.max(0, Math.round((Date.now() - date.getTime()) / 60000)) : 0;
}

/** Durée lisible : « 45 min », « 3 h », « 2 j ». */
export function durationLabel(minutes: number | null | undefined): string {
  if (minutes === null || minutes === undefined) return "—";
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.round(minutes / 60);
  if (hours < 48) return `${hours} h`;
  return `${Math.round(hours / 24)} j`;
}

/** 3500 centimes → « 35 € » ; 123450 → « 1 234,50 € ». */
export function euros(cents: number): string {
  return new Intl.NumberFormat("fr-FR", {
    style: "currency",
    currency: "EUR",
    minimumFractionDigits: cents % 100 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(cents / 100);
}

/** « 2026-12 » → « déc. » */
export function monthShort(month: string): string {
  const [y, m] = month.split("-").map(Number);
  return new Intl.DateTimeFormat("fr-FR", { month: "short", timeZone: "UTC" }).format(new Date(Date.UTC(y, m - 1, 1)));
}
