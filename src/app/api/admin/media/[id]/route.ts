import { getAdminSession } from "@/lib/auth/server";
import { jsonError } from "@/lib/dashboard/request";

/** Admin : ouvrir ou télécharger un fichier envoyé par un client (lu dans R2). */
export async function GET(_request: Request, ctx: RouteContext<"/api/admin/media/[id]">) {
  const admin = await getAdminSession();
  if (!admin) return jsonError("Accès réservé à l'équipe STD35.", 403);
  const { id } = await ctx.params;
  const row = await admin.env.DB.prepare("SELECT r2_key, mime_type, filename FROM media_assets WHERE id = ?")
    .bind(id)
    .first<{ r2_key: string; mime_type: string; filename: string }>();
  if (!row || !admin.env.MEDIA) return jsonError("Fichier introuvable.", 404);
  const object = await admin.env.MEDIA.get(row.r2_key);
  if (!object) return jsonError("Fichier introuvable.", 404);
  return new Response(object.body as unknown as ReadableStream, {
    headers: {
      "Content-Type": row.mime_type,
      "Content-Disposition": `inline; filename*=UTF-8''${encodeURIComponent(row.filename)}`,
      "Cache-Control": "private, max-age=600",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
