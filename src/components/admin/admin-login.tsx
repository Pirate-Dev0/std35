"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { buttonClass } from "@/components/dashboard/ui";
import { authClient, authErrorMessage } from "@/lib/auth/client";
import { cn } from "@/lib/utils";
import {
  AuthField,
  AuthFrame,
  authInputClass,
  FormError,
  GoogleButton,
  OrDivider,
  PasswordInput,
  SubmitButton,
} from "@/components/auth/auth-ui";

/** Pourquoi le compte connecté n'entre pas dans l'admin (voir isAdminUser dans src/lib/auth/server.ts). */
export interface AdminRefusal {
  email: string;
  reason: "no_admin" | "not_listed" | "not_verified";
}

const GOOGLE_ADMIN = {
  callbackURL: "/admin",
  newUserCallbackURL: "/admin",
  errorCallbackURL: "/admin/connexion?erreur=google",
};

/** Page /admin/connexion : formulaire de connexion de l'équipe, ou explication si le compte n'a pas les droits. */
export function AdminLoginForm({
  googleEnabled,
  refusal,
  initialError,
}: {
  googleEnabled: boolean;
  refusal: AdminRefusal | null;
  initialError: string | null;
}) {
  return (
    <AuthFrame title="Admin STD35" subtitle="Accès réservé à l'équipe." backHref="/" backLabel="Retour au site">
      {refusal ? (
        <RefusalPanel refusal={refusal} />
      ) : (
        <SignInPanel googleEnabled={googleEnabled} initialError={initialError} />
      )}
    </AuthFrame>
  );
}

function SignInPanel({ googleEnabled, initialError }: { googleEnabled: boolean; initialError: string | null }) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(initialError);
  const [notice, setNotice] = useState<string | null>(null);

  // Sans mot de passe ni Google relié : le lien de confirmation suffit (il confirme l'adresse et connecte).
  async function sendConfirmationLink() {
    setError(null);
    setNotice(null);
    if (!email.trim()) {
      setError("Écris d'abord ton adresse email ci-dessus.");
      return;
    }
    setLoading(true);
    const { error: err } = await authClient.sendVerificationEmail({ email: email.trim(), callbackURL: "/admin" });
    setLoading(false);
    if (err) setError(authErrorMessage(err));
    else
      setNotice(
        `Si un compte non confirmé existe pour ${email.trim()}, un lien vient d'y être envoyé (regarde les spams). Il te connecte directement.`
      );
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    const { error: err } = await authClient.signIn.email({ email: email.trim(), password, rememberMe: true });
    if (err) {
      setError(authErrorMessage(err));
      setLoading(false);
      return;
    }
    // Le serveur vérifie les droits : /admin si c'est bon, sinon retour ici avec la raison.
    router.replace("/admin");
    router.refresh();
  }

  return (
    <>
      {googleEnabled && (
        <>
          <GoogleButton {...GOOGLE_ADMIN} />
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
            className={authInputClass}
          />
        </AuthField>
        <AuthField id="password" label="Mot de passe">
          <PasswordInput
            id="password"
            value={password}
            onChange={setPassword}
            autoComplete="current-password"
            disabled={loading}
          />
        </AuthField>
        <FormError message={error} />
        <SubmitButton loading={loading}>Entrer dans l&apos;admin</SubmitButton>
      </form>
      <div className="mt-5 border-t border-dash-line pt-4 text-center">
        <button
          type="button"
          onClick={sendConfirmationLink}
          disabled={loading}
          className="text-meta font-medium text-dash-muted underline underline-offset-4 hover:text-dash-fg"
        >
          Pas de mot de passe ? Recevoir un lien de connexion
        </button>
        {notice && <p className="mt-2 text-meta text-dash-muted">{notice}</p>}
      </div>
    </>
  );
}

const REFUSAL_TEXT: Record<AdminRefusal["reason"], string> = {
  no_admin:
    "Aucune adresse admin n'est réglée sur le serveur. Ajoute la tienne avec « npx wrangler secret put ADMIN_EMAILS », puis recharge cette page.",
  not_listed: "Cette adresse n'a pas accès à l'admin. Connecte-toi avec l'adresse admin.",
  not_verified:
    "Cette adresse est bien admin, mais elle n'est pas encore confirmée. Reçois le lien de confirmation et clique dessus : tu arriveras directement dans l'admin.",
};

function RefusalPanel({ refusal }: { refusal: AdminRefusal }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function switchAccount() {
    setBusy(true);
    await authClient.signOut();
    router.refresh();
    setBusy(false);
  }

  async function resendVerification() {
    setBusy(true);
    setError(null);
    const { error: err } = await authClient.sendVerificationEmail({ email: refusal.email, callbackURL: "/admin" });
    setBusy(false);
    if (err) setError(authErrorMessage(err));
    else setNotice(`Lien envoyé à ${refusal.email}. Pense à regarder les spams.`);
  }

  return (
    <div className="space-y-4">
      <p className="text-ui text-dash-muted">
        Connecté avec <span className="font-semibold text-dash-fg">{refusal.email}</span>
      </p>
      <p
        role="alert"
        className="rounded-[8px] bg-dash-danger-soft px-3 py-2.5 text-meta font-medium text-dash-danger-fg"
      >
        {REFUSAL_TEXT[refusal.reason]}
      </p>

      {refusal.reason === "not_verified" && (
        <div className="space-y-3">
          <button
            type="button"
            onClick={resendVerification}
            disabled={busy}
            className={cn(buttonClass("primary"), "w-full")}
          >
            Recevoir le lien de confirmation
          </button>
          {notice && <p className="text-meta text-dash-muted">{notice}</p>}
          <FormError message={error} />
        </div>
      )}

      <button
        type="button"
        onClick={switchAccount}
        disabled={busy}
        className={cn(buttonClass("secondary"), "w-full")}
      >
        Changer de compte
      </button>
    </div>
  );
}
