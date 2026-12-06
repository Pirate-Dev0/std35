"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { authClient, authErrorMessage } from "@/lib/auth/client";
import { useDashboard } from "@/lib/dashboard/store";
import { cn } from "@/lib/utils";
import { useOverlays } from "./overlays";
import { buttonClass, FieldLabel, inputClass, Notice, ReceiptRow, Section } from "./ui";

/** Section « Connexion et sécurité » des paramètres : mot de passe, Google, appareils, email vérifié. */
export function AccountSecurity() {
  const { googleEnabled } = useDashboard();
  const { toast } = useOverlays();
  const { data: session } = authClient.useSession();
  const [accounts, setAccounts] = useState<{ id: string; providerId: string }[] | null>(null);
  const providers = accounts?.map((account) => account.providerId) ?? null;

  const loadAccounts = useCallback(async () => {
    const { data } = await authClient.listAccounts();
    setAccounts(data ? data.map((account) => ({ id: account.id, providerId: account.providerId })) : []);
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- chargement initial des moyens de connexion
    void loadAccounts();
  }, [loadAccounts]);

  const hasPassword = providers?.includes("credential") ?? false;
  const hasGoogle = providers?.includes("google") ?? false;

  async function linkGoogle() {
    const { error } = await authClient.linkSocial({ provider: "google", callbackURL: "/dashboard/parametres" });
    if (error) toast(authErrorMessage(error, "Impossible de relier Google pour le moment."), "error");
  }

  async function unlinkGoogle() {
    const google = accounts?.find((account) => account.providerId === "google");
    if (!google) return;
    const { error } = await authClient.unlinkAccount({ accountId: google.id });
    if (error) {
      toast(authErrorMessage(error), "error");
      return;
    }
    toast("Google n'est plus relié à votre compte.");
    void loadAccounts();
  }

  async function signOutOthers() {
    const { error } = await authClient.revokeOtherSessions();
    toast(error ? authErrorMessage(error) : "Vos autres appareils sont déconnectés.", error ? "error" : "ok");
  }

  async function resendVerification() {
    if (!session) return;
    const { error } = await authClient.sendVerificationEmail({
      email: session.user.email,
      callbackURL: "/dashboard/parametres",
    });
    toast(error ? authErrorMessage(error) : "Lien de confirmation envoyé.", error ? "error" : "ok");
  }

  return (
    <Section title="Connexion et sécurité" hint="Comment vous entrez dans votre espace client.">
      <div className="space-y-2">
        <ReceiptRow
          label="Adresse email"
          value={session ? (session.user.emailVerified ? "Confirmée" : "À confirmer") : "…"}
        />
        <ReceiptRow label="Mot de passe" value={providers === null ? "…" : hasPassword ? "Défini" : "Aucun"} />
        {(googleEnabled || hasGoogle) && (
          <ReceiptRow label="Google" value={providers === null ? "…" : hasGoogle ? "Relié" : "Non relié"} />
        )}
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        {session && !session.user.emailVerified && (
          <button type="button" onClick={resendVerification} className={buttonClass("secondary", "sm")}>
            Renvoyer le lien de confirmation
          </button>
        )}
        {googleEnabled && providers !== null && !hasGoogle && (
          <button type="button" onClick={linkGoogle} className={buttonClass("secondary", "sm")}>
            Relier mon compte Google
          </button>
        )}
        {hasGoogle && hasPassword && (
          <button type="button" onClick={unlinkGoogle} className={buttonClass("secondary", "sm")}>
            Délier Google
          </button>
        )}
        <button type="button" onClick={signOutOthers} className={buttonClass("secondary", "sm")}>
          Déconnecter mes autres appareils
        </button>
      </div>

      {hasPassword && <ChangePasswordForm />}
      {providers !== null && !hasPassword && hasGoogle && (
        <p className="mt-6 text-[15px] text-dash-muted">Vous vous connectez avec Google : pas de mot de passe à retenir.</p>
      )}
    </Section>
  );
}

function ChangePasswordForm() {
  const { toast } = useOverlays();
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (next.length < 8) {
      setError("Le nouveau mot de passe doit faire au moins 8 caractères.");
      return;
    }
    setError(null);
    setSaving(true);
    const { error: err } = await authClient.changePassword({
      currentPassword: current,
      newPassword: next,
      revokeOtherSessions: true,
    });
    setSaving(false);
    if (err) {
      setError(authErrorMessage(err));
      return;
    }
    setCurrent("");
    setNext("");
    toast("Mot de passe changé. Vos autres appareils sont déconnectés.");
  }

  return (
    <form onSubmit={handleSubmit} className="mt-8 max-w-[384px] space-y-4">
      <div>
        <FieldLabel htmlFor="current-password">Mot de passe actuel</FieldLabel>
        <input
          id="current-password"
          type="password"
          required
          autoComplete="current-password"
          value={current}
          onChange={(e) => setCurrent(e.target.value)}
          className={inputClass}
        />
      </div>
      <div>
        <FieldLabel htmlFor="new-password">Nouveau mot de passe</FieldLabel>
        <input
          id="new-password"
          type="password"
          required
          minLength={8}
          maxLength={128}
          autoComplete="new-password"
          value={next}
          onChange={(e) => setNext(e.target.value)}
          className={inputClass}
        />
      </div>
      {error && <Notice tone="danger">{error}</Notice>}
      <button type="submit" disabled={saving} className={buttonClass("primary")}>
        {saving ? "Enregistrement…" : "Changer le mot de passe"}
      </button>
    </form>
  );
}

/** Zone de suppression définitive du compte (bloquée côté serveur si un abonnement est en cours). */
export function DeleteAccount() {
  const router = useRouter();
  const { toast } = useOverlays();
  const [open, setOpen] = useState(false);
  const [password, setPassword] = useState("");
  const [needsPassword, setNeedsPassword] = useState<boolean | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function start() {
    setOpen(true);
    const { data } = await authClient.listAccounts();
    setNeedsPassword(Boolean(data?.some((a) => a.providerId === "credential")));
  }

  async function confirmDelete(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setDeleting(true);
    const { error: err } = await authClient.deleteUser(needsPassword ? { password } : {});
    if (err) {
      setDeleting(false);
      setError(
        err.code === "SESSION_EXPIRED"
          ? "Par sécurité, déconnectez-vous puis reconnectez-vous avant de supprimer le compte."
          : authErrorMessage(err)
      );
      return;
    }
    toast("Compte supprimé.", "info");
    router.replace("/");
    router.refresh();
  }

  return (
    <Section
      title="Supprimer mon compte"
      hint="Efface votre espace, vos contenus et vos photos. Impossible à annuler."
    >
      {!open ? (
        <button type="button" onClick={start} className={buttonClass("danger")}>
          Supprimer mon compte
        </button>
      ) : (
        <form onSubmit={confirmDelete} className="max-w-[384px] space-y-4">
          {needsPassword && (
            <div>
              <FieldLabel htmlFor="delete-password">Confirmez avec votre mot de passe</FieldLabel>
              <input
                id="delete-password"
                type="password"
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className={inputClass}
              />
            </div>
          )}
          {error && <Notice tone="danger">{error}</Notice>}
          <div className="flex flex-wrap gap-2">
            <button
              type="submit"
              disabled={deleting || needsPassword === null}
              className={cn(buttonClass("danger"), "bg-dash-surface")}
            >
              {deleting ? "Suppression…" : "Supprimer définitivement"}
            </button>
            <button type="button" onClick={() => setOpen(false)} className={buttonClass("secondary")}>
              Annuler
            </button>
          </div>
        </form>
      )}
    </Section>
  );
}
