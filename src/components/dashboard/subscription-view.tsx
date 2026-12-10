"use client";

import { useEffect, useState } from "react";
import { ArrowUpRight, Download, Landmark } from "lucide-react";
import { dashboardApi } from "@/lib/dashboard/api";
import { useDashboard } from "@/lib/dashboard/store";
import type { InvoiceRecord } from "@/lib/dashboard/types";
import { euros, formatDate, formatMonth, plural } from "./format";
import { CgvConsent } from "./cgv-consent";
import { useOverlays } from "./overlays";
import {
  Badge,
  buttonClass,
  DataList,
  EmptyState,
  iconButtonClass,
  PageHeader,
  PriceSticker,
  ReceiptRow,
  Section,
  SectionTitle,
  Status,
  type Tone,
} from "./ui";

/**
 * Abonnement : le forfait, le paiement et les factures sur une seule page (comme Stripe, Linear ou Vercel).
 * Remplace les anciennes pages Factures et Moyens de paiement, et reprend la résiliation de Paramètres.
 */

/* Le forfait présenté comme une addition de restaurant, comme sur la landing. */
const INCLUDED_LINES: [string, string][] = [
  ["Création du site", "offerte"],
  ["Hébergement", "compris"],
  ["Nom de domaine à votre nom", "compris"],
  ["HTTPS", "compris"],
  ["3 demandes de modification par jour", "comprises"],
  ["Engagement", "aucun"],
];

const INVOICE_STATUS = {
  paid: { label: "Payée", tone: "ok" },
  open: { label: "En attente", tone: "warn" },
  failed: { label: "Échec", tone: "danger" },
} as const;

/** État affiché à côté de « Paiement », selon l'abonnement Stripe. */
function paymentStatus(subscriptionStatus: string, cancelAt: string, suspended: boolean): { tone: Tone; label: string } {
  if (suspended) return { tone: "danger", label: "Site hors ligne" };
  if (subscriptionStatus === "past_due" || subscriptionStatus === "unpaid") return { tone: "danger", label: "Paiement en échec" };
  if (subscriptionStatus === "canceled") return { tone: "neutral", label: "Terminé" };
  if (cancelAt) return { tone: "warn", label: "Résiliation programmée" };
  return { tone: "ok", label: "Actif" };
}

export function SubscriptionView() {
  const { state, setCancellation, resumeSubscription } = useDashboard();
  const { client, invoices } = state;
  const { toast } = useOverlays();
  const [loading, setLoading] = useState(false);
  const [confirmingCancel, setConfirmingCancel] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [resuming, setResuming] = useState(false);
  const [acceptCgv, setAcceptCgv] = useState(false);

  // Pas de date de début tant que l'abonnement n'a pas démarré (il démarre à la mise en ligne du site).
  const subscribed = client.commitmentStartDate !== "";
  const totalPaid = invoices.filter((i) => i.status === "paid").reduce((sum, i) => sum + i.amountHt, 0);
  const [methodName, methodDetail] = client.paymentMethodLabel
    ? client.paymentMethodLabel.split("·").map((s) => s.trim())
    : ["Aucun pour l'instant", ""];

  const status = paymentStatus(client.subscriptionStatus, client.cancelAt, client.siteSuspended);
  const paymentFailed = status.tone === "danger" && !client.siteSuspended;

  // Retour de Stripe sans payer (?paiement=annule) pendant une reprise : un message, puis on nettoie l'adresse.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("paiement") !== "annule") return;
    toast("Paiement annulé : votre site reste hors ligne tant que l'abonnement n'a pas repris.", "info");
    params.delete("paiement");
    const rest = params.toString();
    window.history.replaceState(null, "", `${window.location.pathname}${rest ? `?${rest}` : ""}`);
  }, [toast]);

  async function resume() {
    setResuming(true);
    const res = await resumeSubscription(acceptCgv);
    if (res.ok && res.redirecting) {
      toast("Redirection vers le paiement sécurisé…", "info");
      return; // le bouton reste désactivé pendant le départ vers Stripe
    }
    setResuming(false);
    if (!res.ok) toast(res.error, "error");
  }

  async function openPortal() {
    setLoading(true);
    const res = await dashboardApi.openStripePortal();
    if (res.url) {
      // Même onglet : le portail Stripe a un bouton « Retour » vers cette page.
      window.location.assign(res.url);
      return;
    }
    setLoading(false);
    toast(res.error ?? "Impossible de joindre le portail de paiement pour le moment.", "error");
  }

  async function changeCancellation(cancel: boolean) {
    setCancelling(true);
    const res = await setCancellation(cancel);
    setCancelling(false);
    setConfirmingCancel(false);
    if (!res.ok) {
      toast(res.error, "error");
      return;
    }
    toast(!cancel ? "Résiliation annulée." : "Résiliation programmée. Votre site reste en ligne jusqu'à la fin du mois payé.");
  }

  function handleDownload(invoice: InvoiceRecord) {
    if (invoice.pdfUrl) {
      window.open(invoice.pdfUrl, "_blank", "noopener,noreferrer");
      return;
    }
    const lines = [
      `FACTURE ${invoice.number}`,
      `Émetteur : STD35 — Sites vitrines en abonnement`,
      `Client : ${client.businessName} (${client.ownerName})`,
      `Email : ${client.email}`,
      `Date d'émission : ${invoice.issuedAt}`,
      `Prestation : ${invoice.periodLabel}`,
      `Montant HT : ${euros(invoice.amountHt)}`,
      `TVA : Non applicable, art. 293 B du CGI`,
      `Statut : ${INVOICE_STATUS[invoice.status].label}`,
      `Moyen de paiement : ${client.paymentMethodLabel}`,
    ].join("\n");
    const url = URL.createObjectURL(new Blob([lines], { type: "text/plain;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = `${invoice.number}.txt`;
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-8">
      <PageHeader title="Abonnement" subtitle="Votre forfait, votre moyen de paiement et vos factures." />

      {client.siteSuspended && (
        <Section
          title="Votre site est hors ligne"
          hint="Votre abonnement est terminé (résiliation ou paiement non reçu). Reprenez-le pour remettre votre site en ligne : vos contenus sont gardés 14 jours après la fin de l'abonnement, puis supprimés."
        >
          <CgvConsent checked={acceptCgv} onChange={setAcceptCgv} />
          <button
            type="button"
            onClick={resume}
            disabled={resuming || !acceptCgv}
            className={`${buttonClass("primary", "sm")} mt-4 w-full sm:w-auto`}
          >
            {resuming ? "Un instant…" : `Remettre mon site en ligne · ${euros(client.monthlyPriceHt)} HT / mois`}
          </button>
        </Section>
      )}

      <div className="grid grid-cols-1 gap-10 lg:grid-cols-2">
        <Section
          title="Votre forfait"
          aside={client.plan === "fondateur" ? <Badge tone="neutral">Client fondateur</Badge> : undefined}
        >
          <div className="space-y-2">
            {INCLUDED_LINES.map(([label, value]) => (
              <ReceiptRow key={label} label={label} value={value} />
            ))}
          </div>
          <div className="mt-4 flex items-center justify-between gap-6 border-t border-dash-line-strong pt-4">
            <div>
              <p className="text-body font-bold text-dash-fg">Total par mois</p>
              <p className="mt-0.5 text-meta text-dash-muted">TVA non applicable, art. 293 B du CGI</p>
              {client.plan === "fondateur" && (
                <p className="mt-0.5 text-meta font-semibold text-dash-fg">Tarif fondateur, bloqué à vie</p>
              )}
            </div>
            <PriceSticker amount={`${client.monthlyPriceHt} €`} unit="HT / mois" />
          </div>
          <p className="mt-4 text-meta text-dash-muted">
            Client STD35 depuis {subscribed ? formatMonth(client.commitmentStartDate) : client.memberSince}.
          </p>
        </Section>

        <Section
          title="Paiement"
          aside={subscribed ? <Status tone={status.tone}>{status.label}</Status> : <Status>Pas encore démarré</Status>}
        >
          {paymentFailed && (
            <p className="mb-4 text-ui font-semibold text-dash-fg">
              Le dernier prélèvement n&apos;est pas passé. Mettez à jour votre moyen de paiement pour garder votre site en
              ligne : Stripe réessaie automatiquement dans les prochains jours.
            </p>
          )}
          {!subscribed ? (
            <DataList
              items={[
                { label: "Premier prélèvement", value: "À la mise en ligne de votre site" },
                { label: "D'ici là", value: "Rien à payer" },
                { label: "Engagement", value: "Aucun : résiliable à tout moment" },
              ]}
            />
          ) : (
            <DataList
              items={[
                {
                  label: "Prochain prélèvement",
                  value: client.nextBillingDate ? (
                    <>
                      <span className="tabular-nums">{euros(client.monthlyPriceHt)}</span> HT le{" "}
                      {formatDate(client.nextBillingDate)}
                    </>
                  ) : client.cancelAt ? (
                    "Aucun, l'abonnement s'arrête"
                  ) : (
                    "—"
                  ),
                },
                ...(client.cancelAt
                  ? [{ label: "Fin de l'abonnement", value: `Le ${formatDate(client.cancelAt, "long")}` }]
                  : []),
                ...(client.siteSuspended ? [{ label: "Site", value: "Hors ligne jusqu'à la reprise de l'abonnement" }] : []),
                {
                  label: "Moyen de paiement",
                  value: (
                    <span className="inline-flex items-center gap-2">
                      <Landmark className="size-4 shrink-0 text-dash-muted" />
                      <span>
                        {methodName}
                        {methodDetail && <span className="text-dash-muted tabular-nums"> · {methodDetail}</span>}
                      </span>
                    </span>
                  ),
                },
              ]}
            />
          )}
          {subscribed && !client.siteSuspended && (
            <button
              type="button"
              onClick={openPortal}
              disabled={loading}
              className={`${buttonClass(paymentFailed ? "primary" : "secondary", "sm")} mt-5 w-full sm:w-auto`}
            >
              {loading ? "Ouverture…" : "Moyen de paiement et factures"}
              <ArrowUpRight className="size-4" />
            </button>
          )}
          <p className="mt-3 text-meta text-dash-muted">
            Les paiements passent par Stripe : STD35 ne voit ni ne garde vos coordonnées bancaires. La facture arrive le
            jour du prélèvement.
          </p>
        </Section>
      </div>

      {/* Factures : tableau sur ordinateur, liste sur mobile */}
      <section>
        <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-1 border-b border-dash-line pb-3">
          <SectionTitle>Factures</SectionTitle>
          <p className="text-meta text-dash-muted">
            {invoices.length} {plural(invoices.length, "facture")} · total payé{" "}
            <strong className="font-semibold text-dash-fg tabular-nums">{euros(totalPaid)}</strong>
          </p>
        </div>

        {invoices.length === 0 ? (
          <EmptyState
            title="Aucune facture pour l'instant."
            text="La première arrivera ici le jour du premier prélèvement."
          />
        ) : (
          <>
            <table className="hidden w-full text-left sm:table">
              <thead>
                <tr className="border-b border-dash-line text-meta text-dash-muted">
                  <th scope="col" className="py-2.5 pr-4 font-medium">
                    Période
                  </th>
                  <th scope="col" className="py-2.5 pr-4 font-medium">
                    Émise le
                  </th>
                  <th scope="col" className="py-2.5 pr-4 font-medium">
                    Numéro
                  </th>
                  <th scope="col" className="py-2.5 pr-6 text-right font-medium">
                    Montant HT
                  </th>
                  <th scope="col" className="py-2.5 pr-4 font-medium">
                    Statut
                  </th>
                  <th scope="col" className="w-10 py-2.5">
                    <span className="sr-only">Télécharger</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-dash-line text-ui">
                {invoices.map((inv) => {
                  const status = INVOICE_STATUS[inv.status];
                  return (
                    <tr key={inv.id}>
                      <td className="py-3 pr-4 font-semibold text-dash-fg">{periodOf(inv)}</td>
                      <td className="py-3 pr-4 text-dash-muted tabular-nums">{inv.issuedAt}</td>
                      <td className="py-3 pr-4 text-dash-muted tabular-nums">{inv.number}</td>
                      <td className="py-3 pr-6 text-right font-semibold text-dash-fg tabular-nums">
                        {euros(inv.amountHt)}
                      </td>
                      <td className="py-3 pr-4">
                        <Badge tone={status.tone} dot>
                          {status.label}
                        </Badge>
                      </td>
                      <td className="py-2 text-right">
                        <button
                          type="button"
                          onClick={() => handleDownload(inv)}
                          aria-label={`Télécharger la facture ${inv.number}`}
                          title="Télécharger"
                          className={iconButtonClass()}
                        >
                          <Download className="size-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>

            <ul className="divide-y divide-dash-line sm:hidden">
              {invoices.map((inv) => {
                const status = INVOICE_STATUS[inv.status];
                return (
                  <li key={inv.id} className="flex items-center gap-3 py-3">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-baseline justify-between gap-3">
                        <p className="truncate text-ui font-semibold text-dash-fg">{periodOf(inv)}</p>
                        <p className="shrink-0 text-ui font-semibold text-dash-fg tabular-nums">
                          {euros(inv.amountHt)}
                        </p>
                      </div>
                      <div className="mt-1 flex items-center justify-between gap-3">
                        <p className="truncate text-meta text-dash-muted tabular-nums">
                          {inv.issuedAt} · {inv.number}
                        </p>
                        <Badge tone={status.tone} dot>
                          {status.label}
                        </Badge>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDownload(inv)}
                      aria-label={`Télécharger la facture ${inv.number}`}
                      className={iconButtonClass()}
                    >
                      <Download className="size-4" />
                    </button>
                  </li>
                );
              })}
            </ul>
          </>
        )}
      </section>

      {subscribed && client.subscriptionStatus !== "canceled" && !client.siteSuspended && (
        <Section
          title="Résiliation"
          hint={
            client.cancelAt
              ? `Résiliation programmée : votre abonnement s'arrête le ${formatDate(client.cancelAt, "long")}. Votre site reste en ligne jusque-là.`
              : "Sans engagement : l'arrêt prend effet à la fin du mois déjà payé, sans autre prélèvement. Votre site passe ensuite hors ligne ; vos contenus sont gardés 14 jours pour que vous puissiez le remettre en ligne en reprenant l'abonnement."
          }
        >
          {client.cancelAt ? (
            <button
              type="button"
              onClick={() => changeCancellation(false)}
              disabled={cancelling}
              className={`${buttonClass("secondary", "sm")} w-full sm:w-auto`}
            >
              {cancelling ? "Un instant…" : "Garder mon abonnement"}
            </button>
          ) : confirmingCancel ? (
            <div className="space-y-3">
              <p className="text-ui text-dash-fg">
                Votre site restera en ligne jusqu&apos;à la fin du mois déjà payé, puis l&apos;abonnement s&apos;arrêtera et le
                site passera hors ligne.
              </p>
              <div className="flex flex-col gap-3 *:w-full sm:flex-row sm:flex-wrap sm:*:w-auto">
                <button
                  type="button"
                  onClick={() => changeCancellation(true)}
                  disabled={cancelling}
                  className={buttonClass("danger", "sm")}
                >
                  {cancelling ? "Un instant…" : "Confirmer la résiliation"}
                </button>
                <button type="button" onClick={() => setConfirmingCancel(false)} className={buttonClass("secondary", "sm")}>
                  Garder mon abonnement
                </button>
              </div>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmingCancel(true)}
              className={`${buttonClass("danger", "sm")} w-full sm:w-auto`}
            >
              Résilier votre contrat
            </button>
          )}
        </Section>
      )}
    </div>
  );
}

/** « Décembre 2026 · Abonnement mensuel » → « Décembre 2026 ». */
function periodOf(invoice: InvoiceRecord) {
  return invoice.periodLabel.split("·")[0]?.trim() ?? invoice.periodLabel;
}
