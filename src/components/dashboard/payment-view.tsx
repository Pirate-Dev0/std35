"use client";

import { useState } from "react";
import { ArrowUpRight } from "lucide-react";
import { cloudflareApi } from "@/lib/dashboard/api";
import { useDashboard } from "@/lib/dashboard/store";
import { useOverlays } from "./overlays";
import { buttonClass, PageHeader, ReceiptRow, Section, Status } from "./ui";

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
        <Section title="Moyen actuel" aside={<Status tone="ok">Actif</Status>}>
          <div className="max-w-[480px] space-y-2">
            <ReceiptRow label="Type" value={methodName} />
            <ReceiptRow label="Compte" value={methodDetail ?? "—"} />
            <ReceiptRow label="Titulaire" value={client.ownerName} />
          </div>
          <button type="button" onClick={openPortal} disabled={loading} className={buttonClass("primary") + " mt-6"}>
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
