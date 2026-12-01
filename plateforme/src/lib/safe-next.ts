/** Garde un paramètre `next` interne au site (anti open-redirect). */
export function safeNext(value: string | null | undefined, fallback = "/dashboard") {
  return value && value.startsWith("/") && !value.startsWith("//") ? value : fallback;
}
