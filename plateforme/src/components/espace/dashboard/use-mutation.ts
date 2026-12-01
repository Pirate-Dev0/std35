"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

/**
 * Lance une écriture Supabase côté navigateur (la RLS protège les données), puis recharge
 * les données du dashboard (rendu serveur) avec router.refresh().
 */
export function useMutation() {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const run = (fn: () => Promise<string | null | void>, okMessage?: string) => {
    setError(null);
    setSuccess(null);
    startTransition(async () => {
      try {
        const err = await fn();
        if (err) {
          setError(err);
          return;
        }
        if (okMessage) setSuccess(okMessage);
        router.refresh();
      } catch {
        setError("Connexion impossible. Vérifiez votre réseau et réessayez.");
      }
    });
  };

  return { run, pending, error, success, setError, setSuccess };
}

/** Message lisible à partir d'une erreur Postgres (les triggers lèvent des messages en français). */
export function dbError(err: { message?: string; code?: string } | null, fallback = "Enregistrement impossible. Réessayez.") {
  if (!err) return null;
  // P0001 = raise exception de nos fonctions SQL : message déjà rédigé pour le client.
  if (err.code === "P0001" && err.message) return err.message;
  return fallback;
}
