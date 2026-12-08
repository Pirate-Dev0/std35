/**
 * Confettis de bienvenue aux couleurs de STD35 (après le paiement de l'abonnement).
 * La bibliothèque n'est chargée qu'au moment de l'animation, et rien ne bouge si l'appareil demande moins d'animations.
 */
const COLORS = ["#1F5BFF", "#7D9FFF", "#16A34A", "#FACC15", "#F97316", "#EC4899"];

export async function celebrate() {
  if (typeof window === "undefined") return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const { default: confetti } = await import("canvas-confetti");
  const base = { colors: COLORS, zIndex: 1000, disableForReducedMotion: true, ticks: 260 };

  // Une gerbe au centre…
  confetti({ ...base, particleCount: 90, spread: 80, startVelocity: 42, origin: { x: 0.5, y: 0.65 } });
  // …puis deux canons depuis les coins du bas.
  window.setTimeout(() => {
    confetti({ ...base, particleCount: 60, angle: 60, spread: 60, startVelocity: 55, origin: { x: 0, y: 0.9 } });
    confetti({ ...base, particleCount: 60, angle: 120, spread: 60, startVelocity: 55, origin: { x: 1, y: 0.9 } });
  }, 250);
}
