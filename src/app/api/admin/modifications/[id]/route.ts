import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth/server";
import { updateModification } from "@/lib/admin/server";
import { jsonError } from "@/lib/dashboard/request";

/** Admin : faire avancer une demande de modification (en cours, faite) et laisser une note au client. */
export async function PATCH(request: Request, ctx: RouteContext<"/api/admin/modifications/[id]">) {
  const admin = await getAdminSession();
  if (!admin) return jsonError("Accès réservé à l'équipe STD35.", 403);
  const { id } = await ctx.params;
  const body = (await request.json().catch(() => null)) as { status?: unknown; adminNote?: unknown } | null;
  if (!body) return jsonError("Requête vide.");
  const result = await updateModification(admin.env.DB, id, body);
  if (!result.ok) return jsonError(result.error);
  return NextResponse.json({ ok: true });
}
