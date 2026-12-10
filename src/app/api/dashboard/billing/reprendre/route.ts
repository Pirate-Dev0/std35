import { NextResponse } from "next/server";
import { canResume, cgvAccepted, CGV_REQUIRED, createSubscriptionCheckout, getStripe } from "@/lib/billing/stripe";
import { jsonError, requireClient } from "@/lib/dashboard/request";

/**
 * Reprise de l'abonnement d'un site suspendu (résilié ou impayé) : renvoie l'adresse du paiement Stripe.
 * Le site repasse en ligne au retour du paiement (page de retour + webhook, comme pour la première mise en ligne).
 */
export async function POST(request: Request) {
  const ctx = await requireClient();
  if (ctx instanceof Response) return ctx;
  if (!canResume(ctx.client)) {
    return jsonError("Votre site n'est pas suspendu : il n'y a rien à reprendre.", 409);
  }
  if (!(await cgvAccepted(request))) return jsonError(CGV_REQUIRED);

  const stripe = getStripe(ctx.env);
  if (!stripe) return jsonError("Les paiements ne sont pas encore activés.", 503);
  try {
    const checkoutUrl = await createSubscriptionCheckout(ctx.env, stripe, ctx.client, ctx.user);
    return NextResponse.json({ ok: true, checkoutUrl });
  } catch (error) {
    console.error("[stripe] reprise de l'abonnement :", error instanceof Error ? error.message : error);
    return jsonError("Le paiement sécurisé est indisponible pour le moment. Réessayez dans quelques minutes.", 502);
  }
}
