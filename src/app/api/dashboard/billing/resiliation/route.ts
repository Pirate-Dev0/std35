import { getStripe, setCancellation } from "@/lib/billing/stripe";
import { jsonError, requireClient, stateResponse } from "@/lib/dashboard/request";

/**
 * Résiliation ({ cancel: true }), possible à tout moment : pendant l'engagement, l'arrêt est programmé
 * à la fin des 12 mois ; après, à la fin du mois payé. { cancel: false } annule une résiliation programmée.
 */
export async function POST(request: Request) {
  const ctx = await requireClient();
  if (ctx instanceof Response) return ctx;
  const body = (await request.json().catch(() => null)) as { cancel?: unknown } | null;
  if (typeof body?.cancel !== "boolean") return jsonError("Requête invalide.");

  const stripe = getStripe(ctx.env);
  if (!stripe) return jsonError("Les paiements ne sont pas encore activés.", 503);
  try {
    const result = await setCancellation(ctx.env, stripe, ctx.client, body.cancel);
    if (!result.ok) return jsonError(result.error, 409);
  } catch (error) {
    console.error("[stripe] résiliation :", error instanceof Error ? error.message : error);
    return jsonError("Impossible de joindre Stripe pour le moment. Réessayez.", 502);
  }
  return stateResponse(ctx);
}
