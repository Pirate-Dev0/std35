import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth/server";
import { discardArticle, dispatchArticle, publishArticle, requestRetouch } from "@/lib/blog/admin";
import { jsonError } from "@/lib/dashboard/request";

/**
 * Admin : blog (voir src/lib/blog/admin.ts).
 * { action: "ecrire", sujet?, cible? } : lance l'Action « Écrire un article ».
 * { action: "valider", numero } : merge la PR → l'article part en ligne au prochain build.
 * { action: "retoucher", numero, consigne } : Claude reprend l'article dans la même PR.
 * { action: "jeter", numero, raison? } : ferme la PR et supprime la branche.
 */
export async function POST(request: Request) {
  const admin = await getAdminSession();
  if (!admin) return jsonError("Accès réservé à l'équipe STD35.", 403);
  if (!admin.env.GITHUB_BLOG_TOKEN?.trim()) return jsonError("GITHUB_BLOG_TOKEN n'est pas configuré sur le Worker.");

  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  const text = (key: string) => (typeof body?.[key] === "string" ? (body[key] as string) : "");
  const numero = typeof body?.numero === "number" && Number.isInteger(body.numero) && body.numero > 0 ? body.numero : 0;

  let result: { ok: true } | { ok: false; error: string };
  switch (body?.action) {
    case "ecrire":
      result = await dispatchArticle(admin.env, { sujet: text("sujet"), cible: text("cible") });
      break;
    case "valider":
      if (!numero) return jsonError("Numéro de PR manquant.");
      result = await publishArticle(admin.env, numero);
      break;
    case "retoucher":
      if (!numero) return jsonError("Numéro de PR manquant.");
      result = await requestRetouch(admin.env, numero, text("consigne"));
      break;
    case "jeter":
      if (!numero) return jsonError("Numéro de PR manquant.");
      result = await discardArticle(admin.env, numero, text("raison"));
      break;
    default:
      return jsonError('action doit valoir "ecrire", "valider", "retoucher" ou "jeter".');
  }
  if (!result.ok) return jsonError(result.error);
  return NextResponse.json({ ok: true });
}
