"use client";

import Link from "next/link";
import { useState, useTransition, type FormEvent } from "react";
import { requestPasswordReset } from "@/app/actions/auth";
import { Alert, AuthShell, Field, SubmitButton } from "@/components/espace/auth-ui";
import { IcoMail } from "@/components/espace/icons";

export default function MotDePasseOubliePage() {
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const [pending, startTransition] = useTransition();

  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    const fd = new FormData(e.currentTarget);
    fd.set("origin", window.location.origin);
    startTransition(async () => {
      const res = await requestPasswordReset(fd);
      if (res?.error) setError(res.error);
      else setSent(true);
    });
  };

  return (
    <AuthShell>
      <h1>Mot de passe oublié</h1>
      <p className="sub">Recevez un lien par email pour en choisir un nouveau.</p>
      {sent ? (
        <Alert tone="ok">Si un compte existe avec cette adresse, un email vient de partir. Pensez à regarder dans les spams.</Alert>
      ) : (
        <form className="au-form" onSubmit={onSubmit} noValidate>
          {error && <Alert>{error}</Alert>}
          <Field
            id="email"
            label="Adresse email"
            type="email"
            autoComplete="email"
            placeholder="vous@moncommerce.fr"
            icon={<IcoMail size={15} />}
            disabled={pending}
            required
          />
          <SubmitButton pending={pending} pendingLabel="Envoi…">
            Envoyer le lien
          </SubmitButton>
        </form>
      )}
      <p className="au-foot">
        <Link href="/connexion">← Retour à la connexion</Link>
      </p>
    </AuthShell>
  );
}
