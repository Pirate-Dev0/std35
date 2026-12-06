"use client";

import { Download } from "lucide-react";
import { useDashboard } from "@/lib/dashboard/store";
import type { InvoiceRecord } from "@/lib/dashboard/types";
import { buttonClass, EmptyState, PageHeader, PriceSticker, ProgressBar, ReceiptRow, Section, Status } from "./ui";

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
            Commencé le 1er octobre 2026, jusqu&apos;au 1er octobre 2027
            {monthsRemaining > 0 ? ` (encore ${monthsRemaining} mois)` : ""}. Ensuite, résiliable chaque mois en un
            clic.
          </p>
          <div className="mt-6 max-w-[384px] space-y-2">
            <ReceiptRow label="Prochain prélèvement" value="1er janv. 2027" />
            <ReceiptRow label="Déjà payé" value={euros(totalPaid)} />
          </div>
        </Section>
      </div>

      <section>
        <div className="flex items-baseline justify-between gap-4 border-b-2 border-dash-fg pb-2">
          <h2 className="font-wide text-[20px] font-bold text-dash-fg">Historique</h2>
          <span className="text-[13px] text-dash-muted">
            {invoices.length} facture{invoices.length > 1 ? "s" : ""}
          </span>
        </div>

        {invoices.length === 0 ? (
          <EmptyState
            title="Aucune facture pour l'instant."
            text="La première arrivera ici le jour du premier prélèvement."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-[15px]">
              <thead>
                <tr className="border-b border-dash-line text-[13px] text-dash-muted">
                  <th className="py-2 pr-6 font-semibold">Numéro</th>
                  <th className="py-2 pr-6 font-semibold">Période</th>
                  <th className="py-2 pr-6 font-semibold">Date</th>
                  <th className="py-2 pr-6 text-right font-semibold">Montant HT</th>
                  <th className="py-2 pr-6 font-semibold">Statut</th>
                  <th className="py-2" />
                </tr>
              </thead>
              <tbody className="divide-y divide-dash-line">
                {invoices.map((inv) => (
                  <tr key={inv.id}>
                    <td className="py-4 pr-6 font-semibold text-dash-fg tabular-nums">{inv.number}</td>
                    <td className="py-4 pr-6 text-dash-fg-2">{inv.periodLabel}</td>
                    <td className="py-4 pr-6 text-dash-muted tabular-nums">{inv.issuedAt}</td>
                    <td className="py-4 pr-6 text-right font-semibold text-dash-fg tabular-nums">{euros(inv.amountHt)}</td>
                    <td className="py-4 pr-6">
                      <Status tone={INVOICE_STATUS[inv.status].tone}>{INVOICE_STATUS[inv.status].label}</Status>
                    </td>
                    <td className="py-4 text-right">
                      <button type="button" onClick={() => handleDownload(inv)} className={buttonClass("ghost")}>
                        <Download className="size-4" />
                        Télécharger
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
