"use client";

/** Client Better Auth côté navigateur (même origine : routes /api/auth/*). */
import { createAuthClient } from "better-auth/react";

export const authClient = createAuthClient();

/** Messages d'erreur Better Auth traduits pour les commerçants. */
const ERROR_MESSAGES: Record<string, string> = {
  INVALID_EMAIL_OR_PASSWORD: "Email ou mot de passe incorrect.",
  USER_ALREADY_EXISTS: "Un compte existe déjà avec cet email. Connectez-vous plutôt.",
  USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL: "Un compte existe déjà avec cet email. Connectez-vous plutôt.",
  PASSWORD_TOO_SHORT: "Le mot de passe doit faire au moins 8 caractères.",
  PASSWORD_TOO_LONG: "Le mot de passe est trop long.",
  INVALID_EMAIL: "Adresse email invalide.",
  INVALID_PASSWORD: "Mot de passe incorrect.",
  INVALID_TOKEN: "Ce lien n'est plus valable. Refaites une demande.",
  EMAIL_NOT_VERIFIED: "Confirmez d'abord votre adresse email (lien reçu par email).",
  CREDENTIAL_ACCOUNT_NOT_FOUND: "Ce compte se connecte avec Google : utilisez le bouton Google.",
  SESSION_EXPIRED: "Par sécurité, reconnectez-vous puis recommencez.",
  FAILED_TO_UNLINK_LAST_ACCOUNT: "Impossible : c'est votre seul moyen de connexion.",
  ACCOUNT_NOT_FOUND: "Compte introuvable.",
};

export function authErrorMessage(
  error: { code?: string; message?: string; status?: number } | null | undefined,
  fallback = "Une erreur est survenue. Réessayez."
) {
  if (!error) return fallback;
  if (error.status === 429) return "Trop de tentatives. Patientez une minute puis réessayez.";
  if (error.code && ERROR_MESSAGES[error.code]) return ERROR_MESSAGES[error.code];
  // Messages déjà rédigés en français côté serveur (ex. suppression bloquée par l'abonnement).
  if (error.message && /[éèàç]|abonnement/i.test(error.message)) return error.message;
  return fallback;
}
