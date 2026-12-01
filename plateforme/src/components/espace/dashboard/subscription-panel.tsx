"use client";

import { Alert } from "@/components/espace/auth-ui";
import { IcoCheck } from "@/components/espace/icons";
import { frDate } from "@/lib/espace";
import type { DashboardProps } from "./dashboard";

const SUB_STATUS: Record<string, { label: string; tone: string }> = {
  active: { label: "Actif", tone: "green" },
  trialing: { label: "Actif", tone: "green" },
  past_due: { label: "Paiement en retard", tone: "red" },
  unpaid: { label: "Impayé", tone: "red" },
  canceled: { label: "Résilié", tone: "" },
  incomplete: { label: "Paiement à finaliser", tone: "amber" },
};

export function SubscriptionPanel({ site, subscription }: DashboardProps) {
  const status = subscription?.status
    ? (SUB_STATUS[subscription.status] ?? {
        label: subscription.status,
        tone: "",
      })
    : null;

  return (
    <>
      <div className="hello">
        <h1>Abonnement</h1>
        <p>Un seul abonnement, tout compris. Prix annoncé hors taxes.</p>
      </div>

      <div className="grid-main">
        <section className="card" aria-labelledby="sub-h">
          <div className="card-h">
            <h2 id="sub-h">
              Formule {site.founder ? "fondateur" : "Site pro"}
            </h2>
            {status && (
              <span className={`pill ${status.tone} right`}>
                {status.label}
              </span>
            )}
          </div>
          <div className="card-b">
            <div className="offer-price">
              35 € <small>HT / mois</small>
            </div>
            <ul className="incl">
              {[
                "Création du site offerte",
                "Hébergement, nom de domaine (à votre nom) et HTTPS",
                "Site adapté au mobile, bouton appeler ou réserver",
                "Visibilité Google",
                "1 modification par mois (menu, horaires ou photos)",
              ].map((t) => (
                <li key={t}>
                  <IcoCheck size={14} /> {t}
                </li>
              ))}
            </ul>

            {subscription?.status ? (
              <dl className="kv" style={{ marginTop: 20 }}>
                {subscription.current_period_end && (
                  <>
                    <dt>Prochain prélèvement</dt>
                    <dd>{frDate(subscription.current_period_end)}</dd>
                  </>
                )}
                {subscription.commitment_end && (
                  <>
                    <dt>Fin de l&apos;engagement</dt>
                    <dd>{frDate(subscription.commitment_end)}</dd>
                  </>
                )}
              </dl>
            ) : (
              <div style={{ marginTop: 20 }}>
                <Alert tone="info">
                  {site.founder
                    ? "Rien à payer pour l'instant : en tant que client fondateur, votre abonnement démarre une fois le site en ligne et validé."
                    : "Votre abonnement n'est pas encore activé. On vous envoie le lien de paiement au bon moment, rien n'est prélevé sans votre accord."}
                </Alert>
              </div>
            )}
          </div>
        </section>

        <aside className="card" aria-labelledby="cond-h">
          <div className="card-h">
            <h3 id="cond-h">Conditions</h3>
          </div>
          <div className="card-b">
            <ul className="incl" style={{ marginTop: 0 }}>
              <li>Engagement de 12 mois, puis résiliable chaque mois.</li>
              <li>Prélèvement automatique par carte ou SEPA.</li>
              {site.founder && <li>Prix fondateur bloqué à vie.</li>}
              <li>
                Factures, carte bancaire et résiliation se gèreront depuis cette
                page.
              </li>
            </ul>
            <button
              className="btn"
              style={{ marginTop: 16 }}
              disabled
              title="Disponible prochainement"
            >
              Gérer mon abonnement
            </button>
          </div>
        </aside>
      </div>
    </>
  );
}
