"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { authClient, authErrorMessage } from "@/lib/auth/client";
import {
  AuthField,
  AuthFrame,
  authInputClass,
  FormError,
  GoogleButton,
  OrDivider,
  PasswordInput,
  SubmitButton,
} from "./auth-ui";

export function LoginForm({ googleEnabled, initialError }: { googleEnabled: boolean; initialError: string | null }) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(initialError);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    const { error: err } = await authClient.signIn.email({
      email: email.trim(),
      password,
      rememberMe: true,
    });
    if (err) {
      setError(authErrorMessage(err));
      setLoading(false);
      return;
    }
    // Chargement complet : le serveur relit la session et envoie vers le bon écran (bienvenue ou espace).
    router.replace("/dashboard");
    router.refresh();
  }

  return (
    <AuthFrame
      title="Connexion à votre espace client"
      subtitle="Suivez votre site, votre carte, vos horaires et vos demandes."
      footer={
        <>
          Pas encore de compte ?{" "}
          <Link href="/dashboard/inscription" className="font-medium text-neutral-950 underline underline-offset-4">
            Créer mon espace
          </Link>
        </>
      }
    >
      {googleEnabled && (
        <>
          <GoogleButton />
          <OrDivider />
        </>
      )}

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

        <AuthField
          id="password"
          label="Mot de passe"
          aside={
            <Link
              href="/dashboard/mot-de-passe-oublie"
              className="text-[12px] font-medium text-neutral-500 hover:text-neutral-950"
            >
              Mot de passe oublié ?
            </Link>
          }
        >
          <PasswordInput
            id="password"
            value={password}
            onChange={setPassword}
            autoComplete="current-password"
            disabled={loading}
          />
        </AuthField>

        <FormError message={error} />
        <SubmitButton loading={loading}>Se connecter</SubmitButton>
      </form>
    </AuthFrame>
  );
}
