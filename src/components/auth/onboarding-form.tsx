"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { BUSINESS_LABELS } from "@/lib/dashboard/constants";
import type { BusinessType } from "@/lib/dashboard/types";
import { cn } from "@/lib/utils";
import { authClient } from "@/lib/auth/client";
import { AuthField, AuthFrame, authInputClass, FormError, SubmitButton } from "./auth-ui";

const TYPES = Object.entries(BUSINESS_LABELS) as [BusinessType, string][];

export function OnboardingForm({ defaultOwnerName, email }: { defaultOwnerName: string; email: string }) {
  const router = useRouter();
  const [ownerName, setOwnerName] = useState(defaultOwnerName);
  const [businessName, setBusinessName] = useState("");
  const [businessType, setBusinessType] = useState<BusinessType>("restaurant");
  const [city, setCity] = useState("");
  const [phone, setPhone] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const response = await fetch("/api/onboarding", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ownerName, businessName, businessType, city, phone }),
      });
      const data = (await response.json().catch(() => null)) as { ok: boolean; error?: string } | null;
      if (response.status === 401) {
        router.replace("/dashboard/connexion");
        return;
      }
      if (!response.ok || !data?.ok) {
        setError(data?.error ?? "Impossible de créer votre espace pour le moment. Réessayez.");
        setLoading(false);
        return;
      }
      router.replace("/dashboard");
      router.refresh();
    } catch {
      setError("Pas de connexion internet. Réessayez.");
      setLoading(false);
    }
  }

  async function switchAccount() {
    await authClient.signOut();
    router.replace("/dashboard/connexion");
    router.refresh();
  }

  return (
    <AuthFrame
      title="Parlez-nous de votre commerce"
      subtitle="Dernière étape : ces infos servent à préparer votre site. Tout reste modifiable ensuite."
      footer={
        <>
          Connecté avec {email}.{" "}
          <button
            type="button"
            onClick={switchAccount}
            className="font-semibold text-dash-fg underline underline-offset-4"
          >
            Changer de compte
          </button>
        </>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <AuthField id="ownerName" label="Votre prénom et nom">
          <input
            id="ownerName"
            required
            maxLength={120}
            autoComplete="name"
            value={ownerName}
            disabled={loading}
            onChange={(e) => setOwnerName(e.target.value)}
            className={authInputClass}
          />
        </AuthField>

        <AuthField id="businessName" label="Nom du commerce">
          <input
            id="businessName"
            required
            maxLength={120}
            autoComplete="organization"
            value={businessName}
            disabled={loading}
            onChange={(e) => setBusinessName(e.target.value)}
            placeholder="Smash & Braise"
            className={authInputClass}
          />
        </AuthField>

        <fieldset className="space-y-1.5">
          <legend className="mb-1.5 block text-ui font-semibold text-dash-fg">Type de commerce</legend>
          <div className="grid grid-cols-2 gap-2">
            {TYPES.map(([value, label]) => (
              <label
                key={value}
                className={cn(
                  "flex h-10 cursor-pointer items-center justify-center rounded-full border text-ui font-semibold transition-colors",
                  businessType === value
                    ? "border-dash-accent bg-dash-accent text-white"
                    : "border-dash-line text-dash-fg hover:border-dash-line-strong",
                )}
              >
                <input
                  type="radio"
                  name="businessType"
                  value={value}
                  checked={businessType === value}
                  onChange={() => setBusinessType(value)}
                  className="sr-only"
                />
                {value === "coiffeur" ? "Coiffeur / institut" : label}
              </label>
            ))}
          </div>
        </fieldset>

        <AuthField id="city" label="Ville">
          <input
            id="city"
            required
            maxLength={120}
            autoComplete="address-level2"
            value={city}
            disabled={loading}
            onChange={(e) => setCity(e.target.value)}
            placeholder="Lyon 3e"
            className={authInputClass}
          />
        </AuthField>

        <AuthField id="phone" label="Téléphone du commerce" hint="Facultatif : il s'affichera sur votre site.">
          <input
            id="phone"
            type="tel"
            maxLength={40}
            autoComplete="tel"
            value={phone}
            disabled={loading}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="04 72 18 45 90"
            className={authInputClass}
          />
        </AuthField>

        <FormError message={error} />
        <SubmitButton loading={loading}>Accéder à mon espace</SubmitButton>
      </form>
    </AuthFrame>
  );
}
