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

export function SignupForm({ googleEnabled }: { googleEnabled: boolean }) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (password.length < 8) {
      setError("Le mot de passe doit faire au moins 8 caractères.");
      return;
    }
    setError(null);
    setLoading(true);
    const { error: err } = await authClient.signUp.email({
      name: name.trim(),
      email: email.trim(),
      password,
      // Page où arrive le lien de confirmation d'email.
      callbackURL: "/dashboard",
    });
    if (err) {
      setError(authErrorMessage(err));
      setLoading(false);
      return;
    }
    router.replace("/dashboard/bienvenue");
    router.refresh();
  }

  return (
    <AuthFrame
      title="Créer votre espace client"
      subtitle="Gratuit, sans carte bancaire. Rien à payer tant que votre site n'est pas en ligne."
      footer={
        <>
          Déjà un compte ?{" "}
          <Link href="/dashboard/connexion" className="font-medium text-neutral-950 underline underline-offset-4">
            Se connecter
          </Link>
        </>
      }
    >
      {googleEnabled && (
        <>
          <GoogleButton label="S'inscrire avec Google" />
          <OrDivider />
        </>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <AuthField id="name" label="Prénom et nom">
          <input
            id="name"
            type="text"
            required
            maxLength={120}
            autoComplete="name"
            value={name}
            disabled={loading}
            onChange={(e) => setName(e.target.value)}
            placeholder="Karim Benali"
            className={authInputClass}
          />
        </AuthField>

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

        <AuthField id="password" label="Mot de passe" hint="8 caractères minimum.">
          <PasswordInput
            id="password"
            value={password}
            onChange={setPassword}
            autoComplete="new-password"
            disabled={loading}
          />
        </AuthField>

        <FormError message={error} />
        <SubmitButton loading={loading}>Créer mon espace</SubmitButton>

        <p className="text-center text-[12px] leading-relaxed text-neutral-400">
          En créant un compte, vous acceptez nos{" "}
          <Link href="/mentions-legales" className="underline underline-offset-2 hover:text-neutral-700">
            mentions légales
          </Link>
          .
        </p>
      </form>
    </AuthFrame>
  );
}
