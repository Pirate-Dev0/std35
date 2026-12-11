"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowUpRight, Check, ExternalLink, Loader2, RotateCcw, Sparkles } from "lucide-react";
import type { AdminBuildItem } from "@/lib/sites/admin";
import type { BuildState } from "@/lib/sites/server";
import { cn } from "@/lib/utils";
import { Badge, buttonClass, FieldLabel, Notice, textareaClass, type Tone } from "@/components/dashboard/ui";
import { BusinessAvatar } from "./admin-ui";

export const BUILD_STATE_META: Record<BuildState, { label: string; tone: Tone; hint: string }> = {
  queued: { label: "En file", tone: "neutral", hint: "Lancement demandé à GitHub, l'Action va démarrer." },
  running: { label: "Claude travaille", tone: "accent", hint: "L'Action tourne : compter 15 à 45 min (60 max)." },
  awaiting_ethan: { label: "À valider", tone: "warn", hint: "Vérifiez l'aperçu, puis validez ou faites refaire." },
  approved: { label: "Validé", tone: "ok", hint: "Cette version est celle que le client et les visiteurs voient." },
  failed: { label: "Échec", tone: "danger", hint: "L'Action s'est arrêtée : le journal GitHub dit pourquoi." },
};

/** Vrai tant qu'il faut rafraîchir l'écran pour suivre l'Action. */
export const isActive = (state: BuildState | null, stuck = false) => (state === "queued" || state === "running") && !stuck;

type BuildResponse = { ok?: boolean; error?: string; dispatched?: boolean; reason?: string };

async function postBuild(clientId: string, body: { action: "relancer" | "valider"; feedback?: string }) {
  try {
    const response = await fetch(`/api/admin/clients/${clientId}/build`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const data = (await response.json().catch(() => null)) as BuildResponse | null;
    if (!response.ok || !data?.ok) return { error: data?.error ?? "Action impossible. Réessayez." };
    return { data };
  } catch {
    return { error: "Pas de connexion internet. Réessayez." };
  }
}

/** Rafraîchit la page toutes les 15 s tant qu'une création tourne (l'Action ne prévient pas le navigateur). */
export function useBuildPolling(active: boolean) {
  const router = useRouter();
  useEffect(() => {
    if (!active) return;
    const timer = window.setInterval(() => router.refresh(), 15_000);
    return () => window.clearInterval(timer);
  }, [active, router]);
}

/**
 * Une création de site par Claude : état, rapport, aperçu, et les deux actions d'Ethan
 * (« Valider » envoie l'aperçu au client, « Refaire » relance l'Action avec un commentaire).
 * `showClient` : nom du commerce en tête (page « Créations Claude ») ; absent sur la fiche client.
 */
export function BuildCard({ build, showClient = false }: { build: AdminBuildItem; showClient?: boolean }) {
  const router = useRouter();
  const [redo, setRedo] = useState(false);
  const [feedback, setFeedback] = useState("");
  const [busy, setBusy] = useState<"valider" | "relancer" | null>(null);
  const [message, setMessage] = useState<{ tone: "ok" | "danger"; text: string } | null>(null);
  const [showPreview, setShowPreview] = useState(build.state === "awaiting_ethan");

  const meta = build.state ? BUILD_STATE_META[build.state] : null;
  const running = isActive(build.state, build.stuck);
  const canValidate = build.state === "awaiting_ethan";
  const canRedo = !running;
  const { report } = build;

  async function validate() {
    setBusy("valider");
    setMessage(null);
    const result = await postBuild(build.clientId, { action: "valider" });
    setBusy(null);
    if (result.error) return setMessage({ tone: "danger", text: result.error });
    setMessage({ tone: "ok", text: "Validé : le client a reçu l'aperçu (« Aperçu prêt » + e-mail)." });
    router.refresh();
  }

  async function relaunch(e: React.FormEvent) {
    e.preventDefault();
    setBusy("relancer");
    setMessage(null);
    const result = await postBuild(build.clientId, { action: "relancer", feedback });
    setBusy(null);
    if (result.error) return setMessage({ tone: "danger", text: result.error });
    if (result.data?.dispatched === false) {
      setMessage({ tone: "danger", text: `Mise en file, mais pas lancée : ${result.data.reason ?? "raison inconnue"}` });
    } else {
      setMessage({ tone: "ok", text: "Relancé : Claude recommence le site. Cette page se met à jour toute seule." });
    }
    setRedo(false);
    setFeedback("");
    router.refresh();
  }

  return (
    <article className="rounded-[12px] border border-dash-line bg-dash-card">
      <header className="flex flex-wrap items-start gap-3 px-4 pt-4 sm:px-5">
        {showClient && <BusinessAvatar name={build.businessName} />}
        <div className="min-w-0 flex-1">
          {showClient && (
            <Link
              href={`/admin/clients/${build.clientId}`}
              className="block truncate text-body font-semibold text-dash-fg underline-offset-4 hover:underline"
            >
              {build.businessName}
            </Link>
          )}
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            {meta ? (
              <Badge tone={build.stuck ? "danger" : meta.tone} dot>
                {build.stuck ? "Bloquée" : meta.label}
                {running && <Loader2 className="size-3 animate-spin" />}
              </Badge>
            ) : (
              <Badge tone="neutral">Pas encore lancée</Badge>
            )}
            <span className="text-meta text-dash-muted">
              {[
                showClient ? build.city : "",
                build.attempts > 0 ? `essai n° ${build.attempts}` : "",
                build.version > 0 ? `version ${build.version}` : "",
                build.ago,
              ]
                .filter(Boolean)
                .join(" · ")}
            </span>
          </div>
          <p className="mt-1 text-meta text-dash-muted">
            {build.stuck
              ? "Aucune nouvelle de l'Action depuis plus de 70 min : elle s'est sûrement arrêtée. Vous pouvez relancer."
              : (meta?.hint ?? "Le site de ce client n'a jamais été créé par Claude.")}
          </p>
        </div>
      </header>

      <div className="space-y-4 px-4 pt-4 pb-4 sm:px-5">
        {build.feedback && (
          <p className="rounded-[8px] bg-dash-subtle px-3 py-2 text-meta text-dash-fg-2">
            <span className="font-semibold">Votre commentaire :</span> {build.feedback}
          </p>
        )}

        {build.state === "failed" && report.erreur && <Notice tone="danger">{report.erreur}</Notice>}

        <ReportLists report={report} />

        {report.notes && (
          <details>
            <summary className="cursor-pointer text-ui font-semibold text-dash-fg-2 hover:text-dash-fg">
              Notes de Claude
            </summary>
            <p className="mt-2 text-meta whitespace-pre-line text-dash-fg-2">{report.notes}</p>
          </details>
        )}

        {report.captures.length > 0 && (
          <details>
            <summary className="cursor-pointer text-ui font-semibold text-dash-fg-2 hover:text-dash-fg">
              Captures des vérifs ({report.captures.length})
            </summary>
            <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">
              {report.captures.map((src) => (
                <a key={src} href={src} target="_blank" rel="noopener noreferrer" className="block">
                  {/* eslint-disable-next-line @next/next/no-img-element -- images du Worker std35-sites */}
                  <img
                    src={src}
                    alt={src.split("/").pop() ?? "Capture"}
                    loading="lazy"
                    className="aspect-[4/3] w-full rounded-[8px] border border-dash-line object-cover object-top"
                  />
                </a>
              ))}
            </div>
          </details>
        )}

        {build.previewUrl && (
          <div>
            <button
              type="button"
              onClick={() => setShowPreview((v) => !v)}
              className="text-ui font-semibold text-dash-fg-2 hover:text-dash-fg"
              aria-expanded={showPreview}
            >
              {showPreview ? "Masquer l'aperçu" : `Voir l'aperçu (version ${build.version})`}
            </button>
            {showPreview && (
              <div className="mt-2 overflow-hidden rounded-[10px] border border-dash-line bg-dash-subtle">
                <iframe
                  src={build.previewUrl}
                  title={`Aperçu du site de ${build.businessName}`}
                  className="h-[560px] w-full bg-white"
                  loading="lazy"
                />
              </div>
            )}
          </div>
        )}

        {message && <Notice tone={message.tone}>{message.text}</Notice>}

        {redo && (
          <form onSubmit={relaunch} className="space-y-2">
            <FieldLabel htmlFor={`feedback-${build.clientId}`}>Ce que Claude doit changer (facultatif)</FieldLabel>
            <textarea
              id={`feedback-${build.clientId}`}
              value={feedback}
              onChange={(e) => setFeedback(e.target.value)}
              maxLength={4000}
              placeholder="Ex. : hero trop sombre, mettre la carte plus haut, photo du plat signature en premier…"
              className={textareaClass}
            />
            <div className="flex flex-wrap gap-2">
              <button type="submit" disabled={busy !== null} className={buttonClass("primary", "sm")}>
                {busy === "relancer" ? <Loader2 className="size-4 animate-spin" /> : <RotateCcw className="size-4" />}
                Relancer la création
              </button>
              <button type="button" onClick={() => setRedo(false)} className={buttonClass("secondary", "sm")}>
                Annuler
              </button>
            </div>
          </form>
        )}

        <div className={cn("flex flex-wrap items-center gap-2", redo && "hidden")}>
          {canValidate && (
            <button type="button" onClick={validate} disabled={busy !== null} className={buttonClass("primary", "sm")}>
              {busy === "valider" ? <Loader2 className="size-4 animate-spin" /> : <Check className="size-4" />}
              Valider et envoyer au client
            </button>
          )}
          {canRedo && (
            <button type="button" onClick={() => setRedo(true)} disabled={busy !== null} className={buttonClass("secondary", "sm")}>
              {build.state ? <RotateCcw className="size-4" /> : <Sparkles className="size-4" />}
              {build.state ? "Refaire" : "Lancer la création"}
            </button>
          )}
          {build.previewUrl && (
            <a href={build.previewUrl} target="_blank" rel="noopener noreferrer" className={buttonClass("secondary", "sm")}>
              Ouvrir l&apos;aperçu
              <ArrowUpRight className="size-4" />
            </a>
          )}
          {report.journal && (
            <a href={report.journal} target="_blank" rel="noopener noreferrer" className={buttonClass("ghost", "sm")}>
              Journal GitHub
              <ExternalLink className="size-3.5" />
            </a>
          )}
        </div>
      </div>
    </article>
  );
}

function ReportLists({ report }: { report: AdminBuildItem["report"] }) {
  const lists = [
    { title: "Points bloquants", items: report.bloquants, className: "text-dash-danger-fg" },
    { title: "Avertissements", items: report.avertissements, className: "text-dash-fg-2" },
    { title: "Infos manquantes dans la fiche", items: report.manques, className: "text-dash-fg-2" },
  ].filter((l) => l.items.length > 0);
  if (lists.length === 0) return null;
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {lists.map((l) => (
        <div key={l.title}>
          <p className="text-meta font-semibold text-dash-fg">{l.title}</p>
          <ul className={cn("mt-1 list-disc space-y-0.5 pl-4 text-meta", l.className)}>
            {l.items.slice(0, 12).map((item) => (
              <li key={item}>{item}</li>
            ))}
            {l.items.length > 12 && <li>… et {l.items.length - 12} autres</li>}
          </ul>
        </div>
      ))}
    </div>
  );
}
