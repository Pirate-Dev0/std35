"use client";

import { useState } from "react";
import { CheckCircle2 } from "lucide-react";
import { authClient, authErrorMessage } from "@/lib/auth/client";
import { AuthField, AuthFrame, authInputClass, FormError, SubmitButton } from "./auth-ui";

export function ForgotPasswordForm() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    const { error: err } = await authClient.requestPasswordReset({
      email: email.trim(),
      redirectTo: "/dashboard/nouveau-mot-de-passe",
    });
    setLoading(false);
    if (err) {
      setError(authErrorMessage(err));
      return;
    }
    // Même message que l'adresse existe ou non : on ne révèle pas qui a un compte.
    setSent(true);
  }

  return (
    <AuthFrame
      title="Mot de passe oublié"
      subtitle="Indiquez votre email : on vous envoie un lien pour en choisir un nouveau."
      backHref="/dashboard/connexion"
      backLabel="Retour à la connexion"
    >
      {sent ? (
        <div className="space-y-3 text-center">
          <div className="mx-auto flex size-11 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
            <CheckCircle2 className="size-5" />
          </div>
          <h2 className="text-[16px] font-semibold text-neutral-950">Vérifiez votre boîte mail</h2>
          <p className="text-[13px] leading-relaxed text-neutral-500">
            Si un compte existe pour <span className="font-medium text-neutral-900">{email}</span>, vous recevez un lien
            valable 1 heure. Pensez à regarder dans les spams.
          </p>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          <AuthField id="email" label="Adresse email">
            <input
              id="email"
              type="email"
              required
              autoComplete="email"
              inputMode="email"
              value={email}
              disabled={loading}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="prenom@moncommerce.fr"
              className={authInputClass}
            />
          </AuthField>
          <FormError message={error} />
          <SubmitButton loading={loading}>Recevoir le lien</SubmitButton>
        </form>
      )}
    </AuthFrame>
  );
}
