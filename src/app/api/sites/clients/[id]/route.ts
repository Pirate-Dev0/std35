import { NextResponse } from "next/server";
import { getEnv } from "@/lib/auth/server";
import { jsonError } from "@/lib/dashboard/request";
import { checkSitesToken, getSiteSource } from "@/lib/sites/server";

/** GitHub Action (jeton SITES_API_TOKEN) : tout ce qu'il faut pour créer le site d'un client. */
export async function GET(request: Request, ctx: RouteContext<"/api/sites/clients/[id]">) {
  const env = await getEnv();
  const denied = checkSitesToken(request, env);
  if (denied) return denied;
  const { id } = await ctx.params;
  const source = await getSiteSource(env, id);
  if (!source) return jsonError("Client introuvable.", 404);
  return NextResponse.json({ ok: true, source }, { headers: { "Cache-Control": "no-store" } });
}
