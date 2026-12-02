"use client";

import { useState } from "react";
import {
  ArrowUpRight,
  CalendarClock,
  Check,
  CreditCard,
  Download,
  FileCheck2,
  Lock,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { cloudflareApi } from "@/lib/dashboard/api";
import { useDashboard } from "@/lib/dashboard/store";
import type { InvoiceRecord } from "@/lib/dashboard/types";
import { cn } from "@/lib/utils";

const INCLUDED_FEATURES = [
  "Création complète offerte",
  "Hébergement haute disponibilité",
  "Nom de domaine enregistré à votre nom",
  "Certificat SSL / HTTPS inclus",
  "Site rapide adapté iPhone, Android & ordinateur",
  "1 modification par mois (menu, horaires, photos)",
];

export function BillingView() {
  const { state } = useDashboard();
  const { client, invoices } = state;
  const [portalMessage, setPortalMessage] = useState<string | null>(null);
  const [portalLoading, setPortalLoading] = useState(false);

  const monthsRemaining = Math.max(
    0,
    client.commitmentMonths - client.monthsCompleted
  );
  const commitmentPct = Math.min(
    100,
    Math.round((client.monthsCompleted / client.commitmentMonths) * 100)
  );
  const isCommitted = monthsRemaining > 0;

  async function handleOpenStripePortal() {
    setPortalLoading(true);
    setPortalMessage(null);
    try {
      const res = await cloudflareApi.openStripePortal();
      if (res.url) {
        window.open(res.url, "_blank", "noopener,noreferrer");
      } else {
        setPortalMessage(
          "Le portail Stripe sera actif dès le branchement de votre Worker Cloudflare + clé Stripe."
        );
      }
    } catch {
      setPortalMessage(
        "Impossible de joindre le portail de facturation pour le moment."
      );
    } finally {
      setPortalLoading(false);
    }
  }

  function handleDownloadReceipt(invoice: InvoiceRecord) {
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
      `Montant HT : ${invoice.amountHt.toFixed(2).replace(".", ",")} €`,
      `TVA : Non applicable, art. 293 B du CGI`,
      `Statut : ${invoice.status === "paid" ? "Payée" : "En attente"}`,
      `Moyen de paiement : ${client.paymentMethodLabel}`,
    ].join("\n");

    const blob = new Blob([lines], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${invoice.number}.txt`;
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-6">
      {/* Bloc supérieur : Formule + Engagement */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Carte formule active */}
        <section className="rounded-2xl border border-neutral-200/80 bg-white p-6 shadow-[0_1px_2px_rgba(16,24,40,0.03)] lg:col-span-7">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200/80 bg-emerald-50 px-2.5 py-0.5 text-[11.5px] font-medium text-emerald-700">
                  <span className="size-1.5 rounded-full bg-emerald-500" />
                  Abonnement actif
                </span>
                {client.plan === "fondateur" && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-neutral-900 px-2.5 py-0.5 text-[11px] font-medium text-white">
                    <Sparkles className="size-3" />
                    Client fondateur · tarif bloqué à vie
                  </span>
                )}
              </div>
              <h2 className="mt-3 text-[20px] font-semibold tracking-[-0.02em] text-neutral-950">
                Forfait STD35 Tout Compris
              </h2>
              <p className="mt-1 text-[13px] text-neutral-500">
                Un seul prélèvement mensuel, sans frais de création ni mauvaise surprise.
              </p>
            </div>

            <div className="text-left sm:text-right">
              <p className="text-[28px] font-semibold tracking-[-0.03em] text-neutral-950 tabular-nums">
                {client.monthlyPriceHt} €
                <span className="ml-1 text-[13px] font-normal text-neutral-500">
                  HT / mois
                </span>
              </p>
              <p className="text-[11.5px] text-neutral-400">
                TVA non applicable, art. 293 B du CGI
              </p>
            </div>
          </div>

          <div className="mt-5 grid grid-cols-1 gap-2 border-t border-neutral-100 pt-5 sm:grid-cols-2">
            {INCLUDED_FEATURES.map((feat) => (
              <div
                key={feat}
                className="flex items-center gap-2 text-[13px] text-neutral-700"
              >
                <Check className="size-3.5 shrink-0 text-emerald-600" />
                <span>{feat}</span>
              </div>
            ))}
          </div>

          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-neutral-200/80 bg-[#fafafa] px-4 py-3">
            <div className="flex items-center gap-2.5">
              <CreditCard className="size-4 text-neutral-500" />
              <div>
                <p className="text-[12.5px] font-medium text-neutral-900">
                  {client.paymentMethodLabel}
                </p>
                <p className="text-[11.5px] text-neutral-500">
                  Prochain prélèvement prévu le 1er janvier 2027
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleOpenStripePortal}
              disabled={portalLoading}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-neutral-200 bg-white px-3 text-[12.5px] font-medium text-neutral-800 transition-colors hover:bg-neutral-50 disabled:opacity-60"
            >
              Portail Stripe
              <ArrowUpRight className="size-3.5 text-neutral-400" />
            </button>
          </div>

          {portalMessage && (
            <p className="mt-2.5 text-[12px] text-neutral-500">{portalMessage}</p>
          )}
        </section>

        {/* Carte engagement & propriété */}
        <section className="flex flex-col justify-between rounded-2xl border border-neutral-200/80 bg-white p-6 shadow-[0_1px_2px_rgba(16,24,40,0.03)] lg:col-span-5">
          <div>
            <div className="flex items-center justify-between">
              <h3 className="text-[15px] font-semibold text-neutral-950">
                Engagement &amp; propriété
              </h3>
              <CalendarClock className="size-4 text-neutral-400" />
            </div>

            <div className="mt-4 space-y-2">
              <div className="flex items-baseline justify-between">
                <span className="text-[13px] text-neutral-500">
                  Période d&apos;engagement ({client.commitmentMonths} mois)
                </span>
                <span className="text-[14px] font-semibold text-neutral-950 tabular-nums">
                  Mois {client.monthsCompleted} / {client.commitmentMonths}
                </span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-neutral-100">
                <div
                  className="h-full rounded-full bg-neutral-900 transition-all"
                  style={{ width: `${commitmentPct}%` }}
                />
              </div>
              <p className="text-[12px] text-neutral-500">
                Début : 1er octobre 2026 · Fin d&apos;engagement : 1er octobre 2027
                {isCommitted
                  ? ` (${monthsRemaining} mois restants).`
                  : " (résiliable librement chaque mois)."}
              </p>
            </div>

            <div className="mt-5 space-y-2.5 border-t border-neutral-100 pt-4 text-[12.5px] leading-relaxed text-neutral-600">
              <p className="flex items-start gap-2">
                <ShieldCheck className="mt-0.5 size-4 shrink-0 text-emerald-600" />
                <span>
                  Votre nom de domaine{" "}
                  <strong className="font-medium text-neutral-900">
                    {client.liveDomain}
                  </strong>{" "}
                  est enregistré à votre nom dès le premier jour.
                </span>
              </p>
              <p className="flex items-start gap-2">
                <FileCheck2 className="mt-0.5 size-4 shrink-0 text-neutral-500" />
                <span>
                  À l&apos;issue des 12 mois, votre abonnement passe sans engagement (résiliable en 1 clic) et vous pouvez racheter le site si vous souhaitez partir.
                </span>
              </p>
            </div>
          </div>

          <div className="mt-5 border-t border-neutral-100 pt-4">
            <button
              type="button"
              disabled={isCommitted}
              className={cn(
                "inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-lg border text-[12.5px] font-medium",
                isCommitted
                  ? "cursor-not-allowed border-neutral-200 bg-[#fafafa] text-neutral-400"
                  : "border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100"
              )}
            >
              {isCommitted && <Lock className="size-3.5" />}
              {isCommitted
                ? "Résiliation disponible après le 1er oct. 2027"
                : "Résilier mon abonnement"}
            </button>
          </div>
        </section>
      </div>

      {/* Tableau des factures */}
      <section className="overflow-hidden rounded-2xl border border-neutral-200/80 bg-white shadow-[0_1px_2px_rgba(16,24,40,0.03)]">
        <div className="flex items-center justify-between border-b border-neutral-200/80 px-6 py-4">
          <div>
            <h3 className="text-[15px] font-semibold text-neutral-950">
              Historique des factures
            </h3>
            <p className="text-[12.5px] text-neutral-500">
              Toutes vos factures mensuelles STD35 au format comptable.
            </p>
          </div>
          <span className="text-[12px] font-medium text-neutral-400 tabular-nums">
            {invoices.length} factures
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-[13px]">
            <thead>
              <tr className="border-b border-neutral-100 bg-[#fafafa] text-[11.5px] font-medium text-neutral-500 uppercase">
                <th className="px-6 py-3 font-medium">Numéro</th>
                <th className="px-6 py-3 font-medium">Période</th>
                <th className="px-6 py-3 font-medium">Date</th>
                <th className="px-6 py-3 font-medium">Montant HT</th>
                <th className="px-6 py-3 font-medium">Statut</th>
                <th className="px-6 py-3 text-right font-medium">Justificatif</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {invoices.map((inv) => (
                <tr
                  key={inv.id}
                  className="transition-colors hover:bg-[#fafafa]/80"
                >
                  <td className="px-6 py-3.5 font-medium text-neutral-950 tabular-nums">
                    {inv.number}
                  </td>
                  <td className="px-6 py-3.5 text-neutral-700">
                    {inv.periodLabel}
                  </td>
                  <td className="px-6 py-3.5 text-neutral-500 tabular-nums">
                    {inv.issuedAt}
                  </td>
                  <td className="px-6 py-3.5 font-semibold text-neutral-950 tabular-nums">
                    {inv.amountHt.toFixed(2).replace(".", ",")} €
                  </td>
                  <td className="px-6 py-3.5">
                    <span
                      className={cn(
                        "inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[11.5px] font-medium",
                        inv.status === "paid"
                          ? "border-emerald-200/80 bg-emerald-50 text-emerald-700"
                          : inv.status === "open"
                            ? "border-amber-200/80 bg-amber-50 text-amber-800"
                            : "border-rose-200/80 bg-rose-50 text-rose-700"
                      )}
                    >
                      <span
                        className={cn(
                          "size-1.5 rounded-full",
                          inv.status === "paid"
                            ? "bg-emerald-500"
                            : inv.status === "open"
                              ? "bg-amber-500"
                              : "bg-rose-500"
                        )}
                      />
                      {inv.status === "paid"
                        ? "Payée"
                        : inv.status === "open"
                          ? "En attente"
                          : "Échec"}
                    </span>
                  </td>
                  <td className="px-6 py-3.5 text-right">
                    <button
                      type="button"
                      onClick={() => handleDownloadReceipt(inv)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-200 bg-white px-2.5 py-1 text-[12px] font-medium text-neutral-700 transition-colors hover:bg-neutral-50 hover:text-neutral-950"
                    >
                      <Download className="size-3.5 text-neutral-400" />
                      Télécharger
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
