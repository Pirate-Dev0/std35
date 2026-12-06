"use client";

import { useState } from "react";
import { ArrowUpRight, Download, Landmark } from "lucide-react";
import { dashboardApi } from "@/lib/dashboard/api";
import { useDashboard } from "@/lib/dashboard/store";
import type { InvoiceRecord } from "@/lib/dashboard/types";
import { addMonths, euros, formatDate, formatMonth, plural } from "./format";
import { useOverlays } from "./overlays";
import {
  Badge,
  buttonClass,
  DataList,
  EmptyState,
  iconButtonClass,
  PageHeader,
  PriceSticker,
  ProgressBar,
  ReceiptRow,
  Section,
  SectionTitle,
  Status,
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
];

const INVOICE_STATUS = {
  paid: { label: "Payée", tone: "ok" },
  open: { label: "En attente", tone: "warn" },
  failed: { label: "Échec", tone: "danger" },
} as const;

export function SubscriptionView() {
  const { state } = useDashboard();
  const { client, invoices } = state;
  const { toast } = useOverlays();
  const [loading, setLoading] = useState(false);

  // Pas de date de début tant que l'abonnement n'a pas démarré (il démarre à la mise en ligne du site).
  const subscribed = client.commitmentStartDate !== "";
  const commitmentPct = Math.round((client.monthsCompleted / client.commitmentMonths) * 100);
  const monthsRemaining = Math.max(0, client.commitmentMonths - client.monthsCompleted);
  const committed = monthsRemaining > 0;
  const commitmentEnd = subscribed ? addMonths(client.commitmentStartDate, client.commitmentMonths) : "";
  const totalPaid = invoices.filter((i) => i.status === "paid").reduce((sum, i) => sum + i.amountHt, 0);
  const [methodName, methodDetail] = client.paymentMethodLabel
    ? client.paymentMethodLabel.split("·").map((s) => s.trim())
    : ["Aucun pour l'instant", ""];

  async function openPortal() {
    setLoading(true);
    try {
      const res = await dashboardApi.openStripePortal();
      if (res.url) {
        window.open(res.url, "_blank", "noopener,noreferrer");
      } else {
        toast("Le changement de moyen de paiement arrive bientôt : écrivez-nous en attendant.", "info");
      }
    } catch {
      toast("Impossible de joindre le portail de paiement pour le moment.", "error");
    } finally {
      setLoading(false);
    }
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
          aside={subscribed ? <Status tone="ok">Actif</Status> : <Status>Pas encore démarré</Status>}
        >
          {!subscribed ? (
            <DataList
              items={[
                { label: "Premier prélèvement", value: "À la mise en ligne de votre site" },
                { label: "D'ici là", value: "Rien à payer" },
                { label: "Engagement", value: `${client.commitmentMonths} mois à partir de la mise en ligne` },
              ]}
            />
          ) : (
            <DataList
              items={[
                {
                  label: "Prochain prélèvement",
                  value: (
                    <>
                      <span className="tabular-nums">{euros(client.monthlyPriceHt)}</span> HT le{" "}
                      {formatDate(client.nextBillingDate)}
                    </>
                  ),
                },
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
                {
                  label: "Engagement",
                  value: (
                    <div className="max-w-[280px]">
                      <span className="tabular-nums">
                        Mois {client.monthsCompleted} sur {client.commitmentMonths}
                      </span>
                      <ProgressBar value={commitmentPct} label="Engagement" className="mt-2" />
                      <span className="mt-1.5 block text-meta font-normal text-dash-muted">
                        Jusqu&apos;au {formatDate(commitmentEnd, "long")}
                        {committed ? ` (encore ${monthsRemaining} mois)` : ""}
                      </span>
                    </div>
                  ),
                },
              ]}
            />
          )}
          {subscribed && (
            <button
              type="button"
              onClick={openPortal}
              disabled={loading}
              className={`${buttonClass("secondary", "sm")} mt-5`}
            >
              Changer de moyen de paiement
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

      {subscribed && (
        <Section
          title="Résiliation"
          hint={
            committed
              ? `Engagement de ${client.commitmentMonths} mois en cours : résiliable à partir du ${formatDate(commitmentEnd, "long")}, puis à tout moment, en un clic.`
              : "Sans engagement : vous pouvez résilier à tout moment."
          }
        >
          {!committed && (
            <button type="button" className={buttonClass("danger", "sm")}>
              Résilier mon abonnement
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
