"use client";

import { useState } from "react";
import { ArrowUpRight, Landmark } from "lucide-react";
import { dashboardApi } from "@/lib/dashboard/api";
import { useDashboard } from "@/lib/dashboard/store";
import { useOverlays } from "./overlays";
import { LogoIcon } from "@/components/brand/logo";
import { buttonClass, PageHeader, Section, Status } from "./ui";

export function PaymentView() {
  const { state } = useDashboard();
  const { client } = state;
  const [loading, setLoading] = useState(false);
  const { toast } = useOverlays();

  const hasMethod = client.paymentMethodLabel.trim() !== "";
  const [methodName, methodDetail] = hasMethod
    ? client.paymentMethodLabel.split("·").map((s) => s.trim())
    : ["Aucun moyen de paiement", "Rien à payer avant la mise en ligne"];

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

  return (
    <div className="space-y-12">
      <PageHeader title="Moyens de paiement" subtitle="Ce qui sert à régler votre forfait chaque mois." />

      <div className="grid grid-cols-1 gap-12 lg:grid-cols-2">
        <Section title="Moyen actuel" aside={hasMethod ? <Status tone="ok">Actif</Status> : undefined}>
          {/* La carte, comme une vraie carte bancaire : aplat bleu STD35, formes plates en fond */}
          {/* Pas de ratio imposé : la carte grandit avec son contenu (sinon Safari iOS coupe le bas) */}
          <div className="relative flex min-h-[216px] w-full max-w-[384px] flex-col overflow-hidden rounded-[20px] bg-dash-accent p-6 text-white shadow-[0_16px_40px_-16px_rgb(31_91_255/0.6)] sm:min-h-[240px]">
            <span aria-hidden className="pointer-events-none absolute -top-16 -right-12 size-48 rounded-full bg-white/10" />
            <span aria-hidden className="pointer-events-none absolute -bottom-24 -left-12 size-56 rounded-full bg-white/[0.06]" />
            <div className="relative flex flex-1 flex-col justify-between gap-6">
              <div className="flex items-center justify-between">
                <span className="flex size-10 items-center justify-center rounded-[12px] bg-white/15">
                  <Landmark className="size-5" />
                </span>
                <LogoIcon inverted className="size-14 -my-2 -mr-2" />
              </div>
              <div>
                <p className="text-[13px] font-semibold text-white/70">{methodName}</p>
                <p className="mt-1 font-mono text-[18px] tracking-[0.06em] whitespace-nowrap tabular-nums sm:text-[20px]">
                  {methodDetail ?? "—"}
                </p>
              </div>
              <div className="flex items-end justify-between gap-4 text-[13px]">
                <div className="min-w-0">
                  <p className="text-white/70">Titulaire</p>
                  <p className="truncate font-semibold">{client.ownerName}</p>
                </div>
                <div className="text-right">
                  <p className="text-white/70">Prélevé le</p>
                  <p className="font-semibold">1er du mois</p>
                </div>
              </div>
            </div>
          </div>
          <button type="button" onClick={openPortal} disabled={loading} className={buttonClass("primary") + " mt-6 w-full max-w-[384px]"}>
            Changer de moyen de paiement
            <ArrowUpRight className="size-4" />
          </button>
        </Section>

        <Section title="Prochain prélèvement">
          <p className="font-wide text-[32px] leading-none font-extrabold text-dash-fg tabular-nums">
            {client.monthlyPriceHt},00 €
          </p>
          <p className="mt-2 text-[15px] text-dash-muted">Le 1er janvier 2027, puis le 1er de chaque mois.</p>
          <p className="mt-6 max-w-[480px] text-[15px] leading-relaxed text-dash-muted">
            Les paiements passent par Stripe : STD35 ne voit ni ne garde vos coordonnées bancaires. Un seul
            prélèvement par mois, et la facture arrive le jour même.
          </p>
        </Section>
      </div>
    </div>
  );
}
