import { jsonError, requireClient, stateResponse } from "@/lib/dashboard/request";
import { getMedia, removeMedia } from "@/lib/dashboard/server";

/** Fichier d'un client, lu dans R2 : seul le compte propriétaire y a accès. */
export async function GET(_request: Request, ctx: RouteContext<"/api/dashboard/media/[id]">) {
  const { id } = await ctx.params;
  const auth = await requireClient();
  if (auth instanceof Response) return auth;
  const row = await getMedia(auth.env.DB, auth.client.id, id);
  if (!row || !auth.env.MEDIA) return jsonError("Fichier introuvable.", 404);
  const object = await auth.env.MEDIA.get(row.r2_key);
  if (!object) return jsonError("Fichier introuvable.", 404);
  return new Response(object.body as unknown as ReadableStream, {
    headers: {
      "Content-Type": row.mime_type,
      "Content-Disposition": `inline; filename*=UTF-8''${encodeURIComponent(row.filename)}`,
      "Cache-Control": "private, max-age=3600",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

export async function DELETE(_request: Request, ctx: RouteContext<"/api/dashboard/media/[id]">) {
  const { id } = await ctx.params;
  const auth = await requireClient();
  if (auth instanceof Response) return auth;
  await removeMedia(auth.env, auth.client, id);
  return stateResponse(auth);
}
