"use client";

import { Check, Download, FileText } from "lucide-react";
import { useDashboard } from "@/lib/dashboard/store";
import { commitmentEnd, formatDay } from "@/lib/dashboard/format";
import type { InvoiceRecord } from "@/lib/dashboard/types";
import { cn } from "@/lib/utils";
import { EmptyState, PageHeader, PriceSticker, ProgressBar, ReceiptRow, Section } from "./ui";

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

const euros = (value: number) => `${value.toFixed(2).replace(".", ",")} €`;

export function InvoicesView() {
  const { state } = useDashboard();
  const { client, invoices } = state;
  const commitmentPct = Math.round((client.monthsCompleted / client.commitmentMonths) * 100);
  const monthsRemaining = Math.max(0, client.commitmentMonths - client.monthsCompleted);
  const subscribed = client.commitmentStartDate !== "";
  const nextBilling = formatDay(client.nextBillingDate, true);
  const totalPaid = invoices.filter((i) => i.status === "paid").reduce((sum, i) => sum + i.amountHt, 0);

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
    <div className="space-y-12">
      <PageHeader title="Factures" subtitle="Votre forfait et toutes vos factures mensuelles." />

      <div className="grid grid-cols-1 gap-12 lg:grid-cols-2">
        <Section title="Votre forfait">
          <div className="space-y-2">
            {INCLUDED_LINES.map(([label, value]) => (
              <ReceiptRow key={label} label={label} value={value} />
            ))}
          </div>
          <div className="mt-4 flex items-center justify-between gap-6 border-t-2 border-dash-fg pt-4">
            <div>
              <p className="text-[15px] font-bold text-dash-fg">Total par mois</p>
              <p className="mt-1 text-[13px] text-dash-muted">TVA non applicable, art. 293 B du CGI</p>
              {client.plan === "fondateur" && (
                <p className="mt-1 text-[13px] font-semibold text-dash-fg">Tarif fondateur, bloqué à vie</p>
              )}
            </div>
            <PriceSticker amount={`${client.monthlyPriceHt} €`} unit="HT / mois" />
          </div>
        </Section>

        <Section title="Engagement">
          <div className="max-w-[384px]">
            <div className="mb-2 flex items-baseline justify-between text-[13px]">
              <span className="text-dash-muted">{client.commitmentMonths} mois</span>
              <span className="font-semibold text-dash-fg tabular-nums">
                mois {client.monthsCompleted} sur {client.commitmentMonths}
              </span>
            </div>
            <ProgressBar value={commitmentPct} />
          </div>
          <p className="mt-4 max-w-[480px] text-[15px] leading-relaxed text-dash-muted">
            {subscribed ? (
              <>
                Commencé le {formatDay(client.commitmentStartDate)}, jusqu&apos;au{" "}
                {commitmentEnd(client.commitmentStartDate, client.commitmentMonths)}
                {monthsRemaining > 0 ? ` (encore ${monthsRemaining} mois)` : ""}. Ensuite, résiliable chaque mois en un
                clic.
              </>
            ) : (
              <>
                L&apos;engagement de {client.commitmentMonths} mois démarre à la mise en ligne de votre site. Rien à
                payer avant.
              </>
            )}
          </p>
          <div className="mt-6 max-w-[384px] space-y-2">
            <ReceiptRow label="Prochain prélèvement" value={nextBilling || "Après la mise en ligne"} />
          </div>
        </Section>
      </div>

      {/* Historique : carte blanche à ombre bleutée, une ligne par facture (rien ne défile sur mobile) */}
      <section className="overflow-hidden rounded-[20px] border border-dash-line bg-dash-card shadow-[0_12px_32px_-16px_rgb(31_91_255/0.35)]">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-dash-line px-6 py-4">
          <div className="flex items-center gap-4">
            <h2 className="font-wide text-[20px] font-bold text-dash-fg">Historique</h2>
            <span className="rounded-full bg-dash-accent/10 px-2 py-1 text-[13px] font-semibold text-dash-accent tabular-nums">
              {invoices.length} facture{invoices.length > 1 ? "s" : ""}
            </span>
          </div>
          <span className="text-[13px] text-dash-muted">
            Total payé <strong className="text-dash-fg tabular-nums">{euros(totalPaid)}</strong>
          </span>
        </div>

        {invoices.length === 0 ? (
          <EmptyState
            className="px-6"
            title="Aucune facture pour l'instant."
            text="La première arrivera ici le jour du premier prélèvement."
          />
        ) : (
          <ul>
            {invoices.map((inv) => {
              const [period] = inv.periodLabel.split("·").map((x) => x.trim());
              const status = INVOICE_STATUS[inv.status];
              return (
                <li
                  key={inv.id}
                  className="flex items-center gap-4 border-b border-dash-line px-4 py-4 transition-colors last:border-b-0 hover:bg-dash-accent/[0.03] sm:px-6"
                >
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-[12px] bg-dash-accent/10 text-dash-accent">
                    <FileText className="size-5" />
                  </span>

                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[15px] font-semibold text-dash-fg">{period}</p>
                    <p className="truncate text-[13px] text-dash-muted tabular-nums">
                      {inv.issuedAt} · {inv.number}
                    </p>
                  </div>

                  <div className="flex shrink-0 flex-col items-end gap-1">
                    <span className="text-[15px] font-bold text-dash-fg tabular-nums">{euros(inv.amountHt)}</span>
                    <span
                      className={cn(
                        "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[12px] font-semibold",
                        status.tone === "ok" && "bg-dash-ok-soft text-dash-ok-fg",
                        status.tone === "warn" && "bg-dash-warn-soft text-dash-warn-fg",
                        status.tone === "danger" && "bg-dash-danger-soft text-dash-danger-fg"
                      )}
                    >
                      {status.tone === "ok" && <Check className="size-3" strokeWidth={3} />}
                      {status.label}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleDownload(inv)}
                    aria-label={`Télécharger la facture ${inv.number}`}
                    title="Télécharger"
                    className="flex size-10 shrink-0 items-center justify-center rounded-full text-dash-accent transition-colors hover:bg-dash-accent/10"
                  >
                    <Download className="size-5" />
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
