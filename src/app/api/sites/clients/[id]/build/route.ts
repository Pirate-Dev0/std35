import { NextResponse } from "next/server";
import { getEnv } from "@/lib/auth/server";
import { jsonError } from "@/lib/dashboard/request";
import { applyBuildUpdate, checkSitesToken, type BuildUpdate } from "@/lib/sites/server";

/**
 * GitHub Action (jeton SITES_API_TOKEN) : état de la création.
 * { state: "running" } au départ, puis { state: "awaiting_ethan", version, report, legal?, texts? }
 * ou { state: "failed", report }.
 */
export async function POST(request: Request, ctx: RouteContext<"/api/sites/clients/[id]/build">) {
  const env = await getEnv();
  const denied = checkSitesToken(request, env);
  if (denied) return denied;
  const { id } = await ctx.params;
  const body = (await request.json().catch(() => null)) as BuildUpdate | null;
  if (!body || typeof body !== "object") return jsonError("Requête vide.");
  const result = await applyBuildUpdate(env, id, body);
  if (!result.ok) return jsonError(result.error, result.status ?? 400);
  return NextResponse.json({ ok: true });
}
