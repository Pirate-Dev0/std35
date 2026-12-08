/**
 * Garde commune des routes /api/dashboard/* : session Better Auth + fiche commerce du compte.
 */
import { NextResponse } from "next/server";
import { getEnv, getSession } from "@/lib/auth/server";
import { getClientByUserId, loadDashboardState, type ClientRow } from "./server";

export type ClientContext = {
  env: CloudflareEnv;
  user: { id: string; email: string; name: string };
  client: ClientRow;
};

export function jsonError(error: string, status = 400) {
  return NextResponse.json({ ok: false, error }, { status });
}

/** Renvoie le contexte du client connecté, ou une réponse d'erreur (401 / 404) à retourner telle quelle. */
export async function requireClient(): Promise<ClientContext | Response> {
  const session = await getSession();
  if (!session) return jsonError("Session expirée : reconnectez-vous.", 401);
  const env = await getEnv();
  const client = await getClientByUserId(env.DB, session.user.id);
  if (!client) return jsonError("Terminez d'abord la création de votre espace.", 404);
  return { env, user: session.user, client };
}

/** Réponse standard après une action : l'état complet à jour, relu dans D1. */
export async function stateResponse(ctx: ClientContext) {
  const client = (await getClientByUserId(ctx.env.DB, ctx.user.id)) ?? ctx.client;
  const state = await loadDashboardState(ctx.env.DB, ctx.user, client);
  return NextResponse.json({ ok: true, state });
}
