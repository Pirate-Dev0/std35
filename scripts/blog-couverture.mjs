/**
 * Blog : génère la couverture d'un article avec Gemini (Nano Banana) et l'écrit en
 * public/blog/<adresse>/couverture.jpg (1200 × 630, le format des aperçus Google, Facebook, WhatsApp…).
 *
 *   GEMINI_API_KEY=… node scripts/blog-couverture.mjs <adresse> "<description de l'image, en anglais>"
 *   ou : npm run blog:couverture -- <adresse> "<description>"
 *
 * Le style commun à toutes les couvertures (photo éditoriale, pas de texte…) est ajouté ici :
 * la description ne dit que la scène. Le modèle se change avec GEMINI_IMAGE_MODEL.
 *
 * Codes de sortie : 0 = image écrite ; 2 = pas de clé (l'article part sans couverture) ; 1 = erreur.
 * La clé n'est jamais affichée.
 */
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp"; // déjà installé avec Next.js (dépendance de next)

const ROOT = path.resolve(import.meta.dirname, "..");
const MODEL = process.env.GEMINI_IMAGE_MODEL || "gemini-nano-banana-2.1";
const KEY = process.env.GEMINI_API_KEY?.trim();
const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const WIDTH = 1200;
const HEIGHT = 630;

const STYLE = [
  "Editorial photograph for a French small-business blog, shot on a full-frame camera, natural daylight, warm and honest atmosphere, shallow depth of field, real textures.",
  "Wide 16:9 composition with the main subject slightly off-center and calm space around it.",
  "Absolutely no text, letters, numbers, logos, brand names, watermarks or user interface anywhere in the image (signs, menus, screens and packaging stay blank or blurred).",
  "No faces looking at the camera; people, if any, are seen from behind, from the side or only as hands.",
  "Not an illustration, not 3D, no stock-photo clichés, no oversaturated colors.",
].join(" ");

function usage(message) {
  console.error(`✖ ${message}\nUsage : node scripts/blog-couverture.mjs <adresse> "<description de la scène, en anglais>"`);
  process.exit(1);
}

async function main() {
  const [slug, ...rest] = process.argv.slice(2);
  const scene = rest.join(" ").trim();
  if (!slug || !SLUG.test(slug)) usage("adresse d'article manquante ou invalide (minuscules, chiffres, tirets)");
  if (scene.length < 20) usage("description de la scène trop courte");
  if (!KEY) {
    console.error("⚠ GEMINI_API_KEY absente : pas de couverture. L'article peut partir sans (le champ image est facultatif).");
    process.exit(2);
  }

  const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`, {
    method: "POST",
    headers: { "content-type": "application/json", "x-goog-api-key": KEY },
    body: JSON.stringify({
      contents: [{ parts: [{ text: `${scene}\n\n${STYLE}` }] }],
      generationConfig: { responseModalities: ["IMAGE"], imageConfig: { aspectRatio: "16:9" } },
    }),
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(`Gemini a répondu ${res.status} (${MODEL}) : ${body?.error?.message ?? "réponse illisible"}`);
  }
  const parts = body?.candidates?.[0]?.content?.parts ?? [];
  const image = parts.find((p) => p.inlineData?.data || p.inline_data?.data);
  if (!image) {
    const reason = body?.candidates?.[0]?.finishReason ?? body?.promptFeedback?.blockReason ?? "aucune image renvoyée";
    throw new Error(`Gemini n'a pas renvoyé d'image (${reason}). Reformuler la scène.`);
  }
  const raw = Buffer.from((image.inlineData ?? image.inline_data).data, "base64");

  const dir = path.join(ROOT, "public/blog", slug);
  await mkdir(dir, { recursive: true });
  const out = path.join(dir, "couverture.jpg");
  const jpg = await sharp(raw)
    .resize(WIDTH, HEIGHT, { fit: "cover", position: "attention" })
    .jpeg({ quality: 80, mozjpeg: true, progressive: true })
    .toBuffer();
  await writeFile(out, jpg);
  console.log(`✔ Couverture écrite : /blog/${slug}/couverture.jpg (${WIDTH}×${HEIGHT}, ${Math.round(jpg.length / 1024)} Ko, ${MODEL})`);
}

main().catch((e) => {
  console.error(`✖ Couverture : ${e.message}`);
  process.exit(1);
});
