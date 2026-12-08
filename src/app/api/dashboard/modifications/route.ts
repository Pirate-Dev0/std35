import { jsonError, requireClient, stateResponse } from "@/lib/dashboard/request";
import { createModification } from "@/lib/dashboard/server";

export async function POST(request: Request) {
  const ctx = await requireClient();
  if (ctx instanceof Response) return ctx;
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body) return jsonError("Demande vide.");
  const result = await createModification(ctx.env.DB, ctx.client, body);
  if (!result.ok) return jsonError(result.error, 409);
  return stateResponse(ctx);
}
