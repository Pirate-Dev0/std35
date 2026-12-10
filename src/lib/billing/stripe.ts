/**
 * Abonnement Stripe de STD35 (côté serveur uniquement).
 *
 * Parcours : le client valide son aperçu → Stripe Checkout (carte ou SEPA, abonnement mensuel) → le webhook
 * (et la page de retour) relient l'abonnement à la fiche client et mettent le site en ligne.
 * Ensuite, les webhooks tiennent à jour la base D1 : prochain prélèvement, moyen de paiement, factures, résiliation.
 *
 * Règle suivie partout : on ne fait pas confiance au contenu d'un événement, on relit l'objet chez Stripe
 * (les événements peuvent arriver en double ou dans le désordre). Toutes les écritures sont donc rejouables.
 */
import Stripe from "stripe";
import { cgv } from "@/config/cgv";
import { activityStatement, goLive, type ClientRow } from "@/lib/dashboard/server";

/** Clé de recherche du prix mensuel (la même en test et en réel : pas d'identifiant de prix à recopier). */
export const PRICE_LOOKUP_KEY = "std35_mensuel";
/** Repère de la configuration du portail client créée par le code (résiliation désactivée). */
const PORTAL_CONFIG_TAG = "std35-v1";
const TIME_ZONE = "Europe/Paris";

/** Abonnements qui comptent comme « en cours » : pas besoin de repasser par le paiement. */
const ONGOING = new Set(["active", "trialing", "past_due"]);

export function getStripe(env: CloudflareEnv): Stripe | null {
  if (!env.STRIPE_SECRET_KEY) return null;
  return new Stripe(env.STRIPE_SECRET_KEY, {
    // Cloudflare Workers : fetch plutôt que le module http de Node.
    httpClient: Stripe.createFetchHttpClient(),
    appInfo: { name: "std35", url: "https://std35.com" },
  });
}

// ---------------------------------------------------------------------------
// Petits utilitaires
// ---------------------------------------------------------------------------

/** Horodatage Stripe (secondes) → jour AAAA-MM-JJ à l'heure de Paris. */
function parisDay(unix: number): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: TIME_ZONE, year: "numeric", month: "2-digit", day: "2-digit" }).format(
    new Date(unix * 1000)
  );
}

function idOf(value: string | { id: string } | null | undefined): string | null {
  if (!value) return null;
  return typeof value === "string" ? value : value.id;
}

function euros(cents: number) {
  return new Intl.NumberFormat("fr-FR", { style: "currency", currency: "EUR" }).format(cents / 100);
}

const CARD_BRANDS: Record<string, string> = {
  visa: "Visa",
  mastercard: "Mastercard",
  amex: "American Express",
  cartes_bancaires: "CB",
  discover: "Discover",
  jcb: "JCB",
  unionpay: "UnionPay",
  diners: "Diners",
};

/** « Carte Visa · •••• 4242 » ou « Prélèvement SEPA · •••• 3000 » (la page Abonnement coupe au « · »). */
function paymentMethodLabel(pm: Stripe.PaymentMethod | null): string | null {
  if (!pm) return null;
  if (pm.type === "card" && pm.card) {
    const brand = CARD_BRANDS[pm.card.brand] ?? pm.card.brand.toUpperCase();
    return `Carte ${brand} · •••• ${pm.card.last4}`;
  }
  if (pm.type === "sepa_debit" && pm.sepa_debit) return `Prélèvement SEPA · •••• ${pm.sepa_debit.last4 ?? ""}`.trim();
  if (pm.type === "link") return "Link";
  return pm.type;
}

function asPaymentMethod(value: string | Stripe.PaymentMethod | null | undefined): Stripe.PaymentMethod | null {
  return value && typeof value !== "string" ? value : null;
}

async function clientById(db: D1Database, id: string | null | undefined) {
  if (!id) return null;
  return db.prepare("SELECT * FROM clients WHERE id = ?").bind(id).first<ClientRow>();
}

async function clientByCustomer(db: D1Database, customerId: string | null) {
  if (!customerId) return null;
  return db.prepare("SELECT * FROM clients WHERE stripe_customer_id = ?").bind(customerId).first<ClientRow>();
}

// ---------------------------------------------------------------------------
// Paiement (Checkout)
// ---------------------------------------------------------------------------

/** Le client a-t-il déjà un abonnement en cours ? (validation sans repasser par le paiement) */
export function hasOngoingSubscription(client: ClientRow) {
  return Boolean(client.stripe_subscription_id && client.subscription_status && ONGOING.has(client.subscription_status));
}

/**
 * Prix à facturer. Le prix Stripe « std35_mensuel » donne le produit ; si le tarif du client (bloqué à vie pour
 * les fondateurs) diffère du prix public, on facture le tarif du client sur le même produit.
 */
async function lineItemFor(stripe: Stripe, env: CloudflareEnv, client: ClientRow) {
  let price: Stripe.Price | undefined;
  if (env.STRIPE_PRICE_ID) {
    price = await stripe.prices.retrieve(env.STRIPE_PRICE_ID);
  } else {
    const prices = await stripe.prices.list({ lookup_keys: [PRICE_LOOKUP_KEY], active: true, limit: 1 });
    price = prices.data[0];
  }
  if (!price) {
    throw new Error(`Aucun prix Stripe actif avec la clé de recherche « ${PRICE_LOOKUP_KEY} ».`);
  }
  if (price.unit_amount === client.monthly_price_ht_cents) return { price: price.id, quantity: 1 };
  return {
    quantity: 1,
    price_data: {
      currency: "eur",
      product: idOf(price.product)!,
      unit_amount: client.monthly_price_ht_cents,
      recurring: { interval: "month" as const },
      tax_behavior: "exclusive" as const,
    },
  };
}

/**
 * Crée (une fois) le client Stripe et la page de paiement de l'abonnement. Renvoie l'adresse de la page.
 * Sert à la première mise en ligne (validation de l'aperçu) et à la reprise d'un site suspendu.
 */
export async function createSubscriptionCheckout(
  env: CloudflareEnv,
  stripe: Stripe,
  client: ClientRow,
  user: { email: string }
): Promise<string> {
  let customerId = client.stripe_customer_id;
  if (!customerId) {
    const customer = await stripe.customers.create(
      {
        email: user.email,
        name: client.business_name,
        preferred_locales: ["fr"],
        metadata: { client_id: client.id, owner_name: client.owner_name },
      },
      // Un double clic ou une nouvelle tentative ne crée pas deux clients Stripe.
      { idempotencyKey: `std35-customer-${client.id}` }
    );
    customerId = customer.id;
    await env.DB.prepare("UPDATE clients SET stripe_customer_id = ? WHERE id = ?").bind(customerId, client.id).run();
  }

  const base = env.BETTER_AUTH_URL.replace(/\/$/, "");
  const cgvAcceptance = { cgv_version: cgv.version, cgv_accepted_at: new Date().toISOString(), cgv_accepted_by: user.email };
  const session = await stripe.checkout.sessions.create({
    mode: "subscription",
    // Pas de « Managed Payments » (Stripe vendeur officiel, qui facturerait la TVA à la place de STD35) : activé par
    // défaut sur les nouveaux comptes, il interdit aussi le texte sous le bouton de paiement.
    // STD35 vend en son nom, TVA non applicable (art. 293 B du CGI).
    managed_payments: { enabled: false },
    customer: customerId,
    client_reference_id: client.id,
    line_items: [await lineItemFor(stripe, env, client)],
    // Preuve de l'acceptation des CGV (case cochée dans l'espace client juste avant ce paiement).
    subscription_data: { metadata: { client_id: client.id, plan: client.plan, ...cgvAcceptance } },
    metadata: { client_id: client.id, ...cgvAcceptance },
    locale: "fr",
    // Adresse de facturation : elle apparaît sur les factures (clients professionnels).
    billing_address_collection: "required",
    customer_update: { address: "auto", name: "auto" },
    custom_text: {
      submit: {
        message: "Sans engagement : résiliable à tout moment, l'arrêt prend effet à la fin du mois payé. TVA non applicable, art. 293 B du CGI.",
      },
    },
    success_url: `${base}/api/dashboard/billing/retour?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${base}${client.site_status === "suspended" ? "/dashboard/abonnement" : "/dashboard"}?paiement=annule`,
  });
  if (!session.url) throw new Error("Stripe n'a pas renvoyé d'adresse de paiement.");
  return session.url;
}

/**
 * Paiement terminé : relie l'abonnement à la fiche client puis met le site en ligne
 * (première mise en ligne après l'aperçu, ou remise en ligne d'un site suspendu).
 * Appelé par le webhook ET par la page de retour (le premier arrivé fait le travail, le second ne change rien).
 * expectedClientId : depuis la page de retour, on vérifie que la session appartient bien au compte connecté.
 */
export async function fulfillCheckout(env: CloudflareEnv, stripe: Stripe, sessionId: string, expectedClientId?: string) {
  const session = await stripe.checkout.sessions.retrieve(sessionId);
  if (session.mode !== "subscription" || session.status !== "complete") return null;
  const clientId = session.client_reference_id ?? session.metadata?.client_id ?? null;
  if (expectedClientId && clientId !== expectedClientId) return null;
  const subscriptionId = idOf(session.subscription);
  if (!clientId || !subscriptionId) return null;

  await env.DB.prepare(
    "UPDATE clients SET stripe_customer_id = COALESCE(stripe_customer_id, ?), stripe_subscription_id = ? WHERE id = ?"
  )
    .bind(idOf(session.customer), subscriptionId, clientId)
    .run();

  const client = await syncSubscription(env, stripe, subscriptionId);
  if (!client) return null;

  const activated = activityStatement(
    env.DB,
    client.id,
    "billing",
    "Abonnement activé",
    `${euros(client.monthly_price_ht_cents)} HT par mois, sans engagement.`
  );
  if (client.site_status === "suspended") {
    await resumeSite(env.DB, client, activated);
    return clientById(env.DB, client.id);
  }
  await goLive(env.DB, client, [activated]);
  return client;
}

/** Site suspendu (abonnement terminé) que le client repaie : il repasse en ligne. Rejouable sans effet. */
async function resumeSite(db: D1Database, client: ClientRow, activated: D1PreparedStatement) {
  const result = await db
    .prepare("UPDATE clients SET site_status = 'live', updated_at = datetime('now') WHERE id = ? AND site_status = 'suspended'")
    .bind(client.id)
    .run();
  if (!result.meta.changes) return;
  await db.batch([
    activated,
    activityStatement(db, client.id, "site", "Site remis en ligne", "Votre abonnement a repris : votre site est de nouveau en ligne."),
  ]);
}

// ---------------------------------------------------------------------------
// Synchronisation de l'abonnement
// ---------------------------------------------------------------------------

/** Relit l'abonnement chez Stripe et recopie dans D1 ce qu'affiche l'espace client. Renvoie la fiche à jour. */
export async function syncSubscription(env: CloudflareEnv, stripe: Stripe, subscriptionId: string) {
  const sub = await stripe.subscriptions.retrieve(subscriptionId, {
    expand: ["default_payment_method", "customer.invoice_settings.default_payment_method"],
  });
  const customer = typeof sub.customer === "string" || sub.customer.deleted ? null : sub.customer;
  const customerId = idOf(sub.customer);

  const client =
    (await clientById(env.DB, sub.metadata?.client_id)) ?? (await clientByCustomer(env.DB, customerId));
  if (!client) {
    console.warn(`[stripe] abonnement ${sub.id} : aucune fiche client correspondante`);
    return null;
  }
  // Un ancien abonnement terminé ne doit pas écraser l'abonnement en cours.
  if (client.stripe_subscription_id && client.stripe_subscription_id !== sub.id && !ONGOING.has(sub.status)) {
    return client;
  }

  const pm =
    asPaymentMethod(sub.default_payment_method) ??
    asPaymentMethod(customer?.invoice_settings?.default_payment_method);
  const periodEnd = sub.items.data[0]?.current_period_end ?? null;
  const ended = sub.status === "canceled" || sub.status === "incomplete_expired";
  // Date de fin programmée (résiliation à la fin du mois payé).
  const cancelUnix = ended ? null : (sub.cancel_at ?? (sub.cancel_at_period_end ? periodEnd : null));
  const cancelAt = cancelUnix ? parisDay(cancelUnix) : null;
  // Prochain prélèvement : la fin de la période en cours, sauf si l'abonnement s'arrête à cette date.
  const nextBilling = ended || !periodEnd || (cancelUnix && periodEnd >= cancelUnix) ? null : parisDay(periodEnd);

  const statements: D1PreparedStatement[] = [
    env.DB.prepare(
      `UPDATE clients SET
         stripe_customer_id = ?, stripe_subscription_id = ?, subscription_status = ?,
         payment_method_label = COALESCE(?, payment_method_label),
         commitment_start_date = COALESCE(commitment_start_date, ?),
         next_billing_date = ?, cancel_at = ?, updated_at = datetime('now')
       WHERE id = ?`
    ).bind(customerId, sub.id, sub.status, paymentMethodLabel(pm), parisDay(sub.start_date), nextBilling, cancelAt, client.id),
  ];

  // Abonnement terminé (résiliation arrivée à son terme, ou impayés après toutes les relances de Stripe).
  if (sub.status === "canceled" && client.subscription_status !== "canceled") {
    statements.push(
      env.DB.prepare("UPDATE clients SET site_status = 'suspended' WHERE id = ? AND site_status = 'live'").bind(client.id),
      activityStatement(env.DB, client.id, "billing", "Abonnement terminé", "Votre site n'est plus en ligne. Reprenez votre abonnement depuis la page Abonnement dans les 14 jours pour le remettre en ligne tel quel : passé ce délai, vos contenus sont supprimés.")
    );
  }
  await env.DB.batch(statements);
  return clientById(env.DB, client.id);
}

// ---------------------------------------------------------------------------
// Factures
// ---------------------------------------------------------------------------

/** « Décembre 2026 · Abonnement mensuel » */
function periodLabel(invoice: Stripe.Invoice): string {
  const start = invoice.lines.data[0]?.period?.start ?? invoice.period_start ?? invoice.created;
  const month = new Intl.DateTimeFormat("fr-FR", { timeZone: TIME_ZONE, month: "long", year: "numeric" }).format(
    new Date(start * 1000)
  );
  return `${month.charAt(0).toUpperCase()}${month.slice(1)} · Abonnement mensuel`;
}

/** Recopie une facture Stripe dans la table invoices (page Abonnement) et note les paiements dans l'activité. */
export async function syncInvoice(env: CloudflareEnv, stripe: Stripe, invoiceId: string, paymentFailed = false) {
  const invoice = await stripe.invoices.retrieve(invoiceId);
  if (!invoice.number || !invoice.id) return; // brouillon : pas encore de numéro

  const subscriptionDetails = invoice.parent?.subscription_details ?? null;
  const client =
    (await clientByCustomer(env.DB, idOf(invoice.customer))) ??
    (await clientById(env.DB, subscriptionDetails?.metadata?.client_id));
  if (!client) {
    console.warn(`[stripe] facture ${invoice.id} : aucune fiche client correspondante`);
    return;
  }

  if (invoice.status === "void") {
    await env.DB.prepare("DELETE FROM invoices WHERE id = ?").bind(invoice.id).run();
    return;
  }

  const previous = await env.DB.prepare("SELECT status FROM invoices WHERE id = ?")
    .bind(invoice.id)
    .first<{ status: string }>();
  let status: "paid" | "open" | "failed" =
    invoice.status === "paid" ? "paid" : invoice.status === "uncollectible" || paymentFailed ? "failed" : "open";
  // Un événement en retard (« facture émise ») ne doit pas effacer un échec déjà noté.
  if (status === "open" && previous?.status === "failed") status = "failed";

  const issuedAt = new Date((invoice.status_transitions?.finalized_at ?? invoice.created) * 1000).toISOString();
  const statements: D1PreparedStatement[] = [
    env.DB.prepare(
      `INSERT INTO invoices (id, client_id, number, period_label, issued_at, amount_ht_cents, vat_cents, status, stripe_invoice_pdf_url)
       VALUES (?, ?, ?, ?, ?, ?, 0, ?, ?)
       ON CONFLICT(id) DO UPDATE SET
         status = excluded.status, amount_ht_cents = excluded.amount_ht_cents,
         stripe_invoice_pdf_url = excluded.stripe_invoice_pdf_url`
    ).bind(
      invoice.id,
      client.id,
      invoice.number,
      periodLabel(invoice),
      issuedAt,
      invoice.total,
      status,
      invoice.invoice_pdf ?? invoice.hosted_invoice_url ?? null
    ),
  ];

  if (status !== previous?.status) {
    if (status === "paid" && invoice.total > 0) {
      statements.push(
        activityStatement(env.DB, client.id, "billing", "Paiement reçu", `Facture ${invoice.number} : ${euros(invoice.total)} HT.`)
      );
    } else if (status === "failed") {
      statements.push(
        activityStatement(
          env.DB,
          client.id,
          "billing",
          "Échec du prélèvement",
          "Mettez à jour votre moyen de paiement depuis la page Abonnement pour garder votre site en ligne."
        )
      );
    }
  }
  await env.DB.batch(statements);
}

// ---------------------------------------------------------------------------
// Portail client et résiliation
// ---------------------------------------------------------------------------

/**
 * Configuration du portail client Stripe : moyen de paiement, factures et adresse, SANS bouton de résiliation
 * (la résiliation passe par l'espace client, qui explique ce qu'elle entraîne). Créée automatiquement la première fois,
 * en test comme en réel.
 */
async function portalConfigurationId(stripe: Stripe): Promise<string> {
  const configs = await stripe.billingPortal.configurations.list({ active: true, limit: 100 });
  const existing = configs.data.find((c) => c.metadata?.std35 === PORTAL_CONFIG_TAG);
  if (existing) return existing.id;
  const created = await stripe.billingPortal.configurations.create({
    name: "STD35 — espace client",
    business_profile: { headline: "STD35 — votre abonnement site vitrine" },
    features: {
      payment_method_update: { enabled: true },
      invoice_history: { enabled: true },
      customer_update: { enabled: true, allowed_updates: ["email", "name", "address"] },
      subscription_cancel: { enabled: false },
      subscription_update: { enabled: false },
    },
    metadata: { std35: PORTAL_CONFIG_TAG },
  });
  return created.id;
}

export async function createPortalSession(env: CloudflareEnv, stripe: Stripe, client: ClientRow): Promise<string | null> {
  if (!client.stripe_customer_id) return null;
  const session = await stripe.billingPortal.sessions.create({
    customer: client.stripe_customer_id,
    configuration: await portalConfigurationId(stripe),
    locale: "fr",
    return_url: `${env.BETTER_AUTH_URL.replace(/\/$/, "")}/dashboard/abonnement`,
  });
  return session.url;
}

export type BillingResult = { ok: true } | { ok: false; error: string };

/** « 2027-12-08 » → « 08/12/2027 » */
function frenchDate(iso: string | null | undefined) {
  return (iso ?? "").split("-").reverse().join("/");
}

/**
 * Résiliation (cancel = true), possible à tout moment et sans engagement : elle prend effet à la fin du mois payé,
 * sans autre prélèvement. Le site est ensuite suspendu jusqu'à ce que le client reprenne l'abonnement.
 * cancel = false annule une résiliation programmée.
 */
export async function setCancellation(env: CloudflareEnv, stripe: Stripe, client: ClientRow, cancel: boolean): Promise<BillingResult> {
  if (!client.stripe_subscription_id || !client.subscription_status || !ONGOING.has(client.subscription_status)) {
    return { ok: false, error: "Aucun abonnement en cours." };
  }
  const subscriptionId = client.stripe_subscription_id;

  if (cancel) {
    // Une ancienne date de fin (abonnement pris quand il y avait un engagement) est d'abord retirée :
    // Stripe refuse cancel_at et cancel_at_period_end dans le même appel.
    const sub = await stripe.subscriptions.retrieve(subscriptionId);
    if (sub.cancel_at && !sub.cancel_at_period_end) await stripe.subscriptions.update(subscriptionId, { cancel_at: "" });
    await stripe.subscriptions.update(subscriptionId, { cancel_at_period_end: true });
  } else {
    const sub = await stripe.subscriptions.retrieve(subscriptionId);
    await stripe.subscriptions.update(
      subscriptionId,
      sub.cancel_at_period_end ? { cancel_at_period_end: false } : { cancel_at: "" }
    );
  }

  const updated = await syncSubscription(env, stripe, subscriptionId);
  const lastDay = frenchDate(updated?.cancel_at);
  await activityStatement(
    env.DB,
    client.id,
    "billing",
    cancel ? "Résiliation programmée" : "Résiliation annulée",
    cancel
      ? `Votre site reste en ligne jusqu'au ${lastDay}, sans autre prélèvement. Ensuite, vos contenus sont gardés 14 jours si vous voulez reprendre.`
      : "Votre abonnement continue normalement."
  ).run();
  return { ok: true };
}

/** Corps de requête { acceptCgv: true } : la case « J'accepte les CGV » a été cochée. */
export async function cgvAccepted(request: Request): Promise<boolean> {
  const body = (await request.json().catch(() => null)) as { acceptCgv?: unknown } | null;
  return body?.acceptCgv === true;
}

export const CGV_REQUIRED = "Cochez la case « J'accepte les CGV » pour continuer.";

/** Le client peut-il reprendre son abonnement ? (site suspendu, plus d'abonnement en cours) */
export function canResume(client: ClientRow) {
  return client.site_status === "suspended" && !hasOngoingSubscription(client);
}

// ---------------------------------------------------------------------------
// Webhook
// ---------------------------------------------------------------------------

/** Événements écoutés : à cocher aussi dans le tableau de bord Stripe (Développeurs > Webhooks). */
export const WEBHOOK_EVENTS = [
  "checkout.session.completed",
  "checkout.session.async_payment_succeeded",
  "customer.subscription.created",
  "customer.subscription.updated",
  "customer.subscription.deleted",
  "customer.updated",
  "invoice.finalized",
  "invoice.paid",
  "invoice.payment_failed",
  "invoice.voided",
  "invoice.marked_uncollectible",
] as const;

export async function handleStripeEvent(env: CloudflareEnv, stripe: Stripe, event: Stripe.Event) {
  switch (event.type) {
    case "checkout.session.completed":
    case "checkout.session.async_payment_succeeded":
      await fulfillCheckout(env, stripe, event.data.object.id);
      return;

    case "customer.subscription.created":
    case "customer.subscription.updated":
    case "customer.subscription.deleted":
      await syncSubscription(env, stripe, event.data.object.id);
      return;

    // Moyen de paiement changé depuis le portail : il devient le moyen par défaut du client Stripe.
    case "customer.updated": {
      const client = await clientByCustomer(env.DB, event.data.object.id);
      if (client?.stripe_subscription_id) await syncSubscription(env, stripe, client.stripe_subscription_id);
      return;
    }

    case "invoice.finalized":
    case "invoice.paid":
    case "invoice.payment_failed":
    case "invoice.voided":
    case "invoice.marked_uncollectible":
      if (event.data.object.id) {
        await syncInvoice(env, stripe, event.data.object.id, event.type === "invoice.payment_failed");
      }
      return;

    default:
      return;
  }
}
