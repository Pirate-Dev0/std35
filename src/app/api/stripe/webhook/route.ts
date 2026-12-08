import Stripe from "stripe";
import { getEnv } from "@/lib/auth/server";
import { getStripe, handleStripeEvent } from "@/lib/billing/stripe";

/**
 * Webhook Stripe : https://std35.com/api/stripe/webhook (événements : WEBHOOK_EVENTS dans src/lib/billing/stripe.ts).
 * En local : `stripe listen --forward-to localhost:3035/api/stripe/webhook`.
 * Une erreur renvoie 500 : Stripe réessaie plus tard (les traitements sont rejouables sans doublon).
 */
export async function POST(request: Request) {
  const env = await getEnv();
  const stripe = getStripe(env);
  if (!stripe || !env.STRIPE_WEBHOOK_SECRET) {
    return new Response("Stripe n'est pas configuré.", { status: 503 });
  }

  const signature = request.headers.get("stripe-signature");
  if (!signature) return new Response("Signature manquante.", { status: 400 });

  // Le corps brut est indispensable pour vérifier la signature.
  const payload = await request.text();
  let event: Stripe.Event;
  try {
    event = await stripe.webhooks.constructEventAsync(
      payload,
      signature,
      env.STRIPE_WEBHOOK_SECRET,
      undefined,
      Stripe.createSubtleCryptoProvider()
    );
  } catch {
    return new Response("Signature invalide.", { status: 400 });
  }

  try {
    await handleStripeEvent(env, stripe, event);
  } catch (error) {
    console.error(`[stripe] ${event.type} (${event.id}) :`, error instanceof Error ? error.message : error);
    return new Response("Erreur de traitement.", { status: 500 });
  }
  return Response.json({ received: true });
}
