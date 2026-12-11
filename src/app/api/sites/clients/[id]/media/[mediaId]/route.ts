import { getEnv } from "@/lib/auth/server";
import { jsonError } from "@/lib/dashboard/request";
import { checkSitesToken } from "@/lib/sites/server";

/** GitHub Action (jeton SITES_API_TOKEN) : télécharge une photo, un logo ou une carte du client (lu dans R2). */
export async function GET(request: Request, ctx: RouteContext<"/api/sites/clients/[id]/media/[mediaId]">) {
  const env = await getEnv();
  const denied = checkSitesToken(request, env);
  if (denied) return denied;
  const { id, mediaId } = await ctx.params;
  const row = await env.DB.prepare(
    "SELECT r2_key, mime_type, filename FROM media_assets WHERE id = ? AND client_id = ? AND kind IN ('logo', 'photo', 'menu_pdf')"
  )
    .bind(mediaId, id)
    .first<{ r2_key: string; mime_type: string; filename: string }>();
  if (!row || !env.MEDIA) return jsonError("Fichier introuvable.", 404);
  const object = await env.MEDIA.get(row.r2_key);
  if (!object) return jsonError("Fichier introuvable.", 404);
  return new Response(object.body as unknown as ReadableStream, {
    headers: {
      "Content-Type": row.mime_type,
      "Content-Disposition": `attachment; filename*=UTF-8''${encodeURIComponent(row.filename)}`,
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
