import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { SubscriptionThanks } from "@/components/dashboard/subscription-thanks";
import { addMonths } from "@/components/dashboard/format";
import { getEnv, getSession } from "@/lib/auth/server";
import { getClientByUserId } from "@/lib/dashboard/server";

export const metadata: Metadata = { title: "Merci ! — STD35" };

/**
 * Page de remerciement juste après le paiement de l'abonnement (retour de Stripe Checkout).
 * Si le paiement n'est pas encore confirmé (webhook en retard), la page patiente et se recharge seule.
 */
export default async function MerciPage() {
  const session = await getSession();
  if (!session) redirect("/dashboard/connexion");
  const env = await getEnv();
  const client = await getClientByUserId(env.DB, session.user.id);
  // Pas de client Stripe : personne n'est passé par le paiement, rien à remercier.
  if (!client?.stripe_customer_id) redirect("/dashboard");

  const invoice = await env.DB.prepare(
    "SELECT number, stripe_invoice_pdf_url FROM invoices WHERE client_id = ? ORDER BY issued_at DESC LIMIT 1"
  )
    .bind(client.id)
    .first<{ number: string; stripe_invoice_pdf_url: string | null }>();

  const active = client.subscription_status === "active" || client.subscription_status === "trialing";

  return (
    <SubscriptionThanks
      active={active}
      firstName={client.owner_name.trim().split(/\s+/)[0] ?? ""}
      businessName={client.business_name}
      founder={client.plan === "fondateur"}
      monthlyPrice={client.monthly_price_ht_cents / 100}
      paymentMethod={client.payment_method_label ?? ""}
      nextBillingDate={client.next_billing_date ?? ""}
      commitmentMonths={client.commitment_months}
      commitmentEnd={client.commitment_start_date ? addMonths(client.commitment_start_date, client.commitment_months) : ""}
      liveDomain={client.live_domain ?? ""}
      invoiceNumber={invoice?.number ?? ""}
      invoicePdfUrl={invoice?.stripe_invoice_pdf_url ?? ""}
    />
  );
}
