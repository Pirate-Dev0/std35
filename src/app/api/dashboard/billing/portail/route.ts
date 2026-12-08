import { NextResponse } from "next/server";
import { createPortalSession, getStripe } from "@/lib/billing/stripe";
import { jsonError, requireClient } from "@/lib/dashboard/request";

/** Ouvre le portail client Stripe : moyen de paiement, factures, adresse de facturation. */
export async function POST() {
  const ctx = await requireClient();
  if (ctx instanceof Response) return ctx;
  const stripe = getStripe(ctx.env);
  if (!stripe || !ctx.client.stripe_customer_id) {
    return jsonError("Aucun abonnement à gérer pour le moment.", 404);
  }
  try {
    const url = await createPortalSession(ctx.env, stripe, ctx.client);
    return NextResponse.json({ ok: true, url });
  } catch (error) {
    console.error("[stripe] portail client :", error instanceof Error ? error.message : error);
    return jsonError("Impossible d'ouvrir le portail de paiement pour le moment.", 502);
  }
}
