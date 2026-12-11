"use client";

import { useState } from "react";

/** Formulaire de la liste d'attente « Bientôt pour votre métier » (encadré des articles « metiers »). */
export function WaitlistForm({ source }: { source: string }) {
  const [state, setState] = useState<"idle" | "sending" | "done" | "error">("idle");
  const [error, setError] = useState("");

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    setState("sending");
    setError("");
    const res = await fetch("/api/liste-attente", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: form.get("email"), metier: form.get("metier"), site: form.get("site"), source }),
    }).catch(() => null);
    const data = (await res?.json().catch(() => null)) as { ok?: boolean; error?: string } | null;
    if (data?.ok) return setState("done");
    setState("error");
    setError(data?.error ?? "Envoi impossible, réessayez dans un instant.");
  }

  if (state === "done") {
    return <p className="wl-done" role="status">C&apos;est noté : on vous écrit dès que STD35 s&apos;ouvre à votre métier.</p>;
  }

  return (
    <form className="wl" onSubmit={submit}>
      <label>
        <span>Votre métier</span>
        <input name="metier" type="text" placeholder="Coiffeur, boulangerie, garage…" maxLength={80} autoComplete="organization-title" />
      </label>
      <label>
        <span>Votre email</span>
        <input name="email" type="email" required placeholder="vous@exemple.fr" autoComplete="email" />
      </label>
      {/* Champ piège pour les robots, invisible pour les visiteurs */}
      <input name="site" type="text" tabIndex={-1} autoComplete="off" aria-hidden="true" className="wl-trap" />
      <button type="submit" className="cta" disabled={state === "sending"}>
        {state === "sending" ? "Envoi…" : "Me prévenir"}
      </button>
      {state === "error" ? <p className="wl-error" role="alert">{error}</p> : null}
    </form>
  );
}
