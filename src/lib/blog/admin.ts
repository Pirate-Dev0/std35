/**
 * Admin du blog : les articles écrits par Claude attendent dans des PR « article/<adresse> » du repo std35.
 * Valider = merger la PR (le site se reconstruit et l'article part en ligne), Jeter = fermer la PR,
 * Retouche / Écrire un article = lancer l'Action « Écrire un article » (.github/workflows/blog-article.yml).
 *
 * Secret du Worker : GITHUB_BLOG_TOKEN, jeton fine-grained limité au repo std35 (Contents, Pull requests
 * et Actions en lecture/écriture). Absent : la section s'affiche mais dit quoi configurer.
 */
import type { Cible } from "@/lib/blog";

const DEFAULT_REPO = "Pirate-Dev0/std35";
const WORKFLOW = "blog-article.yml";
const WORDS_PER_MINUTE = 220; // comme scripts/blog-build.mjs
const CIBLES: Cible[] = ["restaurants", "local", "metiers"];

export type PendingArticle = {
  /** Champs de l'en-tête, comme l'article publié (voir Article dans @/lib/blog). */
  titre: string;
  titreSeo: string | null;
  description: string;
  date: string;
  maj: string | null;
  cible: Cible;
  motCle: string;
  /** Couverture : adresse brute sur GitHub (pas encore sur le site). */
  image: string | null;
  imageAlt: string | null;
  mots: number;
  minutes: number;
  /** Markdown, images de la branche réécrites vers GitHub. */
  markdown: string;
};

export type PendingPr = {
  number: number;
  title: string;
  branch: string;
  slug: string;
  sha: string;
  url: string;
  createdAt: string;
  updatedAt: string;
  /** Nombre de commits sur la branche (> 1 : l'article a été retouché). */
  commits: number;
  article: PendingArticle | null;
  /** Problème de lecture de l'article (fichier absent, en-tête illisible…). */
  articleError: string | null;
};

export type ArticleRun = {
  id: number;
  status: string;
  conclusion: string | null;
  event: string;
  title: string;
  createdAt: string;
  url: string;
};

export type WaitlistEntry = { email: string; trade: string | null; source: string | null; createdAt: string };

type GhResult<T> = { ok: true; data: T } | { ok: false; status: number; error: string };

function repo(env: CloudflareEnv) {
  return env.BLOG_REPO?.trim() || DEFAULT_REPO;
}

export function blogConfigured(env: CloudflareEnv) {
  return Boolean(env.GITHUB_BLOG_TOKEN?.trim());
}

async function gh<T>(env: CloudflareEnv, path: string, init: { method?: string; body?: unknown; raw?: boolean } = {}): Promise<GhResult<T>> {
  const token = env.GITHUB_BLOG_TOKEN?.trim();
  if (!token) return { ok: false, status: 0, error: "GITHUB_BLOG_TOKEN n'est pas configuré." };
  const response = await fetch(`https://api.github.com/repos/${repo(env)}${path}`, {
    method: init.method ?? "GET",
    headers: {
      Accept: init.raw ? "application/vnd.github.raw" : "application/vnd.github+json",
      Authorization: `Bearer ${token}`,
      "User-Agent": "std35-app",
      "X-GitHub-Api-Version": "2022-11-28",
      ...(init.body !== undefined ? { "Content-Type": "application/json" } : {}),
    },
    body: init.body !== undefined ? JSON.stringify(init.body) : undefined,
    cache: "no-store",
  }).catch(() => null);
  if (!response) return { ok: false, status: 0, error: "GitHub ne répond pas." };
  if (response.status === 204) return { ok: true, data: null as T };
  const text = await response.text();
  if (!response.ok) {
    let message = `HTTP ${response.status}`;
    try {
      message = (JSON.parse(text) as { message?: string }).message ?? message;
    } catch {}
    return { ok: false, status: response.status, error: `GitHub : ${message}` };
  }
  if (init.raw) return { ok: true, data: text as T };
  try {
    return { ok: true, data: JSON.parse(text) as T };
  } catch {
    return { ok: false, status: response.status, error: "Réponse de GitHub illisible." };
  }
}

// ---------------------------------------------------------------------------
// Lecture de l'article (en-tête simple « clé: valeur », comme content/blog/_exemple.md)
// ---------------------------------------------------------------------------

function unquote(value: string): string {
  const v = value.trim();
  if (v.startsWith('"') && v.endsWith('"')) {
    try {
      return JSON.parse(v) as string;
    } catch {
      return v.slice(1, -1);
    }
  }
  if (v.startsWith("'") && v.endsWith("'")) return v.slice(1, -1).replace(/''/g, "'");
  return v;
}

/** Fichier .md de la branche → article prêt pour l'aperçu. Les images de la branche pointent vers GitHub. */
export function parsePendingArticle(source: string, rawBase: string): PendingArticle {
  const m = source.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
  if (!m) throw new Error("En-tête « --- » introuvable.");
  const fields: Record<string, string> = {};
  for (const line of m[1].split(/\r?\n/)) {
    const kv = line.match(/^([A-Za-z]+)\s*:\s*(.*)$/);
    if (kv) fields[kv[1]] = unquote(kv[2]);
  }
  const need = (key: string) => {
    if (!fields[key]) throw new Error(`Champ « ${key} » manquant.`);
    return fields[key];
  };
  const cible = need("cible") as Cible;
  if (!CIBLES.includes(cible)) throw new Error(`Cible inconnue : ${cible}.`);
  // Images ajoutées par l'article (public/blog/<adresse>/…) : pas encore sur le site, on les prend sur GitHub.
  const toRaw = (src: string) => (src.startsWith("/blog/") ? `${rawBase}/public${src}` : src);
  const markdown = m[2].trim().replace(/(!\[[^\]]*\]\()(\/blog\/[^)\s]+)/g, (_, a: string, src: string) => a + toRaw(src));
  const words = markdown.replace(/<!--[\s\S]*?-->/g, " ").split(/\s+/).filter(Boolean).length;
  return {
    titre: need("titre"),
    titreSeo: fields.titreSeo || null,
    description: need("description"),
    date: need("date"),
    maj: fields.maj || null,
    cible,
    motCle: fields.motCle ?? "",
    image: fields.image ? toRaw(fields.image) : null,
    imageAlt: fields.imageAlt || null,
    mots: words,
    minutes: Math.max(1, Math.round(words / WORDS_PER_MINUTE)),
    markdown,
  };
}

type GhPull = {
  number: number;
  title: string;
  html_url: string;
  created_at: string;
  updated_at: string;
  state: string;
  commits?: number;
  head: { ref: string; sha: string; repo: { full_name: string } | null };
};

/** Un article = une branche « article/… » du repo lui-même (jamais une PR venue d'un fork : le repo est public). */
function isArticlePr(env: CloudflareEnv, pr: GhPull) {
  return pr.head.ref.startsWith("article/") && pr.head.repo?.full_name?.toLowerCase() === repo(env).toLowerCase();
}

async function toPending(env: CloudflareEnv, pr: GhPull): Promise<PendingPr> {
  const slug = pr.head.ref.replace(/^article\//, "");
  const rawBase = `https://raw.githubusercontent.com/${repo(env)}/${pr.head.sha}`;
  const file = await gh<string>(env, `/contents/content/blog/${encodeURIComponent(slug)}.md?ref=${pr.head.sha}`, { raw: true });
  let article: PendingArticle | null = null;
  let articleError: string | null = null;
  if (file.ok) {
    try {
      article = parsePendingArticle(file.data, rawBase);
    } catch (e) {
      articleError = (e as Error).message;
    }
  } else {
    articleError = file.status === 404 ? `content/blog/${slug}.md introuvable sur la branche.` : file.error;
  }
  return {
    number: pr.number,
    title: pr.title,
    branch: pr.head.ref,
    slug,
    sha: pr.head.sha,
    url: pr.html_url,
    createdAt: pr.created_at,
    updatedAt: pr.updated_at,
    commits: pr.commits ?? 1,
    article,
    articleError,
  };
}

/** Articles en attente : les PR ouvertes dont la branche commence par « article/ ». */
export async function listPendingArticles(env: CloudflareEnv): Promise<{ prs: PendingPr[]; error: string | null }> {
  const pulls = await gh<GhPull[]>(env, "/pulls?state=open&per_page=50&sort=created&direction=desc");
  if (!pulls.ok) return { prs: [], error: pulls.error };
  const articles = pulls.data.filter((p) => isArticlePr(env, p));
  return { prs: await Promise.all(articles.map((p) => toPending(env, p))), error: null };
}

export async function getPendingArticle(env: CloudflareEnv, number: number): Promise<PendingPr | null> {
  const pr = await gh<GhPull>(env, `/pulls/${number}`);
  if (!pr.ok || pr.data.state !== "open" || !isArticlePr(env, pr.data)) return null;
  return toPending(env, pr.data);
}

/** Dernières exécutions de l'Action « Écrire un article » (pour voir ce qui tourne). */
export async function listArticleRuns(env: CloudflareEnv, count = 5): Promise<ArticleRun[]> {
  type Runs = {
    workflow_runs: { id: number; status: string; conclusion: string | null; event: string; display_title: string; created_at: string; html_url: string }[];
  };
  const runs = await gh<Runs>(env, `/actions/workflows/${WORKFLOW}/runs?per_page=${count}`);
  if (!runs.ok) return [];
  return runs.data.workflow_runs.map((r) => ({
    id: r.id,
    status: r.status,
    conclusion: r.conclusion,
    event: r.event,
    title: r.display_title,
    createdAt: r.created_at,
    url: r.html_url,
  }));
}

// ---------------------------------------------------------------------------
// Actions
// ---------------------------------------------------------------------------

type ActionResult = { ok: true } | { ok: false; error: string };

/** Lance l'Action : nouvel article (sujet / cible facultatifs) ou retouche d'une PR. */
export async function dispatchArticle(
  env: CloudflareEnv,
  inputs: { sujet?: string; cible?: string; pr?: number; consigne?: string },
): Promise<ActionResult> {
  const cible = inputs.cible ?? "";
  if (cible && !CIBLES.includes(cible as Cible)) return { ok: false, error: "Cible inconnue." };
  const body = {
    ref: "main",
    inputs: {
      sujet: (inputs.sujet ?? "").trim().slice(0, 200),
      cible,
      pr: inputs.pr ? String(inputs.pr) : "",
      consigne: (inputs.consigne ?? "").trim().slice(0, 2000),
    },
  };
  const result = await gh(env, `/actions/workflows/${WORKFLOW}/dispatches`, { method: "POST", body });
  return result.ok ? { ok: true } : { ok: false, error: result.error };
}

/** Garde-fou commun : la PR existe, est ouverte et est bien un article. */
async function openArticlePr(env: CloudflareEnv, number: number): Promise<GhResult<GhPull>> {
  const pr = await gh<GhPull>(env, `/pulls/${number}`);
  if (!pr.ok) return pr;
  if (pr.data.state !== "open") return { ok: false, status: 409, error: "Cette PR n'est plus ouverte." };
  if (!isArticlePr(env, pr.data)) return { ok: false, status: 400, error: "Cette PR n'est pas un article du repo." };
  return pr;
}

async function deleteBranch(env: CloudflareEnv, branch: string) {
  // Branche supprimée au mieux : un échec ici ne change rien pour le site.
  await gh(env, `/git/refs/heads/${branch.split("/").map(encodeURIComponent).join("/")}`, { method: "DELETE" });
}

/** Valider : merge de la PR (le site se reconstruit et publie l'article), puis suppression de la branche. */
export async function publishArticle(env: CloudflareEnv, number: number): Promise<ActionResult> {
  const pr = await openArticlePr(env, number);
  if (!pr.ok) return { ok: false, error: pr.error };
  const merged = await gh(env, `/pulls/${number}/merge`, {
    method: "PUT",
    body: { merge_method: "merge", sha: pr.data.head.sha, commit_title: `${pr.data.title} (#${number})` },
  });
  if (!merged.ok) {
    const why = merged.status === 409 ? "la branche a changé entre-temps, rechargez la page" : merged.error;
    return { ok: false, error: `Merge impossible : ${why}` };
  }
  await deleteBranch(env, pr.data.head.ref);
  return { ok: true };
}

/** Jeter : fermeture de la PR (avec la raison en commentaire, si donnée) et suppression de la branche. */
export async function discardArticle(env: CloudflareEnv, number: number, reason = ""): Promise<ActionResult> {
  const pr = await openArticlePr(env, number);
  if (!pr.ok) return { ok: false, error: pr.error };
  if (reason.trim()) {
    await gh(env, `/issues/${number}/comments`, { method: "POST", body: { body: `Article jeté depuis l'admin : ${reason.trim().slice(0, 2000)}` } });
  }
  const closed = await gh(env, `/pulls/${number}`, { method: "PATCH", body: { state: "closed" } });
  if (!closed.ok) return { ok: false, error: closed.error };
  await deleteBranch(env, pr.data.head.ref);
  return { ok: true };
}

/** Retouche : la consigne est gardée en commentaire de la PR, puis l'Action reprend l'article. */
export async function requestRetouch(env: CloudflareEnv, number: number, consigne: string): Promise<ActionResult> {
  const text = consigne.trim();
  if (text.length < 5) return { ok: false, error: "Dites ce qu'il faut changer." };
  const pr = await openArticlePr(env, number);
  if (!pr.ok) return { ok: false, error: pr.error };
  await gh(env, `/issues/${number}/comments`, { method: "POST", body: { body: `Retouche demandée depuis l'admin :\n\n${text.slice(0, 2000)}` } });
  return dispatchArticle(env, { pr: number, consigne: text });
}

// ---------------------------------------------------------------------------
// Liste d'attente « Bientôt pour votre métier » (table waitlist, migration 0004)
// ---------------------------------------------------------------------------

export async function listWaitlist(db: D1Database): Promise<WaitlistEntry[]> {
  const { results } = await db
    .prepare("SELECT email, trade, source, created_at FROM waitlist ORDER BY created_at DESC LIMIT 500")
    .all<{ email: string; trade: string | null; source: string | null; created_at: string }>();
  return results.map((r) => ({ email: r.email, trade: r.trade, source: r.source, createdAt: r.created_at }));
}
