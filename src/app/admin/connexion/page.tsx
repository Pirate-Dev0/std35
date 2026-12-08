import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AdminLoginForm, type AdminRefusal } from "@/components/admin/admin-login";
import { adminEmails, getEnv, getSession, isAdminUser, isGoogleConfigured } from "@/lib/auth/server";

export const metadata: Metadata = { title: "Connexion admin — STD35" };

/**
 * Porte d'entrée de l'équipe STD35, séparée de la connexion des clients.
 * Si le compte connecté n'a pas les droits, la page dit pourquoi au lieu d'une 404.
 */
export default async function AdminConnexionPage({ searchParams }: PageProps<"/admin/connexion">) {
  const env = await getEnv();
  // Sans le cache de 5 min : une adresse tout juste confirmée est vue tout de suite.
  const session = await getSession({ fresh: true });

  let refusal: AdminRefusal | null = null;
  if (session) {
    if (isAdminUser(env, session.user)) redirect("/admin");
    const listed = adminEmails(env).includes(session.user.email.toLowerCase());
    refusal = {
      email: session.user.email,
      reason: adminEmails(env).length === 0 ? "no_admin" : !listed ? "not_listed" : "not_verified",
    };
  }

  const { erreur, error } = await searchParams;
  let initialError: string | null = null;
  if (erreur) {
    initialError =
      error === "account_not_linked"
        ? "Un compte avec mot de passe existe déjà pour cette adresse, et elle n'est pas encore confirmée : Google ne peut pas s'y rattacher. Connecte-toi avec ton mot de passe puis confirme ton adresse (ou « Mot de passe oublié » sur l'espace client)."
        : "La connexion avec Google n'a pas abouti. Réessaie ou utilise ton mot de passe.";
  }
  return <AdminLoginForm googleEnabled={isGoogleConfigured(env)} refusal={refusal} initialError={initialError} />;
}
