/**
 * Blog : génère la couverture d'un article et l'écrit en public/blog/<adresse>/couverture.jpg
 * (1200 × 630, le format des aperçus Google, Facebook, WhatsApp…).
 *
 *   node scripts/blog-couverture.mjs <adresse> "<scène, en anglais>" [--alt "<texte alternatif>"]
 *   ou : npm run blog:couverture -- <adresse> "<scène>" --alt "<texte alternatif>"
 *
 * Avec --alt, l'en-tête de content/blog/<adresse>.md reçoit aussi `image` et `imageAlt`.
 *
 * Générateur (le premier configuré) :
 *   1. Cloudflare Workers AI, gratuit (10 000 neurons/jour, une couverture ≈ 1 400) :
 *      CLOUDFLARE_AI_TOKEN + CLOUDFLARE_ACCOUNT_ID ; modèle : CLOUDFLARE_IMAGE_MODEL
 *      (défaut @cf/black-forest-labs/flux-2-klein-9b).
 *   2. Gemini (payant, pas d'offre gratuite pour les images) : GEMINI_API_KEY ;
 *      modèle : GEMINI_IMAGE_MODEL (défaut gemini-nano-banana-2.1).
 *   BLOG_IMAGE_PROVIDER=cloudflare|gemini force l'un des deux.
 *
 * Le style commun à toutes les couvertures (photo éditoriale, pas de texte…) est ajouté ici :
 * la scène ne dit que ce qu'on voit.
 *
 * Codes de sortie : 0 = image écrite ; 2 = aucun générateur configuré (l'article part sans) ; 1 = erreur.
 * Les clés ne sont jamais affichées.
 */
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp"; // déjà installé avec Next.js (dépendance de next)

const ROOT = path.resolve(import.meta.dirname, "..");
const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const WIDTH = 1200;
const HEIGHT = 630;

const CF_TOKEN = process.env.CLOUDFLARE_AI_TOKEN?.trim();
const CF_ACCOUNT = process.env.CLOUDFLARE_ACCOUNT_ID?.trim();
const CF_MODEL = process.env.CLOUDFLARE_IMAGE_MODEL || "@cf/black-forest-labs/flux-2-klein-9b";
const GEMINI_KEY = process.env.GEMINI_API_KEY?.trim();
const GEMINI_MODEL = process.env.GEMINI_IMAGE_MODEL || "gemini-nano-banana-2.1";

const STYLE = [
  "Editorial photograph for a French small-business blog, shot on a full-frame camera, natural daylight, warm and honest atmosphere, shallow depth of field, real textures.",
  "Wide landscape composition with the main subject slightly off-center and calm space around it.",
  "Absolutely no text, letters, numbers, logos, brand names, watermarks or user interface anywhere in the image (signs, menus, screens and packaging stay blank or blurred).",
  "No faces looking at the camera; people, if any, are seen from behind, from the side or only as hands.",
  "Not an illustration, not 3D, no stock-photo clichés, no oversaturated colors.",
].join(" ");

function usage(message) {
  console.error(
    `✖ ${message}\nUsage : node scripts/blog-couverture.mjs <adresse> "<scène, en anglais>" [--alt "<texte alternatif>"]`,
  );
  process.exit(1);
}

function parseArgs(argv) {
  const out = { rest: [] };
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === "--alt") out.alt = argv[++i]?.trim();
    else out.rest.push(argv[i]);
  }
  const [slug, ...scene] = out.rest;
  return { slug, scene: scene.join(" ").trim(), alt: out.alt };
}

function pickProvider() {
  const forced = process.env.BLOG_IMAGE_PROVIDER;
  if (forced === "gemini") return GEMINI_KEY ? "gemini" : null;
  if (forced === "cloudflare") return CF_TOKEN && CF_ACCOUNT ? "cloudflare" : null;
  if (CF_TOKEN && CF_ACCOUNT) return "cloudflare";
  if (GEMINI_KEY) return "gemini";
  return null;
}

/** Cloudflare Workers AI (FLUX.2) : formulaire multipart, réponse { result: { image: base64 } }. */
async function viaCloudflare(prompt) {
  const form = new FormData();
  form.append("prompt", prompt);
  form.append("width", "1216"); // multiples de 16, ratio proche de 1200 × 630
  form.append("height", "640");
  const res = await fetch(`https://api.cloudflare.com/client/v4/accounts/${CF_ACCOUNT}/ai/run/${CF_MODEL}`, {
    method: "POST",
    headers: { authorization: `Bearer ${CF_TOKEN}` },
    body: form,
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok || body?.success === false) {
    const msg = body?.errors?.map((e) => e.message).join(" ; ") || `HTTP ${res.status}`;
    throw new Error(`Cloudflare a refusé (${CF_MODEL}) : ${msg}`);
  }
  const b64 = body?.result?.image ?? body?.image;
  if (typeof b64 !== "string" || !b64) throw new Error(`Cloudflare n'a pas renvoyé d'image (${CF_MODEL}).`);
  return { raw: Buffer.from(b64, "base64"), model: CF_MODEL };
}

/** Gemini (Nano Banana) : generateContent avec sortie image. */
async function viaGemini(prompt) {
  const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent`, {
    method: "POST",
    headers: { "content-type": "application/json", "x-goog-api-key": GEMINI_KEY },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: { responseModalities: ["IMAGE"], imageConfig: { aspectRatio: "16:9" } },
    }),
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`Gemini a répondu ${res.status} (${GEMINI_MODEL}) : ${body?.error?.message ?? "réponse illisible"}`);
  const parts = body?.candidates?.[0]?.content?.parts ?? [];
  const image = parts.find((p) => p.inlineData?.data || p.inline_data?.data);
  if (!image) {
    const reason = body?.candidates?.[0]?.finishReason ?? body?.promptFeedback?.blockReason ?? "aucune image renvoyée";
    throw new Error(`Gemini n'a pas renvoyé d'image (${reason}). Reformuler la scène.`);
  }
  return { raw: Buffer.from((image.inlineData ?? image.inline_data).data, "base64"), model: GEMINI_MODEL };
}

/** Ajoute ou remplace `image` et `imageAlt` dans l'en-tête de l'article. */
async function updateArticle(slug, alt) {
  const file = path.join(ROOT, "content/blog", `${slug}.md`);
  const src = await readFile(file, "utf8");
  const m = src.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (!m) throw new Error(`en-tête introuvable dans content/blog/${slug}.md`);
  const lines = m[1].split(/\r?\n/).filter((l) => !/^(image|imageAlt)\s*:/.test(l));
  lines.push(`image: /blog/${slug}/couverture.jpg`, `imageAlt: ${JSON.stringify(alt)}`);
  await writeFile(file, src.replace(m[0], `---\n${lines.join("\n")}\n---`));
  console.log(`✔ En-tête de content/blog/${slug}.md mis à jour (image, imageAlt)`);
}

async function main() {
  const { slug, scene, alt } = parseArgs(process.argv.slice(2));
  if (!slug || !SLUG.test(slug)) usage("adresse d'article manquante ou invalide (minuscules, chiffres, tirets)");
  if (scene.length < 20) usage("description de la scène trop courte");
  if (alt !== undefined && alt.length < 10) usage("texte alternatif (--alt) trop court");

  const provider = pickProvider();
  if (!provider) {
    console.error(
      "⚠ Aucun générateur d'image configuré (CLOUDFLARE_AI_TOKEN + CLOUDFLARE_ACCOUNT_ID, ou GEMINI_API_KEY) : pas de couverture. L'article peut partir sans.",
    );
    process.exit(2);
  }

  const prompt = `${scene}\n\n${STYLE}`;
  const { raw, model } = provider === "cloudflare" ? await viaCloudflare(prompt) : await viaGemini(prompt);

  const dir = path.join(ROOT, "public/blog", slug);
  await mkdir(dir, { recursive: true });
  const jpg = await sharp(raw)
    .resize(WIDTH, HEIGHT, { fit: "cover", position: "attention" })
    .jpeg({ quality: 80, mozjpeg: true, progressive: true })
    .toBuffer();
  await writeFile(path.join(dir, "couverture.jpg"), jpg);
  console.log(`✔ Couverture écrite : /blog/${slug}/couverture.jpg (${WIDTH}×${HEIGHT}, ${Math.round(jpg.length / 1024)} Ko, ${model})`);

  if (alt) await updateArticle(slug, alt);
}

main().catch((e) => {
  console.error(`✖ Couverture : ${e.message}`);
  process.exit(1);
});
