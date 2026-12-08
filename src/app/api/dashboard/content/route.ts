import { jsonError, requireClient, stateResponse } from "@/lib/dashboard/request";
import { saveContent } from "@/lib/dashboard/server";

export async function PUT(request: Request) {
  const ctx = await requireClient();
  if (ctx instanceof Response) return ctx;
  const body = (await request.json().catch(() => null)) as { content?: unknown; submit?: unknown } | null;
  if (!body || typeof body.content !== "object" || body.content === null) return jsonError("Contenu manquant.");
  await saveContent(ctx.env.DB, ctx.client, body.content, body.submit === true);
  return stateResponse(ctx);
}
