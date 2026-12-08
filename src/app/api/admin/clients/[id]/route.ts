import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth/server";
import { updateClient, type ClientPatch } from "@/lib/admin/server";
import { jsonError } from "@/lib/dashboard/request";

/** Admin : état du site, adresses et infos d'abonnement d'un client. */
export async function PATCH(request: Request, ctx: RouteContext<"/api/admin/clients/[id]">) {
  const admin = await getAdminSession();
  if (!admin) return jsonError("Accès réservé à l'équipe STD35.", 403);
  const { id } = await ctx.params;
  const body = (await request.json().catch(() => null)) as ClientPatch | null;
  if (!body) return jsonError("Requête vide.");
  const result = await updateClient(admin.env, id, body);
  if (!result.ok) return jsonError(result.error);
  return NextResponse.json({ ok: true });
}
