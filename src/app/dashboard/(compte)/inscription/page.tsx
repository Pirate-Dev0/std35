import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { SignupForm } from "@/components/auth/signup-form";
import { getEnv, getSession, isGoogleConfigured } from "@/lib/auth/server";

export const metadata: Metadata = { title: "Créer mon espace client — STD35" };

export default async function InscriptionPage() {
  if (await getSession()) redirect("/dashboard");
  const env = await getEnv();
  return <SignupForm googleEnabled={isGoogleConfigured(env)} />;
}
