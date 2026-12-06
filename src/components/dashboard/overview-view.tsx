"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Check, Copy, Plus } from "lucide-react";
import { DAILY_MODIFICATION_LIMIT } from "@/lib/dashboard/constants";
import { useDashboard } from "@/lib/dashboard/store";
import { cn } from "@/lib/utils";
import { useOverlays } from "./overlays";
import { SitePreviewCanvas } from "./site-preview-canvas";
import { getSiteStageIndex, getSiteStageMeta, SITE_STAGES } from "./status-meta";
import { buttonClass, EmptyState, ProgressBar, ReceiptRow, Section, Status } from "./ui";

function useGreeting() {
  const [greeting, setGreeting] = useState("Bonjour");
  useEffect(() => {
    const h = new Date().getHours();
    // eslint-disable-next-line react-hooks/set-state-in-effect -- heure lue côté navigateur (export statique)
    setGreeting(h >= 18 || h < 5 ? "Bonsoir" : "Bonjour");
  }, []);
  return greeting;
}

export function OverviewView() {
  const { state, quotaRemainingToday, contentCompleteness, validateSitePreview } = useDashboard();
  const { openModificationModal, toast } = useOverlays();
  const greeting = useGreeting();
  const [copied, setCopied] = useState(false);

  const { client, content, activity } = state;
  const stageMeta = getSiteStageMeta(client.siteStatus);
  const currentStageIndex = getSiteStageIndex(client.siteStatus);
  const isLive = client.siteStatus === "live";
  // Étapes terminées (l'étape en cours compte pour moitié)
  const progressPct = isLive
    ? 100
    : Math.round(((currentStageIndex + 0.5) / SITE_STAGES.length) * 100);
  // Pas encore d'adresse tant que l'aperçu n'est pas publié : liens masqués.
  const displayUrl = isLive && client.liveDomain ? `https://${client.liveDomain}` : client.previewUrl;
  const shortUrl = displayUrl.replace(/^https?:\/\//, "");

  async function handleValidate() {
    const res = await validateSitePreview();
    toast(res.ok ? "Aperçu validé : on lance la mise en ligne." : res.error, res.ok ? "ok" : "error");
  }

  function handleCopyUrl() {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      void navigator.clipboard.writeText(displayUrl).then(
        () => {
          setCopied(true);
          toast("Lien copié.");
          setTimeout(() => setCopied(false), 1800);
        },
        () => toast("Impossible de copier le lien ici.", "error")
      );
    }
  }

  return (
    // Ordinateur : contenu à gauche, colonne « aperçu du site » fixe à droite (bouton, téléphone, liens).
    // Mobile : l'aperçu passe juste sous l'accueil, avant le reste.
    <div className="grid grid-cols-1 gap-x-12 gap-y-8 lg:grid-cols-[minmax(0,1fr)_400px]">
      {/* Accueil */}
      <header className="lg:col-start-1 lg:row-start-1">
        <div>
          <h1 className="font-wide text-[32px] leading-[1.05] font-extrabold tracking-[-0.01em] text-dash-fg">
            {greeting} {client.ownerName.split(" ")[0]}
          </h1>
          <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-2 text-[15px] text-dash-muted">
            <Status tone={stageMeta.tone}>{stageMeta.label}</Status>
            {displayUrl && (
            <a
              href={displayUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="underline decoration-dash-line-strong underline-offset-4 hover:text-dash-fg"
            >
              {shortUrl}
            </a>
            )}
          </div>
        </div>
      </header>

      {/* Le site du client, tel que ses clients le verront */}
      {/* Ordinateur : la colonne reste à l'écran sur toute la hauteur, sous la barre du haut */}
      <aside className="flex flex-col lg:sticky lg:top-16 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:-mt-12 lg:h-[calc(100svh-4rem)] lg:self-start lg:py-6">
        <button
          type="button"
          onClick={() => openModificationModal()}
          className={cn(buttonClass("primary"), "mb-4 w-full")}
        >
          <Plus className="size-4" />
          Demander une modification
        </button>
        <SitePreviewCanvas
          client={client}
          content={content}
          url={displayUrl}
          className="h-[600px] lg:h-auto lg:min-h-0 lg:flex-1"
        />
        {displayUrl && (
        <div className="mt-4 flex items-center justify-center gap-6">
          <button type="button" onClick={handleCopyUrl} className={buttonClass("ghost")}>
            {copied ? <Check className="size-4" /> : <Copy className="size-4" />}
            Copier le lien
          </button>
          <a href={displayUrl} target="_blank" rel="noopener noreferrer" className={buttonClass("ghost")}>
            Ouvrir
            <ArrowUpRight className="size-4" />
          </a>
        </div>
        )}
      </aside>

      <div className="space-y-12 lg:col-start-1 lg:row-start-2">
        {/* Ce qui attend le client, selon l'étape */}
        {client.siteStatus === "content_pending" && (
          <NextStep
            title="Il ne manque que vos éléments pour démarrer la création."
            text="Votre carte, vos horaires et quelques vraies photos. Une fois envoyés, votre site est en ligne en 7 jours maximum."
            action={
              <Link href="/dashboard/infos" className={buttonClass("primary")}>
                Envoyer mon contenu
              </Link>
            }
          />
        )}
        {client.siteStatus === "preview_ready" && (
          <NextStep
            title="Votre aperçu est prêt : vérifiez-le sur votre téléphone."
            text={`Textes, prix, horaires. Dès votre feu vert, on branche ${client.liveDomain || "votre nom de domaine"}. Retouches utilisées : ${client.previewRevisionsUsed} sur ${client.previewRevisionsMax}.`}
            action={
              <>
                <button type="button" onClick={handleValidate} className={buttonClass("primary")}>
                  Valider et mettre en ligne
                </button>
                <button
                  type="button"
                  onClick={() => openModificationModal()}
                  className={buttonClass("secondary")}
                >
                  Demander une retouche
                </button>
              </>
            }
          />
        )}

        {/* Avancement : carte façon guide « Progress Bar » (01 + 02), en bleu STD35 */}
        <Section title="Avancement">
          <ProgressCard
            stageIndex={currentStageIndex}
            isLive={isLive}
            pct={progressPct}
            label={stageMeta.label}
            description={stageMeta.description}
          />
        </Section>

        <Section title="Aujourd'hui">
          <p className="text-[15px] text-dash-fg">
            {quotaRemainingToday > 0 ? (
              <>
                Il vous reste{" "}
                <strong>
                  {quotaRemainingToday} demande{quotaRemainingToday > 1 ? "s" : ""} de modification
                </strong>{" "}
                sur {DAILY_MODIFICATION_LIMIT}.
              </>
            ) : (
              <>Vos {DAILY_MODIFICATION_LIMIT} demandes du jour sont envoyées.</>
            )}
          </p>
          <p className="mt-2 text-[15px] text-dash-muted">
            Le compteur repart à zéro chaque nuit à minuit. Une demande est en ligne en 15 minutes en
            moyenne.
          </p>
          <div className="mt-6 max-w-[384px]">
            <div className="mb-2 flex items-baseline justify-between text-[13px]">
              <span className="text-dash-muted">Contenu du site complété</span>
              <span className="font-semibold text-dash-fg tabular-nums">{contentCompleteness} %</span>
            </div>
            <ProgressBar value={contentCompleteness} />
          </div>
          <Link href="/dashboard/modifications" className={cn(buttonClass("ghost"), "mt-6")}>
            Voir mes demandes
          </Link>
        </Section>

        <Section title="Votre abonnement">
          <div className="max-w-[480px] space-y-2">
            <ReceiptRow label="Forfait STD35" value={`${client.monthlyPriceHt},00 € HT / mois`} />
            <ReceiptRow label="Engagement" value={`mois ${client.monthsCompleted} sur ${client.commitmentMonths}`} />
            <ReceiptRow label="Prochain prélèvement" value="1er janv. 2027" />
          </div>
          <Link href="/dashboard/factures" className={cn(buttonClass("ghost"), "mt-6")}>
            Factures et détail
          </Link>
        </Section>

        <Section title="Activité récente">
          {activity.length === 0 ? (
            <EmptyState
              className="py-0"
              title="Rien pour l'instant."
              text="Vos demandes, mises en ligne et factures s'afficheront ici."
            />
          ) : (
            <ol className="divide-y divide-dash-line">
              {activity.slice(0, 4).map((item) => (
                <li
                  key={item.id}
                  className="grid grid-cols-1 gap-2 py-4 first:pt-0 sm:grid-cols-[136px_1fr] sm:gap-6"
                >
                  <p className="text-[13px] text-dash-muted">{item.timestamp}</p>
                  <div>
                    <p className="text-[15px] font-semibold text-dash-fg">{item.title}</p>
                    <p className="mt-1 text-[15px] leading-relaxed text-dash-muted">{item.description}</p>
                  </div>
                </li>
              ))}
            </ol>
          )}
        </Section>
      </div>

    </div>
  );
}

function NextStep({ title, text, action }: { title: string; text: string; action: React.ReactNode }) {
  return (
    <div className="flex flex-col items-start justify-between gap-6 rounded-[16px] border border-dash-fg p-6 sm:flex-row sm:items-center">
      <div>
        <p className="text-[15px] font-semibold text-dash-fg">{title}</p>
        <p className="mt-2 max-w-[560px] text-[15px] leading-relaxed text-dash-muted">{text}</p>
      </div>
      <div className="flex shrink-0 flex-wrap items-center gap-2">{action}</div>
    </div>
  );
}

/* ───────── Carte d'avancement ───────── */

function ProgressRing({ pct, children }: { pct: number; children: React.ReactNode }) {
  const r = 26;
  const c = 2 * Math.PI * r;
  return (
    <div className="relative size-16">
      <svg viewBox="0 0 64 64" className="size-16 -rotate-90">
        <circle cx="32" cy="32" r={r} fill="none" strokeWidth="6" className="stroke-dash-accent/15" />
        <circle
          cx="32"
          cy="32"
          r={r}
          fill="none"
          strokeWidth="6"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - pct / 100)}
          className="stroke-dash-accent transition-[stroke-dashoffset] duration-700"
        />
      </svg>
      <span className="absolute inset-0 flex items-center justify-center">{children}</span>
    </div>
  );
}

function ProgressCard({
  stageIndex,
  isLive,
  pct,
  label,
  description,
}: {
  stageIndex: number;
  isLive: boolean;
  pct: number;
  label: string;
  description: string;
}) {
  const total = SITE_STAGES.length;
  return (
    <div className="flex overflow-hidden rounded-[20px] border border-dash-line bg-dash-card shadow-[0_12px_32px_-16px_rgb(31_91_255/0.35)]">
      {/* Panneau bleu clair avec l'anneau */}
      <div className="hidden w-28 shrink-0 flex-col items-center justify-center gap-2 bg-dash-accent/10 sm:flex">
        <ProgressRing pct={pct}>
          {isLive ? (
            <span className="flex size-9 items-center justify-center rounded-full bg-dash-accent text-white">
              <Check className="size-5" strokeWidth={3} />
            </span>
          ) : (
            <span className="font-wide text-[15px] font-extrabold text-dash-accent tabular-nums">
              {stageIndex + 1}/{total}
            </span>
          )}
        </ProgressRing>
        <span className="text-[13px] font-semibold text-dash-accent">
          Étape {Math.min(stageIndex + 1, total)}
        </span>
      </div>

      <div className="min-w-0 flex-1 p-6">
        <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
          <span className="font-wide text-[32px] leading-none font-extrabold text-dash-accent tabular-nums">
            {pct} %
          </span>
          <span className="text-[15px] font-semibold text-dash-fg">{label}</span>
        </div>
        <p className="mt-2 text-[15px] text-dash-muted">{description}</p>

        <ol className="mt-6 grid grid-cols-5 gap-2">
          {SITE_STAGES.map((stage, index) => {
            const done = index < stageIndex || isLive;
            const current = index === stageIndex && !isLive;
            return (
              <li key={stage.key} className="min-w-0">
                <div className="flex flex-col items-start gap-1 sm:flex-row sm:items-center sm:gap-2">
                  <span
                    className={cn(
                      "flex size-4 shrink-0 items-center justify-center rounded-full",
                      done && "bg-dash-accent text-white",
                      current && "border-2 border-dash-accent bg-dash-card",
                      !done && !current && "border-2 border-dash-accent/20"
                    )}
                  >
                    {done && <Check className="size-2.5" strokeWidth={4} />}
                    {current && <span className="size-1.5 rounded-full bg-dash-accent" />}
                  </span>
                  <span
                    className={cn(
                      "text-[13px] leading-tight sm:truncate",
                      current ? "font-bold text-dash-accent" : done ? "font-semibold text-dash-fg" : "text-dash-faint"
                    )}
                  >
                    {stage.shortLabel}
                  </span>
                </div>
                {/* Segment : plein si fait, à moitié si en cours */}
                <span className="mt-2 block h-2 overflow-hidden rounded-full bg-dash-accent/15">
                  <span
                    className={cn(
                      "block h-full rounded-full bg-dash-accent transition-[width] duration-700",
                      done ? "w-full" : current ? "w-1/2" : "w-0"
                    )}
                  />
                </span>
              </li>
            );
          })}
        </ol>
      </div>
    </div>
  );
}
