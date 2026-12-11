import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth/server";
import { updateClient } from "@/lib/admin/server";
import { jsonError } from "@/lib/dashboard/request";
import { markApproved, triggerBuild } from "@/lib/sites/server";

/**
 * Admin : création automatique du site.
 * { action: "relancer", feedback?: string } : nouvelle version (avec le commentaire d'Ethan s'il y en a un).
 * { action: "valider" } : l'aperçu part chez le client (« Aperçu prêt » + email).
 */
export async function POST(request: Request, ctx: RouteContext<"/api/admin/clients/[id]/build">) {
  const admin = await getAdminSession();
  if (!admin) return jsonError("Accès réservé à l'équipe STD35.", 403);
  const { id } = await ctx.params;
  const body = (await request.json().catch(() => null)) as { action?: unknown; feedback?: unknown } | null;

  if (body?.action === "relancer") {
    const result = await triggerBuild(admin.env, id, {
      feedback: typeof body.feedback === "string" ? body.feedback : "",
    });
    if (!result.ok) return jsonError(result.error);
    return NextResponse.json(result);
  }

  if (body?.action === "valider") {
    const client = await admin.env.DB.prepare("SELECT build_state, preview_url FROM clients WHERE id = ?")
      .bind(id)
      .first<{ build_state: string | null; preview_url: string | null }>();
    if (!client) return jsonError("Client introuvable.", 404);
    if (client.build_state !== "awaiting_ethan") return jsonError("Aucun aperçu en attente de validation.");
    const result = await updateClient(admin.env, id, { siteStatus: "preview_ready" });
    if (!result.ok) return jsonError(result.error);
    await markApproved(admin.env.DB, id);
    return NextResponse.json({ ok: true });
  }

  return jsonError('action doit valoir "relancer" ou "valider".');
}
