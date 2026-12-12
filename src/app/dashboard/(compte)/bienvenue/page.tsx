import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { OnboardingForm } from "@/components/auth/onboarding-form";
import { TrackOnce } from "@/components/tracking/cookie-banner";
import { getEnv, getSession, isAdminUser } from "@/lib/auth/server";
import { getClientByUserId } from "@/lib/dashboard/server";

export const metadata: Metadata = { title: "Bienvenue — STD35" };

/** Juste après l'inscription (email ou Google) : création de la fiche commerce. */
export default async function BienvenuePage() {
  const session = await getSession();
  if (!session) redirect("/dashboard/connexion");
  const env = await getEnv();
  if (await getClientByUserId(env.DB, session.user.id)) redirect("/dashboard");
  if (isAdminUser(env, session.user)) redirect("/admin");
  return (
    <>
      {/* Compte tout juste créé (email ou Google) : conversion « inscription » pour les pubs TikTok. */}
      <TrackOnce event="CompleteRegistration" once={`inscription_${session.user.id}`} />
      <OnboardingForm defaultOwnerName={session.user.name} email={session.user.email} />
    </>
  );
}
