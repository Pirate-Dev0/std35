import { NextResponse } from "next/server";
import { getEnv } from "@/lib/auth/server";
import { jsonError } from "@/lib/dashboard/request";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/**
 * Inscription à la liste d'attente « Bientôt pour votre métier » (blog). Pas de compte requis.
 * Champ piège « site » : rempli = robot, on répond OK sans rien enregistrer.
 * Une adresse déjà inscrite répond OK aussi (on ne dit pas qui est déjà dans la liste).
 */
export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  const text = (key: string, max: number) => (typeof body?.[key] === "string" ? (body[key] as string).trim().slice(0, max) : "");
  if (text("site", 200)) return NextResponse.json({ ok: true });

  const email = text("email", 200).toLowerCase();
  if (!EMAIL.test(email)) return jsonError("Adresse email invalide.");
  const trade = text("metier", 80) || null;
  const source = text("source", 200).startsWith("/blog") ? text("source", 200) : null;

  const env = await getEnv();
  await env.DB.prepare("INSERT OR IGNORE INTO waitlist (email, trade, source) VALUES (?, ?, ?)").bind(email, trade, source).run();
  return NextResponse.json({ ok: true });
}
