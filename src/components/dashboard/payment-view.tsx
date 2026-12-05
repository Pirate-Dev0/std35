"use client";

import { useState } from "react";
import { ArrowUpRight, Landmark, Lock, ShieldCheck } from "lucide-react";
import { cloudflareApi } from "@/lib/dashboard/api";
import { useDashboard } from "@/lib/dashboard/store";
import { cn } from "@/lib/utils";
import { useOverlays } from "./overlays";
import { Badge, buttonClass, Card, CardHint, CardTitle, PageHeader } from "./ui";

export function PaymentView() {
  const { state } = useDashboard();
  const { client } = state;
  const [loading, setLoading] = useState(false);
  const { toast } = useOverlays();

  const [methodName, methodDetail] = client.paymentMethodLabel.split("·").map((s) => s.trim());

  async function openPortal() {
    setLoading(true);
    try {
      const res = await cloudflareApi.openStripePortal();
      if (res.url) {
        window.open(res.url, "_blank", "noopener,noreferrer");
      } else {
        toast("Le portail de paiement sera actif dès le branchement de Stripe.", "info");
      }
    } catch {
      toast("Impossible de joindre le portail de paiement pour le moment.", "error");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-8">
      <PageHeader title="Moyens de paiement" subtitle="Le moyen utilisé pour votre abonnement mensuel." />

      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <CardTitle aside={<Badge tone="ok" dot>Par défaut</Badge>}>Moyen actuel</CardTitle>

          {/* Visuel façon carte bancaire */}
          <div className="relative mt-4 overflow-hidden rounded-[16px] bg-gradient-to-br from-[#2a6bff] via-[#1f5bff] to-[#1440c7] p-5 text-white shadow-[0_12px_30px_-12px_rgb(31_91_255/0.6)]">
            <span className="pointer-events-none absolute -top-16 -right-10 size-48 rounded-full bg-white/10" />
            <span className="pointer-events-none absolute -bottom-20 -left-10 size-44 rounded-full bg-white/5" />
            <div className="relative flex items-center justify-between">
              <span className="flex size-9 items-center justify-center rounded-[10px] bg-white/15">
                <Landmark className="size-[18px]" />
              </span>
              <span className="font-mono text-[11px] tracking-[0.14em] text-white/75 uppercase">
                Mandat SEPA
              </span>
            </div>
            <p className="relative mt-8 font-mono text-[17px] tracking-[0.12em]">{methodDetail ?? "—"}</p>
            <div className="relative mt-4 flex items-end justify-between text-[12px]">
              <div>
                <p className="text-white/65">Titulaire</p>
                <p className="mt-0.5 font-medium">{client.ownerName}</p>
              </div>
              <div className="text-right">
                <p className="text-white/65">Type</p>
                <p className="mt-0.5 font-medium">{methodName}</p>
              </div>
            </div>
          </div>

          <div className="mt-5 flex flex-wrap items-center gap-2">
            <button type="button" onClick={openPortal} disabled={loading} className={buttonClass("primary")}>
              Modifier le moyen de paiement
              <ArrowUpRight className="size-4" />
            </button>
          </div>
        </Card>

        <div className="space-y-5 lg:col-span-5">
          <Card>
            <CardTitle>Prochain prélèvement</CardTitle>
            <p className="mt-3 text-[28px] font-semibold tracking-[-0.03em] text-dash-fg tabular-nums">
              {client.monthlyPriceHt},00 €
            </p>
            <CardHint className="mt-0.5">Le 1er janvier 2027, puis le 1er de chaque mois.</CardHint>
          </Card>

          <Card>
            <ul className="space-y-3.5 text-[13px] text-dash-fg-2">
              <li className="flex items-start gap-3">
                <span className={cn("flex size-8 shrink-0 items-center justify-center rounded-[10px] bg-dash-ok-soft text-dash-ok-fg")}>
                  <ShieldCheck className="size-4" />
                </span>
                <span>
                  <span className="block font-medium text-dash-fg">Paiements gérés par Stripe</span>
                  Vos coordonnées bancaires ne sont jamais stockées par STD35.
                </span>
              </li>
              <li className="flex items-start gap-3">
                <span className="flex size-8 shrink-0 items-center justify-center rounded-[10px] bg-dash-accent-soft text-dash-accent-fg">
                  <Lock className="size-4" />
                </span>
                <span>
                  <span className="block font-medium text-dash-fg">Sans surprise</span>
                  Un seul prélèvement par mois, facture disponible le jour même.
                </span>
              </li>
            </ul>
          </Card>
        </div>
      </div>
    </div>
  );
}
