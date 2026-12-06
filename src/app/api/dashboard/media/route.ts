import { jsonError, requireClient, stateResponse } from "@/lib/dashboard/request";
import { addMedia, MAX_UPLOAD_BYTES } from "@/lib/dashboard/server";
import type { MediaAsset } from "@/lib/dashboard/types";

/** Envoi d'un fichier (formulaire multipart : champs « file » et « kind »). */
export async function POST(request: Request) {
  const ctx = await requireClient();
  if (ctx instanceof Response) return ctx;
  const length = Number(request.headers.get("content-length") ?? 0);
  if (length > MAX_UPLOAD_BYTES + 64 * 1024) return jsonError("Fichier trop lourd (10 Mo maximum).", 413);

  const form = await request.formData().catch(() => null);
  const file = form?.get("file");
  const kind = form?.get("kind");
  if (!(file instanceof File) || typeof kind !== "string") return jsonError("Aucun fichier reçu.");

  const result = await addMedia(ctx.env, ctx.client, file, kind as MediaAsset["kind"]);
  if (!result.ok) return jsonError(result.error, 400);
  return stateResponse(ctx);
}
