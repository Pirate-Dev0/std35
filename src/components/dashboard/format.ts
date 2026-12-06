/**
 * Formats communs de l'espace client : un seul format d'argent et de date partout.
 * Écrits à la main (pas Intl) pour que le rendu serveur et le navigateur donnent exactement le même texte.
 */

const MONTHS_SHORT = ["janv.", "févr.", "mars", "avr.", "mai", "juin", "juil.", "août", "sept.", "oct.", "nov.", "déc."];
const MONTHS_LONG = [
  "janvier",
  "février",
  "mars",
  "avril",
  "mai",
  "juin",
  "juillet",
  "août",
  "septembre",
  "octobre",
  "novembre",
  "décembre",
];

/** 35 → « 35,00 € » (espace insécable avant l'euro). */
export function euros(value: number): string {
  return `${value.toFixed(2).replace(".", ",")} €`;
}

/** « 2027-01-01 » → « 1er janv. 2027 » (court) ou « 1er janvier 2027 » (long). */
export function formatDate(iso: string, style: "short" | "long" = "short"): string {
  const [y, m, d] = iso.slice(0, 10).split("-").map(Number);
  if (!y || !m || !d) return iso;
  const day = d === 1 ? "1er" : String(d);
  const month = (style === "short" ? MONTHS_SHORT : MONTHS_LONG)[m - 1] ?? "";
  return `${day} ${month} ${y}`;
}

/** « 2026-10-01 » + 12 mois → « 2027-10-01 ». */
export function addMonths(iso: string, months: number): string {
  const [y, m, d] = iso.slice(0, 10).split("-").map(Number);
  const total = y * 12 + (m - 1) + months;
  const ny = Math.floor(total / 12);
  const nm = (total % 12) + 1;
  return `${ny}-${String(nm).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
}

/** « 2026-10-01 » → « octobre 2026 ». */
export function formatMonth(iso: string): string {
  const [y, m] = iso.slice(0, 7).split("-").map(Number);
  return `${MONTHS_LONG[m - 1] ?? ""} ${y}`;
}

export function plural(count: number, singular: string, pluralForm = `${singular}s`): string {
  return count > 1 ? pluralForm : singular;
}
