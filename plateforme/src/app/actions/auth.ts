"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { supabaseConfigured } from "@/lib/supabase/env";
import { safeNext } from "@/lib/safe-next";

type Result = { error?: string; success?: boolean; needsConfirmation?: boolean; email?: string } | undefined;

const NOT_CONFIGURED = "L'espace client n'est pas encore ouvert. Réessayez bientôt.";

function isValidEmail(email: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

function mapError(message: string): string {
  if (message.includes("already registered"))
    return "Cet email est déjà utilisé. Connectez-vous ou réinitialisez votre mot de passe.";
  if (message.includes("Invalid login credentials")) return "Email ou mot de passe incorrect.";
  if (message.includes("Email not confirmed"))
    return "Confirmez votre adresse email avant de vous connecter : saisissez le code reçu par email.";
  if (message.includes("Password should be at least")) return "Le mot de passe doit faire au moins 8 caractères.";
  if (message.includes("New password should be different"))
    return "Le nouveau mot de passe doit être différent de l'ancien.";
  if (message.includes("Auth session missing") || message.includes("session_not_found"))
    return "Lien invalide ou expiré. Demandez-en un nouveau.";
  if (message.includes("rate limit") || message.includes("too many"))
    return "Trop de tentatives. Réessayez dans quelques minutes.";
  return "Une erreur est survenue. Réessayez.";
}

const field = (fd: FormData, key: string) => String(fd.get(key) ?? "").trim();

/* ── Inscription ─────────────────────────────────────────────── */
export async function signUp(formData: FormData): Promise<Result> {
  if (!supabaseConfigured) return { error: NOT_CONFIGURED };
  const name = field(formData, "name");
  const email = field(formData, "email");
  const password = String(formData.get("password") ?? "");

  if (!name) return { error: "Indiquez votre nom." };
  if (!isValidEmail(email)) return { error: "Adresse email invalide." };
  if (password.length < 8) return { error: "Le mot de passe doit faire au moins 8 caractères." };

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: { data: { full_name: name } },
  });
  if (error) return { error: mapError(error.message) };

  // Confirmation par code à 6 chiffres (réglage Supabase « Email OTP Length » = 6) : pas de session tout de suite.
  if (!data.session) return { needsConfirmation: true, email };
  redirect("/bienvenue");
}

/* ── Vérification du code reçu par email ─────────────────────── */
export async function verifyEmailOtp(formData: FormData): Promise<Result> {
  if (!supabaseConfigured) return { error: NOT_CONFIGURED };
  const email = field(formData, "email");
  const token = field(formData, "token");

  if (!isValidEmail(email)) return { error: "Adresse email invalide." };
  if (!/^\d{6}$/.test(token)) return { error: "Le code doit contenir 6 chiffres." };

  const supabase = await createClient();
  const { data, error } = await supabase.auth.verifyOtp({ email, token, type: "email" });
  if (error || !data.session) return { error: "Code invalide ou expiré. Vérifiez le code ou demandez-en un nouveau." };

  redirect("/bienvenue");
}

export async function resendSignupCode(formData: FormData): Promise<Result> {
  if (!supabaseConfigured) return { error: NOT_CONFIGURED };
  const email = field(formData, "email");
  if (!isValidEmail(email)) return { error: "Adresse email invalide." };

  const supabase = await createClient();
  const { error } = await supabase.auth.resend({ type: "signup", email });
  if (error) return { error: mapError(error.message) };
  return { success: true };
}

/* ── Connexion ───────────────────────────────────────────────── */
export async function signIn(formData: FormData): Promise<Result> {
  if (!supabaseConfigured) return { error: NOT_CONFIGURED };
  const email = field(formData, "email");
  const password = String(formData.get("password") ?? "");

  if (!isValidEmail(email)) return { error: "Adresse email invalide." };
  if (!password) return { error: "Le mot de passe est requis." };

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) return { error: mapError(error.message) };

  redirect(safeNext(field(formData, "next")));
}

/* ── Mot de passe oublié ─────────────────────────────────────── */
export async function requestPasswordReset(formData: FormData): Promise<Result> {
  if (!supabaseConfigured) return { error: NOT_CONFIGURED };
  const email = field(formData, "email");
  const origin = field(formData, "origin");

  if (!isValidEmail(email)) return { error: "Adresse email invalide." };
  if (!origin.startsWith("http")) return { error: "Une erreur est survenue. Réessayez." };

  const supabase = await createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${origin}/auth/callback?next=/nouveau-mot-de-passe`,
  });
  if (error) return { error: mapError(error.message) };

  // Même réponse que l'email existe ou non (anti-énumération).
  return { success: true };
}

/* ── Nouveau mot de passe (session de récupération ou depuis les paramètres) ── */
export async function updatePassword(formData: FormData): Promise<Result> {
  if (!supabaseConfigured) return { error: NOT_CONFIGURED };
  const password = String(formData.get("password") ?? "");
  if (password.length < 8) return { error: "Le mot de passe doit faire au moins 8 caractères." };

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Lien invalide ou expiré. Demandez-en un nouveau." };

  const { error } = await supabase.auth.updateUser({ password });
  if (error) return { error: mapError(error.message) };

  if (formData.get("stay")) return { success: true };
  redirect("/dashboard");
}

/* ── Déconnexion ─────────────────────────────────────────────── */
export async function signOut() {
  if (supabaseConfigured) {
    const supabase = await createClient();
    await supabase.auth.signOut();
  }
  redirect("/connexion");
}
