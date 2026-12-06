import { NextResponse } from "next/server";
import { getEnv, getSession } from "@/lib/auth/server";
import { jsonError } from "@/lib/dashboard/request";
import { BUSINESS_TYPES, createClient, getClientByUserId } from "@/lib/dashboard/server";
import type { BusinessType } from "@/lib/dashboard/types";

/** Crée la fiche commerce du compte connecté (étape « Bienvenue » juste après l'inscription). */
export async function POST(request: Request) {
  const session = await getSession();
  if (!session) return jsonError("Session expirée : reconnectez-vous.", 401);
  const env = await getEnv();

  if (await getClientByUserId(env.DB, session.user.id)) {
    return NextResponse.json({ ok: true });
  }

  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  const field = (key: string, max: number) => (typeof body?.[key] === "string" ? (body[key] as string).trim().slice(0, max) : "");
  const ownerName = field("ownerName", 120) || session.user.name;
  const businessName = field("businessName", 120);
  const city = field("city", 120);
  const phone = field("phone", 40);
  const businessType = field("businessType", 20) as BusinessType;

  if (!ownerName || !businessName || !city) return jsonError("Renseignez votre nom, le nom du commerce et la ville.");
  if (!BUSINESS_TYPES.includes(businessType)) return jsonError("Choisissez le type de commerce.");

  await createClient(env.DB, session.user.id, { ownerName, businessName, businessType, city, phone });
  return NextResponse.json({ ok: true });
}
