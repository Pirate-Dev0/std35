"use client";

/**
 * Case « J'accepte les CGV » (CGV, articles 5 et 10) : obligatoire avant tout paiement d'abonnement.
 * Elle vaut aussi demande expresse de démarrer le service pendant le délai de rétractation des particuliers.
 * Le serveur la vérifie de son côté et l'enregistre avec la version des CGV (métadonnées Stripe).
 */
export function CgvConsent({ checked, onChange }: { checked: boolean; onChange: (checked: boolean) => void }) {
  return (
    <label className="flex cursor-pointer items-start gap-2.5 text-ui text-dash-fg-2">
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="mt-0.5 size-4 shrink-0 cursor-pointer accent-[var(--dash-accent)]"
      />
      <span>
        J&apos;accepte les{" "}
        <a
          href="/cgv"
          target="_blank"
          rel="noopener noreferrer"
          className="font-semibold text-dash-fg underline underline-offset-4"
        >
          conditions générales de vente
        </a>{" "}
        et je demande que le service démarre sans attendre la fin du délai de rétractation de 14 jours.
      </span>
    </label>
  );
}
