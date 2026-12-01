"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { ACTIVITIES } from "@/lib/espace";

const field = (fd: FormData, key: string, max: number) => String(fd.get(key) ?? "").trim().slice(0, max);

/** Onboarding : crée le commerce du compte connecté (la ligne de suivi du site est créée par un trigger). */
export async function createBusiness(formData: FormData) {
  const name = field(formData, "name", 120);
  const activity = field(formData, "activity", 30);
  if (!name) return { error: "Indiquez le nom de votre commerce." };
  if (!ACTIVITIES.some((a) => a.value === activity)) return { error: "Choisissez votre activité." };

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/connexion?next=/bienvenue");

  const { error } = await supabase.from("businesses").insert({
    owner_id: user.id,
    name,
    activity,
    city: field(formData, "city", 120) || null,
    phone: field(formData, "phone", 40) || null,
    current_website: field(formData, "current_website", 300) || null,
  });
  // 23505 = un commerce existe déjà pour ce compte : on continue vers le dashboard.
  if (error && error.code !== "23505") return { error: "Enregistrement impossible. Réessayez." };

  redirect("/dashboard?welcome=1");
}
