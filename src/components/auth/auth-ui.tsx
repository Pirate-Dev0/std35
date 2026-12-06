"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, Eye, EyeOff, Loader2 } from "lucide-react";
import { LogoIcon } from "@/components/brand/logo";
import { authClient, authErrorMessage } from "@/lib/auth/client";
import { cn } from "@/lib/utils";

/** Pièces communes des pages connexion, inscription, mot de passe et bienvenue. */

export const authInputClass =
  "h-11 w-full rounded-xl border border-neutral-200 bg-white px-3 text-[15px] text-neutral-950 placeholder:text-neutral-400 outline-none transition-colors focus:border-neutral-900 focus:ring-2 focus:ring-neutral-900/10 disabled:opacity-60";

export function AuthFrame({
  title,
  subtitle,
  children,
  footer,
  backHref = "/",
  backLabel = "Retour à STD35",
}: {
  title: string;
  subtitle?: React.ReactNode;
  children: React.ReactNode;
  footer?: React.ReactNode;
  backHref?: string;
  backLabel?: string;
}) {
  return (
    <div className="flex min-h-screen flex-col justify-between px-4 py-8 sm:px-6">
      <div className="mx-auto flex w-full max-w-[960px] items-center">
        <Link
          href={backHref}
          className="inline-flex items-center gap-1.5 text-[13px] font-medium text-neutral-500 transition-colors hover:text-neutral-950"
        >
          <ArrowLeft className="size-3.5" />
          {backLabel}
        </Link>
      </div>

      <main className="mx-auto my-10 w-full max-w-[400px]">
        <div className="mb-6 flex flex-col items-center text-center">
          <LogoIcon className="h-12 w-auto" />
          <h1 className="mt-4 text-[22px] font-semibold tracking-[-0.025em] text-neutral-950">{title}</h1>
          {subtitle && <p className="mt-1.5 text-[14px] leading-relaxed text-neutral-500">{subtitle}</p>}
        </div>

        <div className="rounded-2xl border border-neutral-200/90 bg-white p-6 shadow-[0_2px_8px_rgba(16,24,40,0.04)]">
          {children}
        </div>

        {footer && <div className="mt-6 text-center text-[14px] text-neutral-500">{footer}</div>}
      </main>

      <p className="text-center text-[12px] text-neutral-400">
        Une question ? Écrivez à{" "}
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

export function AuthField({
  id,
  label,
  hint,
  aside,
  children,
}: {
  id: string;
  label: string;
  hint?: string;
  aside?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <div className="flex items-baseline justify-between gap-2">
        <label htmlFor={id} className="block text-[13px] font-medium text-neutral-700">
          {label}
        </label>
        {aside}
      </div>
      {children}
      {hint && <p className="text-[12px] text-neutral-400">{hint}</p>}
    </div>
  );
}

export function PasswordInput({
  id,
  value,
  onChange,
  autoComplete,
  disabled,
}: {
  id: string;
  value: string;
  onChange: (value: string) => void;
  autoComplete: "current-password" | "new-password";
  disabled?: boolean;
}) {
  const [visible, setVisible] = useState(false);
  return (
    <div className="relative">
      <input
        id={id}
        type={visible ? "text" : "password"}
        required
        minLength={autoComplete === "new-password" ? 8 : undefined}
        maxLength={128}
        autoComplete={autoComplete}
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value)}
        className={cn(authInputClass, "pr-11")}
      />
      <button
        type="button"
        onClick={() => setVisible((v) => !v)}
        aria-label={visible ? "Masquer le mot de passe" : "Afficher le mot de passe"}
        className="absolute top-1/2 right-1.5 flex size-8 -translate-y-1/2 items-center justify-center rounded-lg text-neutral-400 transition-colors hover:text-neutral-900"
      >
        {visible ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
      </button>
    </div>
  );
}

export function SubmitButton({ loading, children }: { loading: boolean; children: React.ReactNode }) {
  return (
    <button
      type="submit"
      disabled={loading}
      className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-neutral-900 px-4 text-[14px] font-medium text-white shadow-xs transition-colors hover:bg-neutral-800 disabled:opacity-60"
    >
      {loading && <Loader2 className="size-4 animate-spin" />}
      {children}
    </button>
  );
}

export function FormError({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <p role="alert" className="rounded-xl bg-rose-50 px-3 py-2.5 text-[13px] leading-relaxed text-rose-700">
      {message}
    </p>
  );
}

export function OrDivider() {
  return (
    <div className="my-5 flex items-center gap-3 text-[12px] text-neutral-400">
      <span className="h-px flex-1 bg-neutral-200" />
      ou
      <span className="h-px flex-1 bg-neutral-200" />
    </div>
  );
}

function GoogleLogo() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className="size-[18px]">
      <path
        fill="#4285F4"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.76h3.57c2.08-1.92 3.27-4.74 3.27-8.09Z"
      />
      <path
        fill="#34A853"
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.76c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84A11 11 0 0 0 12 23Z"
      />
      <path
        fill="#FBBC05"
        d="M5.84 14.11A6.6 6.6 0 0 1 5.5 12c0-.73.13-1.44.34-2.11V7.05H2.18A11 11 0 0 0 1 12c0 1.78.43 3.46 1.18 4.95l3.66-2.84Z"
      />
      <path
        fill="#EA4335"
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15A10.96 10.96 0 0 0 12 1 11 11 0 0 0 2.18 7.05l3.66 2.84C6.71 7.31 9.14 5.38 12 5.38Z"
      />
    </svg>
  );
}

/** Bouton « Continuer avec Google » : inscription et connexion passent par le même parcours. */
export function GoogleButton({ label = "Continuer avec Google" }: { label?: string }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleClick() {
    setError(null);
    setLoading(true);
    const { error: err } = await authClient.signIn.social({
      provider: "google",
      callbackURL: "/dashboard",
      newUserCallbackURL: "/dashboard/bienvenue",
      errorCallbackURL: "/dashboard/connexion?erreur=google",
    });
    // En cas de succès, le navigateur part chez Google : on ne revient ici qu'en cas d'erreur.
    if (err) {
      setError(authErrorMessage(err, "Connexion Google indisponible pour le moment."));
      setLoading(false);
    }
  }

  return (
    <div className="space-y-3">
      <button
        type="button"
        onClick={handleClick}
        disabled={loading}
        className="inline-flex h-11 w-full items-center justify-center gap-2.5 rounded-xl border border-neutral-200 bg-white px-4 text-[14px] font-medium text-neutral-900 transition-colors hover:bg-neutral-50 disabled:opacity-60"
      >
        {loading ? <Loader2 className="size-4 animate-spin" /> : <GoogleLogo />}
        {label}
      </button>
      <FormError message={error} />
    </div>
  );
}
