"use client";

import { useState, useTransition, type FormEvent } from "react";
import { updatePassword } from "@/app/actions/auth";
import { Alert, AuthShell, PasswordField, StrengthBar, SubmitButton } from "@/components/espace/auth-ui";
import { IcoLock } from "@/components/espace/icons";

export default function NouveauMotDePassePage() {
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    const fd = new FormData(e.currentTarget);
    if (fd.get("password") !== fd.get("confirm")) {
      setError("Les deux mots de passe ne sont pas identiques.");
      return;
    }
    startTransition(async () => {
      const res = await updatePassword(fd);
      if (res?.error) setError(res.error);
    });
  };

  return (
    <AuthShell>
      <h1>Nouveau mot de passe</h1>
      <p className="sub">Choisissez un mot de passe d&apos;au moins 8 caractères.</p>
      <form className="au-form" onSubmit={onSubmit} noValidate>
        {error && <Alert>{error}</Alert>}
        <PasswordField
          label="Nouveau mot de passe"
          autoComplete="new-password"
          icon={<IcoLock size={15} />}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          disabled={pending}
          required
        >
          <StrengthBar password={password} />
        </PasswordField>
        <PasswordField id="confirm" label="Confirmer" autoComplete="new-password" icon={<IcoLock size={15} />} disabled={pending} required />
        <SubmitButton pending={pending} pendingLabel="Enregistrement…">
          Enregistrer
        </SubmitButton>
      </form>
    </AuthShell>
  );
}
