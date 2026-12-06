import { jsonError, requireClient, stateResponse } from "@/lib/dashboard/request";
import { validatePreview } from "@/lib/dashboard/server";

export async function POST() {
  const ctx = await requireClient();
  if (ctx instanceof Response) return ctx;
  const result = await validatePreview(ctx.env.DB, ctx.client);
  if (!result.ok) return jsonError(result.error, 409);
  return stateResponse(ctx);
}
