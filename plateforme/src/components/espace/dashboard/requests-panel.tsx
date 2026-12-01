"use client";

import { useState } from "react";
import { Alert } from "@/components/espace/auth-ui";
import { createClient } from "@/lib/supabase/client";
import { REQUEST_STATUS, frDate, type RequestKind } from "@/lib/espace";
import type { DashboardProps } from "./dashboard";
import { dbError, useMutation } from "./use-mutation";

/** Formulaire de demande (retouche pendant l'aperçu, modification une fois en ligne). Le quota est vérifié en base. */
export function RequestForm({
  kind,
  businessId,
  quotaText,
  compact,
}: {
  kind: RequestKind;
  businessId: string;
  quotaText: string;
  compact?: boolean;
}) {
  const [message, setMessage] = useState("");
  const [open, setOpen] = useState(!compact);
  const { run, pending, error, success } = useMutation();

  const send = () =>
    run(
      async () => {
        if (message.trim().length < 3)
          return "Décrivez ce que vous voulez changer.";
        const { error } = await createClient()
          .from("change_requests")
          .insert({ business_id: businessId, kind, message: message.trim() });
        if (error) return dbError(error, "Envoi impossible. Réessayez.");
        setMessage("");
        setOpen(!compact);
      },
      kind === "retouche"
        ? "Retouches envoyées : on revient vers vous avec un nouvel aperçu."
        : "Demande envoyée, on s'en occupe.",
    );

  if (!open)
    return (
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 10,
          flexWrap: "wrap",
        }}
      >
        <button className="btn btn-ghost btn-sm" onClick={() => setOpen(true)}>
          Demander des retouches
        </button>
        <span className="quota">{quotaText}</span>
        {success && <Alert tone="ok">{success}</Alert>}
      </div>
    );

  return (
    <div className="fld">
      <label htmlFor={`req-${kind}`} className="lbl">
        {kind === "retouche" ? "Qu'est-ce qu'on change ?" : "Votre demande"}
      </label>
      <textarea
        id={`req-${kind}`}
        className="ta"
        value={message}
        onChange={(e) => setMessage(e.target.value)}
        placeholder={
          kind === "retouche"
            ? "Ex. : mettre la photo du burger en premier, changer le prix du menu enfant…"
            : "Ex. : nouveau plat du jour, horaires d'été, nouvelles photos (envoyez-les dans Mon contenu)…"
        }
        maxLength={4000}
        disabled={pending}
      />
      {error && <Alert>{error}</Alert>}
      {success && <Alert tone="ok">{success}</Alert>}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 10,
          flexWrap: "wrap",
        }}
      >
        <button className="btn btn-primary" onClick={send} disabled={pending}>
          {pending ? "Envoi…" : "Envoyer la demande"}
        </button>
        {compact && (
          <button
            className="btn btn-ghost"
            onClick={() => setOpen(false)}
            disabled={pending}
          >
            Annuler
          </button>
        )}
        <span className="quota">{quotaText}</span>
      </div>
    </div>
  );
}

export function RequestsPanel({ business, site, requests }: DashboardProps) {
  const retouches = requests.filter((r) => r.kind === "retouche").length;
  const monthKey = (d: Date) =>
    d.toLocaleDateString("fr-FR", {
      month: "numeric",
      year: "numeric",
      timeZone: "Europe/Paris",
    });
  const thisMonth = requests.filter(
    (r) =>
      r.kind === "modification" &&
      monthKey(new Date(r.created_at)) === monthKey(new Date()),
  ).length;
  const monthName = new Date().toLocaleDateString("fr-FR", {
    month: "long",
    timeZone: "Europe/Paris",
  });

  return (
    <>
      <div className="hello">
        <h1>Modifications</h1>
        <p>
          2 séries de retouches pendant l&apos;aperçu, puis 1 modification par
          mois une fois le site en ligne.
        </p>
      </div>
      <div className="grid-main">
        <section className="card" aria-labelledby="req-h">
          <div className="card-h">
            <h2 id="req-h">Nouvelle demande</h2>
          </div>
          <div className="card-b">
            {site.status === "en_ligne" ? (
              thisMonth < 1 ? (
                <RequestForm
                  kind="modification"
                  businessId={business.id}
                  quotaText={`1 modification comprise en ${monthName}`}
                />
              ) : (
                <Alert tone="info">
                  Vous avez utilisé votre modification de {monthName}. La
                  prochaine sera disponible le 1er du mois prochain.
                </Alert>
              )
            ) : site.status === "apercu" ? (
              retouches < 2 ? (
                <RequestForm
                  kind="retouche"
                  businessId={business.id}
                  quotaText={`${2 - retouches} série${2 - retouches > 1 ? "s" : ""} de retouches restante${2 - retouches > 1 ? "s" : ""}`}
                />
              ) : (
                <Alert tone="info">
                  Les 2 séries de retouches comprises ont été utilisées. Validez
                  l&apos;aperçu depuis la vue d&apos;ensemble.
                </Alert>
              )
            ) : (
              <p className="hint" style={{ fontSize: 14 }}>
                Pendant la création, ajoutez vos précisions directement dans{" "}
                <b>Mon contenu</b>. Les retouches s&apos;ouvrent à l&apos;aperçu
                (2 séries comprises), puis une modification par mois une fois le
                site en ligne.
              </p>
            )}
          </div>
        </section>

        <section className="card" aria-labelledby="hist-h">
          <div className="card-h">
            <h3 id="hist-h">Historique</h3>
          </div>
          <div className="card-b">
            {requests.length === 0 ? (
              <div className="empty">Aucune demande pour le moment.</div>
            ) : (
              <div className="req">
                {requests.map((r) => {
                  const s = REQUEST_STATUS[r.status];
                  return (
                    <article key={r.id} className="req-item">
                      <div className="req-head">
                        <b>
                          {r.kind === "retouche" ? "Retouche" : "Modification"}
                        </b>
                        <span>{frDate(r.created_at)}</span>
                        <span className={`pill ${s.tone}`}>{s.label}</span>
                      </div>
                      <p className="req-msg" style={{ margin: 0 }}>
                        {r.message}
                      </p>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        </section>
      </div>
    </>
  );
}
