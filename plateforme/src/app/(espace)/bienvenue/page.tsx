import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { site } from "@/config/site";
import { createClient } from "@/lib/supabase/server";
import { identity } from "@/lib/espace";
import { OnboardingForm } from "./onboarding-form";

export const metadata: Metadata = { title: `Bienvenue — ${site.name}` };

export default async function BienvenuePage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/connexion?next=/bienvenue");

  const { data: business } = await supabase.from("businesses").select("id").maybeSingle();
  if (business) redirect("/dashboard");

  const { firstName } = identity(String(user.user_metadata?.full_name ?? ""), user.email ?? "");
  return <OnboardingForm firstName={firstName} />;
}
