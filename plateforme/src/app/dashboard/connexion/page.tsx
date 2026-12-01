"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, CheckCircle2, Mail, ShieldCheck } from "lucide-react";
import { cloudflareApi } from "@/lib/dashboard/api";

export default function DashboardLoginPage() {
  const [email, setEmail] = useState("karim@smash-et-braise.fr");
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const cleaned = email.trim();
    if (!cleaned || !cleaned.includes("@")) {
      setError("Veuillez saisir une adresse email valide.");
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

  return (
    <div className="flex min-h-screen flex-col justify-between px-4 py-8 sm:px-6">
      {/* Lien retour discret */}
      <div className="mx-auto flex w-full max-w-[960px] items-center justify-between">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-[13px] font-medium text-neutral-500 transition-colors hover:text-neutral-950"
        >
          <ArrowLeft className="size-3.5" />
          Retour à STD35
        </Link>
        <Link
          href="/dashboard"
          className="text-[13px] font-medium text-neutral-500 transition-colors hover:text-neutral-950"
        >
          Accès démo direct →
        </Link>
      </div>

      {/* Carte centrale connexion par lien magique */}
      <div className="mx-auto my-10 w-full max-w-[400px]">
        <div className="mb-6 flex flex-col items-center text-center">
          <div className="flex size-10 items-center justify-center rounded-xl bg-neutral-950 text-[13px] font-bold text-white shadow-xs">
            35
          </div>
          <h1 className="mt-4 text-[22px] font-semibold tracking-[-0.025em] text-neutral-950">
            Connexion à votre espace client
          </h1>
          <p className="mt-1.5 text-[13.5px] leading-relaxed text-neutral-500">
            Aucun mot de passe à retenir. Recevez un lien de connexion sécurisé par email.
          </p>
        </div>

        <div className="rounded-2xl border border-neutral-200/90 bg-white p-6 shadow-[0_2px_8px_rgba(16,24,40,0.04)]">
          {sent ? (
            <div className="space-y-4 text-center">
              <div className="mx-auto flex size-11 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
                <CheckCircle2 className="size-5" />
              </div>
              <div className="space-y-1">
                <h2 className="text-[16px] font-semibold text-neutral-950">
                  Lien magique envoyé
                </h2>
                <p className="text-[13px] leading-relaxed text-neutral-500">
                  Nous venons d&apos;envoyer un lien valable 15 minutes à{" "}
                  <span className="font-medium text-neutral-900">{email}</span>.
                </p>
              </div>

              <div className="space-y-2 pt-2">
                <Link
                  href="/dashboard"
                  className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-neutral-900 px-4 text-[13.5px] font-medium text-white transition-colors hover:bg-neutral-800"
                >
                  Ouvrir mon espace client (démo)
                  <ArrowRight className="size-4" />
                </Link>
                <button
                  type="button"
                  onClick={() => setSent(false)}
                  className="h-9 w-full rounded-xl text-[13px] font-medium text-neutral-500 transition-colors hover:bg-neutral-50 hover:text-neutral-900"
                >
                  Utiliser une autre adresse email
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <label
                  htmlFor="client-email"
                  className="block text-[13px] font-medium text-neutral-700"
                >
                  Adresse email de votre commerce
                </label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-neutral-400" />
                  <input
                    id="client-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="prenom@moncommerce.fr"
                    className="h-10 w-full rounded-xl border border-neutral-200 bg-white pr-3 pl-9 text-[14px] text-neutral-950 placeholder:text-neutral-400 outline-none transition-colors focus:border-neutral-900 focus:ring-2 focus:ring-neutral-900/10"
                  />
                </div>
                {error && <p className="text-[12px] text-rose-600">{error}</p>}
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-neutral-900 px-4 text-[13.5px] font-medium text-white shadow-xs transition-colors hover:bg-neutral-800 disabled:opacity-60"
              >
                {submitting ? "Envoi en cours..." : "Recevoir mon lien de connexion"}
                <ArrowRight className="size-4" />
              </button>

              <p className="flex items-center justify-center gap-1.5 pt-1 text-[12px] text-neutral-400">
                <ShieldCheck className="size-3.5" />
                Session chiffrée · Hébergé sur Cloudflare
              </p>
            </form>
          )}
        </div>
      </div>

      {/* Pied de page minimal */}
      <p className="text-center text-[12px] text-neutral-400">
        Besoin d&apos;un accès ? Écrivez à{" "}
        <a
          href="mailto:contact@std35.com"
          className="text-neutral-600 underline underline-offset-4 hover:text-neutral-950"
        >
          contact@std35.com
        </a>
      </p>
    </div>
  );
}
