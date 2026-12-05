"use client";

import { Check, Download, FileText, Sparkles } from "lucide-react";
import { useDashboard } from "@/lib/dashboard/store";
import type { InvoiceRecord } from "@/lib/dashboard/types";
import { cn } from "@/lib/utils";
import { Badge, buttonClass, Card, CardHint, CardTitle, EmptyState, PageHeader, ProgressBar } from "./ui";

const INCLUDED_FEATURES = [
  "Création complète offerte",
  "Hébergement rapide et sécurisé",
  "Nom de domaine à votre nom",
  "Certificat HTTPS inclus",
  "Adapté iPhone, Android & ordinateur",
  "1 modification par mois",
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
    <div className="space-y-8">
      <PageHeader title="Factures" subtitle="Votre abonnement STD35 et toutes vos factures mensuelles." />

      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <CardTitle
            aside={
              <div className="flex flex-wrap justify-end gap-1.5">
                <Badge tone="ok" dot>
                  Actif
                </Badge>
                {client.plan === "fondateur" && (
                  <Badge tone="accent">
                    <Sparkles className="size-3" />
                    Tarif bloqué à vie
                  </Badge>
                )}
              </div>
            }
          >
            Forfait STD35 tout compris
          </CardTitle>
          <p className="mt-3 text-[34px] font-semibold tracking-[-0.035em] text-dash-fg tabular-nums">
            {client.monthlyPriceHt} €
            <span className="ml-1.5 text-[13px] font-normal tracking-normal text-dash-muted">HT / mois</span>
          </p>
          <CardHint className="mt-0">TVA non applicable, art. 293 B du CGI</CardHint>

          <div className="mt-5 grid grid-cols-1 gap-2.5 border-t border-dash-line pt-5 sm:grid-cols-2">
            {INCLUDED_FEATURES.map((feat) => (
              <div key={feat} className="flex items-center gap-2.5 text-[13px] text-dash-fg-2">
                <span className="flex size-[18px] shrink-0 items-center justify-center rounded-full bg-dash-ok-soft text-dash-ok-fg">
                  <Check className="size-3" strokeWidth={3} />
                </span>
                {feat}
              </div>
            ))}
          </div>
        </Card>

        <Card className="lg:col-span-5">
          <CardTitle>Engagement</CardTitle>
          <div className="mt-4 mb-1.5 flex items-baseline justify-between text-[12.5px]">
            <span className="text-dash-muted">{client.commitmentMonths} mois</span>
            <span className="font-medium text-dash-fg tabular-nums">
              Mois {client.monthsCompleted} / {client.commitmentMonths}
            </span>
          </div>
          <ProgressBar value={commitmentPct} />
          <CardHint className="mt-3">
            Début le 1er octobre 2026 · fin d&apos;engagement le 1er octobre 2027
            {monthsRemaining > 0 ? ` (${monthsRemaining} mois restants).` : "."} Ensuite, résiliable en un clic
            chaque mois.
          </CardHint>
          <div className="mt-4 grid grid-cols-2 gap-2.5 border-t border-dash-line pt-4">
            <div>
              <p className="text-[12px] text-dash-muted">Prochain prélèvement</p>
              <p className="mt-0.5 text-[14px] font-semibold text-dash-fg">1er janv. 2027</p>
            </div>
            <div>
              <p className="text-[12px] text-dash-muted">Total payé</p>
              <p className="mt-0.5 text-[14px] font-semibold text-dash-fg tabular-nums">{euros(totalPaid)}</p>
            </div>
          </div>
        </Card>
      </div>

      <Card flush>
        <div className="flex items-center justify-between gap-3 px-5 pt-5 pb-4">
          <div>
            <CardTitle>Historique</CardTitle>
            <CardHint className="mt-0.5">Au format comptable, à transmettre tel quel.</CardHint>
          </div>
          <Badge>{invoices.length} factures</Badge>
        </div>

        {invoices.length === 0 && (
          <div className="border-t border-dash-line">
            <EmptyState
              icon={FileText}
              title="Aucune facture pour l'instant"
              text="Votre première facture apparaîtra ici le jour du premier prélèvement."
            />
          </div>
        )}
        <div className={cn("overflow-x-auto border-t border-dash-line", invoices.length === 0 && "hidden")}>
          <table className="w-full min-w-[640px] text-left text-[13px]">
            <thead>
              <tr className="border-b border-dash-line text-[11px] tracking-[0.12em] text-dash-faint uppercase">
                <th className="px-5 py-2.5 font-medium">Numéro</th>
                <th className="px-5 py-2.5 font-medium">Période</th>
                <th className="px-5 py-2.5 font-medium">Date</th>
                <th className="px-5 py-2.5 font-medium">Montant HT</th>
                <th className="px-5 py-2.5 font-medium">Statut</th>
                <th className="px-5 py-2.5" />
              </tr>
            </thead>
            <tbody className="divide-y divide-dash-line">
              {invoices.map((inv) => (
                <tr key={inv.id} className="transition-colors hover:bg-dash-hover/60">
                  <td className="px-5 py-3.5 font-medium text-dash-fg tabular-nums">{inv.number}</td>
                  <td className="px-5 py-3.5 text-dash-fg-2">{inv.periodLabel}</td>
                  <td className="px-5 py-3.5 text-dash-muted tabular-nums">{inv.issuedAt}</td>
                  <td className="px-5 py-3.5 font-semibold text-dash-fg tabular-nums">{euros(inv.amountHt)}</td>
                  <td className="px-5 py-3.5">
                    <Badge tone={INVOICE_STATUS[inv.status].tone} dot>
                      {INVOICE_STATUS[inv.status].label}
                    </Badge>
                  </td>
                  <td className="px-5 py-3.5 text-right">
                    <button
                      type="button"
                      onClick={() => handleDownload(inv)}
                      className={cn(buttonClass("secondary", "sm"))}
                    >
                      <Download className="size-3.5 text-dash-faint" />
                      Télécharger
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
