"use client";

import { useState } from "react";
import Link from "next/link";
import { authClient, authErrorMessage } from "@/lib/auth/client";
import { AuthField, AuthFrame, FormError, PasswordInput, SubmitButton } from "./auth-ui";

export function ResetPasswordForm({ token, invalid }: { token: string | null; invalid: boolean }) {
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!token) return;
    if (password.length < 8) {
      setError("Le mot de passe doit faire au moins 8 caractères.");
      return;
    }
    if (password !== confirm) {
      setError("Les deux mots de passe ne sont pas identiques.");
      return;
    }
    setError(null);
    setLoading(true);
    const { error: err } = await authClient.resetPassword({ newPassword: password, token });
    setLoading(false);
    if (err) {
      setError(authErrorMessage(err));
      return;
    }
    setDone(true);
  }

  const linkProblem = invalid || !token;

  return (
    <AuthFrame
      title="Nouveau mot de passe"
      backHref="/dashboard/connexion"
      backLabel="Retour à la connexion"
    >
      {done ? (
        <div className="space-y-4 text-center">
          <p className="text-[14px] leading-relaxed text-neutral-600">
            Mot de passe changé. Par sécurité, vos autres appareils ont été déconnectés.
          </p>
          <Link
            href="/dashboard/connexion"
            className="inline-flex h-11 w-full items-center justify-center rounded-xl bg-neutral-900 text-[14px] font-medium text-white hover:bg-neutral-800"
          >
            Se connecter
          </Link>
        </div>
      ) : linkProblem ? (
        <div className="space-y-4 text-center">
          <p className="text-[14px] leading-relaxed text-neutral-600">
            Ce lien n&apos;est plus valable (il expire au bout d&apos;une heure ou après utilisation).
          </p>
          <Link
            href="/dashboard/mot-de-passe-oublie"
            className="inline-flex h-11 w-full items-center justify-center rounded-xl bg-neutral-900 text-[14px] font-medium text-white hover:bg-neutral-800"
          >
            Recevoir un nouveau lien
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          <AuthField id="password" label="Nouveau mot de passe" hint="8 caractères minimum.">
            <PasswordInput id="password" value={password} onChange={setPassword} autoComplete="new-password" disabled={loading} />
          </AuthField>
          <AuthField id="confirm" label="Confirmer le mot de passe">
            <PasswordInput id="confirm" value={confirm} onChange={setConfirm} autoComplete="new-password" disabled={loading} />
          </AuthField>
          <FormError message={error} />
          <SubmitButton loading={loading}>Enregistrer</SubmitButton>
        </form>
      )}
    </AuthFrame>
  );
}
