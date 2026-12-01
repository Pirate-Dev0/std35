"use client";

import { useState, useTransition, type FormEvent } from "react";
import { createBusiness } from "@/app/actions/espace";
import { Alert, AuthShell, Field, SubmitButton } from "@/components/espace/auth-ui";
import { IcoGlobe, IcoPhone, IcoPin, IcoStore } from "@/components/espace/icons";
import { ACTIVITIES } from "@/lib/espace";

export function OnboardingForm({ firstName }: { firstName: string }) {
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    const fd = new FormData(e.currentTarget);
    startTransition(async () => {
      const res = await createBusiness(fd);
      if (res?.error) setError(res.error);
    });
  };

  return (
    <AuthShell wide>
      <h1>Bienvenue{firstName ? ` ${firstName}` : ""} 👋</h1>
      <p className="sub">Parlez-nous de votre commerce : c&apos;est la base de votre futur site.</p>

      <form className="au-form" onSubmit={onSubmit} noValidate>
        {error && <Alert>{error}</Alert>}
        <Field id="name" label="Nom du commerce" placeholder="Le Burger du Coin" icon={<IcoStore size={15} />} disabled={pending} required />

        <div className="fld">
          <label htmlFor="activity" className="lbl">
            Activité
          </label>
          <div className="inp">
            <select id="activity" name="activity" defaultValue="restaurant" disabled={pending}>
              {ACTIVITIES.map((a) => (
                <option key={a.value} value={a.value}>
                  {a.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid2">
          <Field id="city" label="Ville" placeholder="Rennes" icon={<IcoPin size={15} />} autoComplete="address-level2" disabled={pending} />
          <Field id="phone" label="Téléphone" type="tel" placeholder="06 12 34 56 78" icon={<IcoPhone size={15} />} autoComplete="tel" disabled={pending} />
        </div>
        <Field
          id="current_website"
          label="Site actuel (si vous en avez un)"
          placeholder="www.monresto.fr"
          icon={<IcoGlobe size={15} />}
          disabled={pending}
        />

        <SubmitButton pending={pending} pendingLabel="Enregistrement…">
          Accéder à mon espace
        </SubmitButton>
      </form>
    </AuthShell>
  );
}
