import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { LoginForm } from "@/components/auth/login-form";
import { getEnv, getSession, isGoogleConfigured } from "@/lib/auth/server";

export const metadata: Metadata = { title: "Connexion — STD35" };

const ERRORS: Record<string, string> = {
  google: "La connexion avec Google n'a pas abouti. Réessayez ou utilisez votre email.",
  // Code renvoyé par Better Auth (paramètre error) : compte mot de passe existant, adresse pas confirmée.
  account_not_linked:
    "Un compte existe déjà avec cette adresse. Connectez-vous avec votre mot de passe (ou « Mot de passe oublié ? »), puis confirmez votre adresse dans Paramètres pour pouvoir utiliser Google.",
};

export default async function ConnexionPage({ searchParams }: PageProps<"/dashboard/connexion">) {
  if (await getSession()) redirect("/dashboard");
  const { erreur, error } = await searchParams;
  const env = await getEnv();
  return (
    <LoginForm
      googleEnabled={isGoogleConfigured(env)}
      initialError={
        typeof erreur === "string"
          ? ((typeof error === "string" && ERRORS[error]) || ERRORS[erreur] || ERRORS.google)
          : null
      }
    />
  );
}
