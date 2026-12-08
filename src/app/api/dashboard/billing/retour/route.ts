import { NextResponse, type NextRequest } from "next/server";
import { fulfillCheckout, getStripe } from "@/lib/billing/stripe";
import { requireClient } from "@/lib/dashboard/request";

/**
 * Retour de Stripe Checkout (success_url). Enregistre le paiement tout de suite, sans attendre le webhook,
 * puis envoie sur la page « Merci ». Le webhook fera la même chose sans rien changer.
 */
export async function GET(request: NextRequest) {
  const sessionId = request.nextUrl.searchParams.get("session_id");
  const ctx = await requireClient();
  if (ctx instanceof Response) return NextResponse.redirect(new URL("/dashboard/connexion", request.url));

  const stripe = getStripe(ctx.env);
  if (stripe && sessionId) {
    try {
      await fulfillCheckout(ctx.env, stripe, sessionId, ctx.client.id);
    } catch (error) {
      // Pas grave : le webhook fera le travail. La page « Merci » patiente jusqu'à la confirmation.
      console.error("[stripe] retour de paiement :", error instanceof Error ? error.message : error);
    }
  }
  return NextResponse.redirect(new URL("/dashboard/merci", request.url));
}
