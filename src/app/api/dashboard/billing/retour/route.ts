import { NextResponse, type NextRequest } from "next/server";
import { fulfillCheckout, getStripe } from "@/lib/billing/stripe";
import { requireClient } from "@/lib/dashboard/request";

/**
 * Retour de Stripe Checkout (success_url). Enregistre le paiement tout de suite, sans attendre le webhook,
 * pour que le client voie son site « En ligne » dès son arrivée. Le webhook fera la même chose sans rien changer.
 */
export async function GET(request: NextRequest) {
  const sessionId = request.nextUrl.searchParams.get("session_id");
  const ctx = await requireClient();
  if (ctx instanceof Response) return NextResponse.redirect(new URL("/dashboard/connexion", request.url));

  let outcome = "ok";
  const stripe = getStripe(ctx.env);
  if (stripe && sessionId) {
    try {
      const client = await fulfillCheckout(ctx.env, stripe, sessionId, ctx.client.id);
      if (!client) outcome = "en-attente";
    } catch (error) {
      console.error("[stripe] retour de paiement :", error instanceof Error ? error.message : error);
      outcome = "en-attente";
    }
  }
  return NextResponse.redirect(new URL(`/dashboard?paiement=${outcome}`, request.url));
}
