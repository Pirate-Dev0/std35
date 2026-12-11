import { jsonError, requireClient, stateResponse } from "@/lib/dashboard/request";
import { saveContent } from "@/lib/dashboard/server";
import { AUTO_BUILD_TYPES, triggerBuild } from "@/lib/sites/server";

export async function PUT(request: Request) {
  const ctx = await requireClient();
  if (ctx instanceof Response) return ctx;
  const body = (await request.json().catch(() => null)) as { content?: unknown; submit?: unknown } | null;
  if (!body || typeof body.content !== "object" || body.content === null) return jsonError("Contenu manquant.");
  // Première fiche envoyée : le site passe « En création » et, pour un resto ou un café, la création automatique démarre.
  const startsBuild =
    body.submit === true &&
    ctx.client.site_status === "content_pending" &&
    !ctx.client.build_state &&
    AUTO_BUILD_TYPES.includes(ctx.client.business_type);
  await saveContent(ctx.env.DB, ctx.client, body.content, body.submit === true);
  if (startsBuild) {
    // Un échec de lancement ne doit pas bloquer l'envoi de la fiche : Ethan peut relancer depuis l'admin.
    const result = await triggerBuild(ctx.env, ctx.client.id).catch((error: unknown) => ({
      ok: false as const,
      error: error instanceof Error ? error.message : String(error),
    }));
    if (!result.ok || !result.dispatched) {
      console.warn("[std35] création automatique non lancée", ctx.client.id, result.ok ? result.reason : result.error);
    }
  }
  return stateResponse(ctx);
}
