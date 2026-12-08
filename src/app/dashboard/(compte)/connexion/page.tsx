import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { LoginForm } from "@/components/auth/login-form";
import { getEnv, getSession, isGoogleConfigured } from "@/lib/auth/server";

export const metadata: Metadata = { title: "Connexion — STD35" };

const ERRORS: Record<string, string> = {
  google: "La connexion avec Google n'a pas abouti. Réessayez ou utilisez votre email.",
};

export default async function ConnexionPage({ searchParams }: PageProps<"/dashboard/connexion">) {
  if (await getSession()) redirect("/dashboard");
  const { erreur } = await searchParams;
  const env = await getEnv();
  return (
    <LoginForm
      googleEnabled={isGoogleConfigured(env)}
      initialError={typeof erreur === "string" ? (ERRORS[erreur] ?? ERRORS.google) : null}
    />
  );
}
