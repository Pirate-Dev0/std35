"use client";

import Link from "next/link";
import { useState, useTransition, type FormEvent } from "react";
import { signIn } from "@/app/actions/auth";
import { Alert, AuthShell, Field, PasswordField, SubmitButton } from "@/components/espace/auth-ui";
import { IcoLock, IcoMail } from "@/components/espace/icons";

export function LoginForm({ next, failed }: { next: string; failed: boolean }) {
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(failed ? "La connexion a échoué ou le lien a expiré. Réessayez." : null);
  const [pending, startTransition] = useTransition();

  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    const fd = new FormData(e.currentTarget);
    fd.set("next", next);
    startTransition(async () => {
      const res = await signIn(fd);
      if (res?.error) setError(res.error);
    });
  };

  const unconfirmed = error?.includes("Confirmez votre adresse email");

  return (
    <AuthShell legal>
      <h1>Ravi de vous revoir</h1>
      <p className="sub">Connectez-vous pour suivre la création de votre site.</p>

      <form className="au-form" onSubmit={onSubmit} noValidate>
        {error && (
          <Alert>
            {error}
            {unconfirmed && (
              <>
                {" "}
                <Link href={`/inscription?verify=1&email=${encodeURIComponent(email)}`}>Saisir mon code →</Link>
              </>
            )}
          </Alert>
        )}

        <Field
          id="email"
          label="Adresse email"
          type="email"
          autoComplete="email"
          placeholder="vous@moncommerce.fr"
          icon={<IcoMail size={15} />}
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          disabled={pending}
          required
        />
        <PasswordField
          autoComplete="current-password"
          placeholder="••••••••"
          icon={<IcoLock size={15} />}
          disabled={pending}
          required
          aside={
            <Link href="/mot-de-passe-oublie" className="lnk" style={{ fontSize: 12.5 }}>
              Mot de passe oublié ?
            </Link>
          }
        />
        <SubmitButton pending={pending} pendingLabel="Connexion…">
          Se connecter
        </SubmitButton>
      </form>

      <p className="au-foot">
        Pas encore de compte ? <Link href="/inscription">Créer mon compte</Link>
      </p>
    </AuthShell>
  );
}
