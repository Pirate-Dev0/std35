import { NextResponse } from "next/server";
import { cgvAccepted, CGV_REQUIRED, createSubscriptionCheckout, getStripe, hasOngoingSubscription } from "@/lib/billing/stripe";
import { jsonError, requireClient, stateResponse } from "@/lib/dashboard/request";
import { validatePreview } from "@/lib/dashboard/server";

/**
 * Validation de l'aperçu. Stripe configuré et pas encore d'abonnement : renvoie l'adresse du paiement
 * (le site passe en ligne au retour du paiement). Sinon : mise en ligne directe.
 */
export async function POST(request: Request) {
  const ctx = await requireClient();
  if (ctx instanceof Response) return ctx;
  if (ctx.client.site_status !== "preview_ready") {
    return jsonError("Il n'y a pas d'aperçu à valider pour le moment.", 409);
  }
  if (!(await cgvAccepted(request))) return jsonError(CGV_REQUIRED);

  const stripe = getStripe(ctx.env);
  if (stripe && !hasOngoingSubscription(ctx.client)) {
    try {
      const checkoutUrl = await createSubscriptionCheckout(ctx.env, stripe, ctx.client, ctx.user);
      return NextResponse.json({ ok: true, checkoutUrl });
    } catch (error) {
      console.error("[stripe] création du paiement impossible :", error instanceof Error ? error.message : error);
      return jsonError("Le paiement sécurisé est indisponible pour le moment. Réessayez dans quelques minutes.", 502);
    }
  }

  const result = await validatePreview(ctx.env.DB, ctx.client);
  if (!result.ok) return jsonError(result.error, 409);
  return stateResponse(ctx);
}
