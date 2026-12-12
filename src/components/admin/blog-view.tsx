"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowUpRight, Check, Download, ExternalLink, Loader2, PenLine, RotateCcw, Sparkles, Trash2 } from "lucide-react";
import type { Cible } from "@/lib/blog";
import { cn } from "@/lib/utils";
import {
  Badge,
  buttonClass,
  EmptyState,
  FieldLabel,
  inputClass,
  Notice,
  PageHeader,
  textareaClass,
} from "@/components/dashboard/ui";
import { AdminPanel, downloadCsv } from "./admin-ui";
import { useBuildPolling } from "./build-card";

export type BlogArticleItem = {
  number: number;
  slug: string;
  url: string;
  ago: string;
  updatedAgo: string;
  titre: string;
  description: string;
  cible: Cible | null;
  motCle: string;
  mots: number;
  image: string | null;
  imageAlt: string;
  error: string | null;
};

export type BlogRunItem = {
  id: number;
  status: string;
  conclusion: string | null;
  event: string;
  title: string;
  url: string;
  when: string;
};

export type WaitlistItem = { email: string; trade: string | null; source: string | null; when: string };

const CIBLE_LABEL: Record<Cible, string> = {
  restaurants: "Restaurants",
  local: "Val-d'Oise",
  metiers: "Autres métiers",
};

type Message = { tone: "ok" | "danger"; text: string } | null;

async function postBlog(body: Record<string, unknown>): Promise<{ error?: string }> {
  try {
    const response = await fetch("/api/admin/blog", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const data = (await response.json().catch(() => null)) as { ok?: boolean; error?: string } | null;
    if (!response.ok || !data?.ok) return { error: data?.error ?? "Action impossible. Réessayez." };
    return {};
  } catch {
    return { error: "Pas de connexion internet. Réessayez." };
  }
}

const runActive = (r: BlogRunItem) => r.status !== "completed";

function runBadge(run: BlogRunItem) {
  if (runActive(run)) return { tone: "accent" as const, label: run.status === "queued" ? "En file" : "Claude écrit" };
  if (run.conclusion === "success") return { tone: "ok" as const, label: "Terminé" };
  if (run.conclusion === "cancelled") return { tone: "neutral" as const, label: "Annulé" };
  return { tone: "danger" as const, label: "Échec" };
}

const EVENT_LABEL: Record<string, string> = {
  schedule: "samedi matin",
  workflow_dispatch: "lancé à la main",
};

/**
 * Admin : le blog. Les articles écrits par Claude attendent dans des PR GitHub ;
 * Valider = merge (en ligne au prochain build, ~4 min), Retouche = Claude reprend l'article, Jeter = PR fermée.
 */
export function BlogView({
  configured,
  error,
  articles,
  runs,
  waitlist,
}: {
  configured: boolean;
  error: string | null;
  articles: BlogArticleItem[];
  runs: BlogRunItem[];
  waitlist: WaitlistItem[];
}) {
  const router = useRouter();
  const [writing, setWriting] = useState(false);
  const [sujet, setSujet] = useState("");
  const [cible, setCible] = useState<"" | Cible>("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<Message>(null);

  const active = runs.some(runActive);
  useBuildPolling(active);

  async function write(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMessage(null);
    const result = await postBlog({ action: "ecrire", sujet, cible });
    setBusy(false);
    if (result.error) return setMessage({ tone: "danger", text: result.error });
    setMessage({ tone: "ok", text: "Lancé : Claude écrit l'article (10 à 30 min). Il apparaîtra ici, à valider." });
    setWriting(false);
    setSujet("");
    setCible("");
    // GitHub met quelques secondes à faire apparaître l'exécution.
    window.setTimeout(() => router.refresh(), 4000);
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Blog"
        subtitle="Claude écrit un article chaque samedi matin. Rien n'est en ligne avant votre validation."
        actions={
          configured && !writing ? (
            <button type="button" onClick={() => setWriting(true)} disabled={active} className={buttonClass("primary", "sm")}>
              <PenLine className="size-4" />
              Écrire un article
            </button>
          ) : null
        }
      />

      {!configured && (
        <Notice tone="danger">
          La section n&apos;est pas encore branchée à GitHub : il manque le secret <code>GITHUB_BLOG_TOKEN</code> sur le Worker
          std35 (jeton fine-grained limité au repo std35 : Contents, Pull requests et Actions en lecture et écriture).
        </Notice>
      )}
      {error && <Notice tone="danger">{error}</Notice>}
      {message && <Notice tone={message.tone}>{message.text}</Notice>}

      {writing && (
        <AdminPanel title="Nouvel article" subtitle="Laissez vide : Claude choisit le sujet et la cible tout seul (rotation du skill)." bodyClassName="p-4 sm:p-5">
          <form onSubmit={write} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-[1fr_220px]">
              <div className="space-y-1.5">
                <FieldLabel htmlFor="blog-sujet">Sujet ou mot-clé (facultatif)</FieldLabel>
                <input
                  id="blog-sujet"
                  value={sujet}
                  onChange={(e) => setSujet(e.target.value)}
                  maxLength={200}
                  placeholder="Ex. : fiche Google d'un restaurant"
                  className={inputClass}
                />
              </div>
              <div className="space-y-1.5">
                <FieldLabel htmlFor="blog-cible">Cible</FieldLabel>
                <select id="blog-cible" value={cible} onChange={(e) => setCible(e.target.value as "" | Cible)} className={inputClass}>
                  <option value="">Au choix de Claude</option>
                  {(Object.keys(CIBLE_LABEL) as Cible[]).map((c) => (
                    <option key={c} value={c}>
                      {CIBLE_LABEL[c]}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <button type="submit" disabled={busy} className={buttonClass("primary", "sm")}>
                {busy ? <Loader2 className="size-4 animate-spin" /> : <Sparkles className="size-4" />}
                Lancer Claude
              </button>
              <button type="button" onClick={() => setWriting(false)} className={buttonClass("secondary", "sm")}>
                Annuler
              </button>
            </div>
          </form>
        </AdminPanel>
      )}

      {runs.length > 0 && <RunsPanel runs={runs} />}

      <section className="space-y-3">
        <h2 className="font-wide text-h2 font-bold text-dash-fg">
          À valider <span className="text-dash-muted tabular-nums">({articles.length})</span>
        </h2>
        {articles.length === 0 ? (
          <EmptyState
            title={configured ? "Aucun article en attente." : "Branchez GitHub pour voir les articles en attente."}
            className="rounded-[12px] border border-dash-line bg-dash-card py-10"
          />
        ) : (
          articles.map((a) => <ArticleCard key={a.number} article={a} disabled={!configured} />)
        )}
      </section>

      <WaitlistPanel entries={waitlist} />
    </div>
  );
}

function RunsPanel({ runs }: { runs: BlogRunItem[] }) {
  return (
    <AdminPanel
      title="Derniers lancements"
      subtitle="L'Action « Écrire un article » sur GitHub. Cette page se met à jour toute seule pendant qu'elle tourne."
      bodyClassName="px-4 py-3 sm:px-5"
    >
      <ul className="divide-y divide-dash-line">
        {runs.map((run) => {
          const badge = runBadge(run);
          return (
            <li key={run.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-2.5 first:pt-0 last:pb-0">
              <Badge tone={badge.tone} dot>
                {badge.label}
                {runActive(run) && <Loader2 className="size-3 animate-spin" />}
              </Badge>
              <span className="min-w-0 flex-1 truncate text-ui text-dash-fg-2">
                {run.when} · {EVENT_LABEL[run.event] ?? run.event}
              </span>
              <a href={run.url} target="_blank" rel="noopener noreferrer" className={buttonClass("ghost", "sm")}>
                Journal
                <ExternalLink className="size-3.5" />
              </a>
            </li>
          );
        })}
      </ul>
    </AdminPanel>
  );
}

function ArticleCard({ article, disabled }: { article: BlogArticleItem; disabled: boolean }) {
  const router = useRouter();
  const [mode, setMode] = useState<null | "retoucher" | "jeter">(null);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState<null | "valider" | "retoucher" | "jeter">(null);
  const [message, setMessage] = useState<Message>(null);
  const [done, setDone] = useState(false);

  async function run(action: "valider" | "retoucher" | "jeter") {
    if (action === "valider" && !window.confirm(`Publier « ${article.titre} » ? Il sera en ligne dans 4 à 5 minutes.`)) return;
    setBusy(action);
    setMessage(null);
    const body =
      action === "retoucher"
        ? { action, numero: article.number, consigne: text }
        : action === "jeter"
          ? { action, numero: article.number, raison: text }
          : { action, numero: article.number };
    const result = await postBlog(body);
    setBusy(null);
    if (result.error) return setMessage({ tone: "danger", text: result.error });
    setMode(null);
    setText("");
    if (action === "valider") {
      setDone(true);
      setMessage({ tone: "ok", text: `Publié : en ligne dans 4 à 5 min sur std35.com/blog/${article.slug}.` });
    } else if (action === "jeter") {
      setDone(true);
      setMessage({ tone: "ok", text: "Article jeté (PR fermée, branche supprimée)." });
    } else {
      setMessage({ tone: "ok", text: "Retouche lancée : Claude reprend l'article (5 à 20 min), dans la même PR." });
    }
    window.setTimeout(() => router.refresh(), action === "retoucher" ? 4000 : 1500);
  }

  return (
    <article className={cn("rounded-[12px] border border-dash-line bg-dash-card", done && "opacity-60")}>
      <div className="flex flex-col gap-4 p-4 sm:flex-row sm:p-5">
        {article.image ? (
          // eslint-disable-next-line @next/next/no-img-element -- couverture lue sur GitHub (pas encore sur le site)
          <img
            src={article.image}
            alt={article.imageAlt}
            loading="lazy"
            className="aspect-[1200/630] w-full shrink-0 rounded-[10px] border border-dash-line object-cover sm:w-56"
          />
        ) : (
          <div className="hidden aspect-[1200/630] w-56 shrink-0 items-center justify-center rounded-[10px] border border-dashed border-dash-line text-meta text-dash-muted sm:flex">
            Pas de couverture
          </div>
        )}
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            {article.cible && <Badge tone="neutral">{CIBLE_LABEL[article.cible]}</Badge>}
            <span className="text-meta text-dash-muted">
              {[`PR #${article.number}`, article.ago, article.updatedAgo ? `modifiée ${article.updatedAgo}` : "", article.mots ? `${article.mots} mots` : ""]
                .filter(Boolean)
                .join(" · ")}
            </span>
          </div>
          <h3 className="mt-1.5 text-body font-semibold text-dash-fg">{article.titre}</h3>
          {article.description && <p className="mt-1 text-meta text-dash-fg-2">{article.description}</p>}
          {article.motCle && (
            <p className="mt-1.5 text-meta text-dash-muted">
              Mot-clé visé : <span className="text-dash-fg-2">{article.motCle}</span>
            </p>
          )}
          {article.error && <p className="mt-1.5 text-meta text-dash-danger-fg">Article illisible : {article.error}</p>}
        </div>
      </div>

      <div className="space-y-3 border-t border-dash-line px-4 py-3 sm:px-5">
        {message && <Notice tone={message.tone}>{message.text}</Notice>}

        {mode && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void run(mode);
            }}
            className="space-y-2"
          >
            <FieldLabel htmlFor={`blog-${mode}-${article.number}`}>
              {mode === "retoucher" ? "Ce que Claude doit changer" : "Pourquoi le jeter (facultatif, gardé sur GitHub)"}
            </FieldLabel>
            <textarea
              id={`blog-${mode}-${article.number}`}
              value={text}
              onChange={(e) => setText(e.target.value)}
              maxLength={2000}
              required={mode === "retoucher"}
              placeholder={
                mode === "retoucher"
                  ? "Ex. : intro trop longue, ajouter un exemple chiffré pour une pizzeria, autre couverture plus lumineuse…"
                  : "Ex. : sujet trop proche de l'article sur les prix."
              }
              className={textareaClass}
            />
            <div className="flex flex-wrap gap-2">
              <button
                type="submit"
                disabled={busy !== null}
                className={buttonClass(mode === "jeter" ? "danger" : "primary", "sm")}
              >
                {busy ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : mode === "jeter" ? (
                  <Trash2 className="size-4" />
                ) : (
                  <RotateCcw className="size-4" />
                )}
                {mode === "jeter" ? "Jeter l'article" : "Lancer la retouche"}
              </button>
              <button type="button" onClick={() => setMode(null)} className={buttonClass("secondary", "sm")}>
                Annuler
              </button>
            </div>
          </form>
        )}

        <div className={cn("flex flex-wrap items-center gap-2", (mode || done) && "hidden")}>
          <a href={`/blog/apercu/${article.number}`} target="_blank" rel="noopener noreferrer" className={buttonClass("secondary", "sm")}>
            Aperçu
            <ArrowUpRight className="size-4" />
          </a>
          <button
            type="button"
            onClick={() => void run("valider")}
            disabled={disabled || busy !== null || Boolean(article.error)}
            className={buttonClass("primary", "sm")}
          >
            {busy === "valider" ? <Loader2 className="size-4 animate-spin" /> : <Check className="size-4" />}
            Valider et publier
          </button>
          <button type="button" onClick={() => setMode("retoucher")} disabled={disabled || busy !== null} className={buttonClass("secondary", "sm")}>
            <RotateCcw className="size-4" />
            Retouche
          </button>
          <button type="button" onClick={() => setMode("jeter")} disabled={disabled || busy !== null} className={buttonClass("ghost", "sm")}>
            <Trash2 className="size-4" />
            Jeter
          </button>
          <a href={article.url} target="_blank" rel="noopener noreferrer" className={buttonClass("ghost", "sm")}>
            PR GitHub
            <ExternalLink className="size-3.5" />
          </a>
        </div>
      </div>
    </article>
  );
}

function WaitlistPanel({ entries }: { entries: WaitlistItem[] }) {
  function exportCsv() {
    downloadCsv("liste-attente-std35.csv", [
      ["Email", "Métier", "Page", "Date"],
      ...entries.map((e) => [e.email, e.trade ?? "", e.source ?? "", e.when]),
    ]);
  }

  return (
    <AdminPanel
      title={`Liste d'attente « autres métiers » (${entries.length})`}
      subtitle="Inscrits depuis l'encadré « Bientôt pour votre métier » des articles. À prévenir quand l'offre s'ouvre à leur métier."
      bodyClassName="px-4 py-3 sm:px-5"
      actions={
        entries.length > 0 ? (
          <button type="button" onClick={exportCsv} className={buttonClass("secondary", "sm")}>
            <Download className="size-4" />
            CSV
          </button>
        ) : null
      }
    >
      {entries.length === 0 ? (
        <p className="text-meta text-dash-muted">Personne pour l&apos;instant.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-ui">
            <thead className="text-meta text-dash-muted">
              <tr>
                <th className="py-2 pr-4 font-medium">Email</th>
                <th className="py-2 pr-4 font-medium">Métier</th>
                <th className="hidden py-2 pr-4 font-medium sm:table-cell">Page</th>
                <th className="py-2 font-medium">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-dash-line">
              {entries.map((e) => (
                <tr key={e.email}>
                  <td className="py-2 pr-4 text-dash-fg">
                    <a href={`mailto:${e.email}`} className="underline-offset-4 hover:underline">
                      {e.email}
                    </a>
                  </td>
                  <td className="py-2 pr-4 text-dash-fg-2">{e.trade ?? "—"}</td>
                  <td className="hidden py-2 pr-4 text-dash-muted sm:table-cell">{e.source?.replace(/^\/blog\//, "") ?? "—"}</td>
                  <td className="py-2 whitespace-nowrap text-dash-muted">{e.when}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </AdminPanel>
  );
}
