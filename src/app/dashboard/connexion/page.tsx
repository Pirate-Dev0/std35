"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, CheckCircle2, Mail, ShieldCheck } from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { buttonClass, FieldLabel, inputClass } from "@/components/dashboard/ui";
import { cloudflareApi } from "@/lib/dashboard/api";
import { cn } from "@/lib/utils";

/** Connexion par lien magique : mêmes jetons que l'espace client (Archivo, bouton bleu, champs, rayons). */
export default function DashboardLoginPage() {
  const [email, setEmail] = useState("karim@smash-et-braise.fr");
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const cleaned = email.trim();
    if (!cleaned || !cleaned.includes("@")) {
      setError("Saisissez une adresse e-mail valide.");
      return;
    }

    setError(null);
    setSubmitting(true);
    try {
      await cloudflareApi.requestMagicLink(cleaned);
      setSent(true);
    } catch {
      setError("Impossible d'envoyer le lien pour le moment. Réessayez.");
    } finally {
      setSubmitting(false);
    }
  }

  const quietLink = "inline-flex items-center gap-1.5 text-meta font-medium text-dash-muted transition-colors hover:text-dash-fg";

  return (
    <div className="flex min-h-screen flex-col justify-between px-4 py-6 sm:px-6 sm:py-8">
      {/* Liens discrets */}
      <div className="mx-auto flex w-full max-w-[960px] items-center justify-between">
        <Link href="/" className={quietLink}>
          <ArrowLeft className="size-3.5" />
          Retour à STD35
        </Link>
        <Link href="/dashboard" className={quietLink}>
          Accès démo direct
          <ArrowRight className="size-3.5" />
        </Link>
      </div>

      <div className="mx-auto my-10 w-full max-w-[400px]">
        <div className="mb-6 flex flex-col items-center text-center">
          <Logo className="h-10 w-auto" />
          <h1 className="mt-6 font-wide text-stat font-extrabold tracking-[-0.01em] text-dash-fg">
            Votre espace client
          </h1>
          <p className="mt-2 text-ui text-dash-muted">
            Aucun mot de passe à retenir : recevez un lien de connexion sécurisé par e-mail.
          </p>
        </div>

        <div className="rounded-[12px] border border-dash-line bg-dash-card p-5 sm:p-6">
          {sent ? (
            <div className="space-y-4 text-center">
              <div className="mx-auto flex size-11 items-center justify-center rounded-full bg-dash-ok-soft text-dash-ok-fg">
                <CheckCircle2 className="size-5" />
              </div>
              <div className="space-y-1">
                <h2 className="text-body font-semibold text-dash-fg">Lien envoyé</h2>
                <p className="text-ui text-dash-muted">
                  Un lien valable 15 minutes vient de partir à{" "}
                  <span className="font-medium text-dash-fg">{email}</span>.
                </p>
              </div>
              <div className="space-y-2 pt-2">
                <Link href="/dashboard" className={cn(buttonClass("primary"), "w-full")}>
                  Ouvrir mon espace client (démo)
                  <ArrowRight className="size-4" />
                </Link>
                <button type="button" onClick={() => setSent(false)} className={cn(buttonClass("secondary"), "w-full")}>
                  Utiliser une autre adresse
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4" noValidate>
              <div>
                <FieldLabel htmlFor="client-email">Adresse e-mail de votre commerce</FieldLabel>
                <div className="relative">
                  <Mail className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-dash-faint" />
                  <input
                    id="client-email"
                    type="email"
                    autoComplete="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="prenom@moncommerce.fr"
                    aria-invalid={error ? true : undefined}
                    aria-describedby={error ? "client-email-error" : undefined}
                    className={cn(inputClass, "pl-9")}
                  />
                </div>
                {error && (
                  <p id="client-email-error" className="mt-1.5 text-meta font-medium text-dash-danger-fg">
                    {error}
                  </p>
                )}
              </div>

              <button type="submit" disabled={submitting} className={cn(buttonClass("primary"), "w-full")}>
                {submitting ? "Envoi en cours…" : "Recevoir mon lien de connexion"}
                <ArrowRight className="size-4" />
              </button>

              <p className="flex items-center justify-center gap-1.5 text-meta text-dash-muted">
                <ShieldCheck className="size-3.5" />
                Session chiffrée · Hébergé sur Cloudflare
              </p>
            </form>
          )}
        </div>
      </div>

      <p className="text-center text-meta text-dash-muted">
        Besoin d&apos;un accès ? Écrivez à{" "}
        <a
          href="mailto:contact@std35.com"
          className="font-medium text-dash-fg underline decoration-dash-line-strong underline-offset-4 hover:decoration-current"
        >
          contact@std35.com
        </a>
      </p>
    </div>
  );
}
