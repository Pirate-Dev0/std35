"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Check, ChevronRight, Copy, Lock, Plus } from "lucide-react";
import { celebrate } from "@/lib/ui/confetti";
import { DAILY_MODIFICATION_LIMIT } from "@/lib/dashboard/constants";
import { contentChecklist, useDashboard } from "@/lib/dashboard/store";
import { cn } from "@/lib/utils";
import { euros, formatDate, plural } from "./format";
import { useOverlays } from "./overlays";
import { CgvConsent } from "./cgv-consent";
import { SitePreviewCanvas } from "./site-preview-canvas";
import { getSiteStageIndex, getSiteStageMeta, SITE_STAGES } from "./status-meta";
import { Badge, buttonClass, EmptyState, iconButtonClass, ProgressBar, Section, Status } from "./ui";

function useGreeting() {
  const [greeting, setGreeting] = useState("Bonjour");
  useEffect(() => {
    const h = new Date().getHours();
    // eslint-disable-next-line react-hooks/set-state-in-effect -- heure lue côté navigateur (export statique)
    setGreeting(h >= 18 || h < 5 ? "Bonsoir" : "Bonjour");
  }, []);
  return greeting;
}

/**
 * Vue d'ensemble : ce qui demande une action, puis 3 chiffres cliquables, puis l'activité.
 * Ordinateur : colonne « votre site » collante à droite (demande de modification + aperçu).
 * Mobile : pas d'aperçu (un téléphone dans un téléphone), une carte compacte avec l'adresse du site.
 */
export function OverviewView() {
  const { state, quotaRemainingToday, contentCompleteness, validateSitePreview, resumeSubscription } = useDashboard();
  const { openModificationModal, toast } = useOverlays();
  const greeting = useGreeting();
  const [copied, setCopied] = useState(false);

  const { client, content, media, activity } = state;
  const stageMeta = client.siteSuspended
    ? { label: "Site hors ligne", tone: "danger" as const, description: "" }
    : getSiteStageMeta(client.siteStatus);
  const currentStageIndex = getSiteStageIndex(client.siteStatus);
  const isLive = client.siteStatus === "live";
  // Vide tant que le premier aperçu n'est pas publié : liens et boutons masqués.
  // Site suspendu : rien à ouvrir, l'adresse ne répond plus.
  const displayUrl = client.siteSuspended ? "" : isLive && client.liveDomain ? `https://${client.liveDomain}` : client.previewUrl;
  const shortUrl = displayUrl.replace(/^https?:\/\//, "");
  const missing = contentChecklist(content, media).filter((c) => !c.done);
  // Abonnement Stripe jamais démarré (vide ou paiement initial inabouti) : chiffres grisés, floutés + cadenas.
  const subscriptionNotStarted = !client.subscriptionStatus || client.subscriptionStatus.startsWith("incomplete");

  const [validating, setValidating] = useState(false);
  const [resuming, setResuming] = useState(false);
  const [acceptCgv, setAcceptCgv] = useState(false);

  async function handleResume() {
    setResuming(true);
    const res = await resumeSubscription(acceptCgv);
    if (res.ok && res.redirecting) {
      toast("Redirection vers le paiement sécurisé…", "info");
      return; // le bouton reste désactivé pendant le départ vers Stripe
    }
    setResuming(false);
    if (!res.ok) toast(res.error, "error");
  }

  async function handleValidate() {
    setValidating(true);
    const res = await validateSitePreview(acceptCgv);
    if (res.ok && res.redirecting) {
      toast("Redirection vers le paiement sécurisé…", "info");
      return; // le bouton reste désactivé pendant le départ vers Stripe
    }
    setValidating(false);
    toast(res.ok ? "Aperçu validé : on lance la mise en ligne." : res.error, res.ok ? "ok" : "error");
  }

  // Arrivée après le paiement (?bienvenue=1, depuis la page « Merci ») : confettis.
  // Paiement abandonné (?paiement=annule) : un message. Puis on nettoie l'adresse.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const welcome = params.has("bienvenue");
    const outcome = params.get("paiement");
    if (!welcome && !outcome) return;
    if (welcome) void celebrate();
    if (outcome === "annule") toast("Paiement annulé : votre aperçu attend toujours votre feu vert.", "info");
    params.delete("bienvenue");
    params.delete("paiement");
    const rest = params.toString();
    window.history.replaceState(null, "", `${window.location.pathname}${rest ? `?${rest}` : ""}`);
  }, [toast]);

  function handleCopyUrl() {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      void navigator.clipboard.writeText(displayUrl).then(
        () => {
          setCopied(true);
          toast("Lien copié.");
          setTimeout(() => setCopied(false), 1800);
        },
        () => toast("Impossible de copier le lien ici.", "error"),
      );
    }
  }

  const stats: StatItem[] = [
    {
      href: "/dashboard/modifications",
      label: "Demandes",
      value: (
        <>
          {quotaRemainingToday}
          <span className="text-dash-faint"> / {DAILY_MODIFICATION_LIMIT}</span>
        </>
      ),
      meta: quotaRemainingToday > 0 ? "disponibles aujourd'hui" : "De nouveau possible demain",
    },
    {
      href: "/dashboard/abonnement",
      label: "Prochain paiement",
      value: euros(client.monthlyPriceHt),
      meta: client.nextBillingDate
        ? `HT, le ${formatDate(client.nextBillingDate)}`
        : client.siteSuspended
          ? "HT, à la reprise"
          : "HT, à la mise en ligne",
    },
    {
      href: missing[0]?.href ?? "/dashboard/infos",
      label: "Contenu du site",
      value: `${contentCompleteness} %`,
      meta: missing.length === 0 ? "Tout est là" : `${missing.length} ${plural(missing.length, "élément")} à compléter`,
    },
  ];

  return (
    <div className="grid grid-cols-1 gap-x-10 gap-y-8 lg:grid-cols-[minmax(0,1fr)_340px] xl:grid-cols-[minmax(0,1fr)_380px]">
      <div className="min-w-0 space-y-8">
        {/* Accueil */}
        <header>
          <h1 className="font-wide text-title font-extrabold tracking-[-0.01em] text-dash-fg max-sm:text-stat">
            {greeting} {client.ownerName.split(" ")[0]}
          </h1>
          <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1">
            <Status tone={stageMeta.tone}>{stageMeta.label}</Status>
            {displayUrl && (
              <a
                href={displayUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="hidden text-ui text-dash-muted underline decoration-dash-line-strong underline-offset-4 hover:text-dash-fg lg:inline"
              >
                {shortUrl}
              </a>
            )}
          </div>
        </header>

        {/* Mobile : l'action principale et le site, sans l'aperçu */}
        <div className="space-y-3 lg:hidden">
          <button
            type="button"
            onClick={() => openModificationModal()}
            className={cn(buttonClass("primary"), "w-full")}
          >
            <Plus className="size-4" />
            Demander une modification
          </button>
          {displayUrl && (
            <div className="flex items-center gap-2 rounded-[12px] border border-dash-line bg-dash-card py-2 pr-2 pl-4">
              <div className="min-w-0 flex-1">
                <p className="text-meta text-dash-muted">Votre site</p>
                <p className="truncate text-ui font-semibold text-dash-fg">{shortUrl}</p>
              </div>
              <button type="button" onClick={handleCopyUrl} aria-label="Copier le lien" className={iconButtonClass()}>
                {copied ? <Check className="size-4" /> : <Copy className="size-4" />}
              </button>
              <a href={displayUrl} target="_blank" rel="noopener noreferrer" className={buttonClass("secondary", "sm")}>
                Ouvrir
                <ArrowUpRight className="size-4" />
              </a>
            </div>
          )}
        </div>

        {/* Ce qui attend le client, selon l'étape */}
        {client.siteSuspended && (
          <NextStep
            title="Votre site est hors ligne."
            text="Votre abonnement est terminé (résiliation ou paiement non reçu). Reprenez-le et votre site revient en ligne tel qu'il était : vos contenus sont gardés 14 jours après la fin de l'abonnement."
            action={
              <button
                type="button"
                onClick={handleResume}
                disabled={resuming || !acceptCgv}
                className={buttonClass("primary")}
              >
                {resuming ? "Un instant…" : "Remettre mon site en ligne"}
              </button>
            }
            footer={<CgvConsent checked={acceptCgv} onChange={setAcceptCgv} />}
          />
        )}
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
            text={`Textes, prix, horaires. Dès votre feu vert, vous enregistrez votre carte ou votre IBAN sur la page sécurisée de Stripe, puis on branche ${client.liveDomain || "votre nom de domaine"}. Retouches utilisées : ${client.previewRevisionsUsed} sur ${client.previewRevisionsMax}.`}
            action={
              <>
                <button
                  type="button"
                  onClick={handleValidate}
                  disabled={validating || !acceptCgv}
                  className={buttonClass("primary")}
                >
                  {validating ? "Un instant…" : "Valider et mettre en ligne"}
                </button>
                <button type="button" onClick={() => openModificationModal()} className={buttonClass("secondary")}>
                  Demander une retouche
                </button>
              </>
            }
            footer={<CgvConsent checked={acceptCgv} onChange={setAcceptCgv} />}
          />
        )}

        <StatStrip items={stats} locked={subscriptionNotStarted} />

        {/* Avancement : seulement pendant la création. Une fois en ligne, l'état suffit (en-tête et barre latérale). */}
        {!isLive && (
          <Section title="Avancement">
            <Stepper stageIndex={currentStageIndex} label={stageMeta.label} description={stageMeta.description} />
          </Section>
        )}

        <Section title="Activité récente">
          {activity.length === 0 ? (
            <EmptyState
              className="py-0"
              title="Rien pour l'instant."
              text="Vos demandes, mises en ligne et factures s'afficheront ici."
            />
          ) : (
            <ol className="divide-y divide-dash-line">
              {activity.slice(0, 5).map((item) => (
                <li
                  key={item.id}
                  className="grid grid-cols-1 gap-1 py-4 first:pt-0 last:pb-0 sm:grid-cols-[112px_minmax(0,1fr)] sm:gap-5"
                >
                  <p className="text-meta text-dash-muted tabular-nums sm:pt-px">{item.timestamp}</p>
                  <div className="min-w-0">
                    <p className="text-ui font-semibold text-dash-fg">{item.title}</p>
                    <p className="mt-0.5 text-ui text-dash-muted">{item.description}</p>
                  </div>
                </li>
              ))}
            </ol>
          )}
        </Section>
      </div>

      {/* Le site du client, tel que ses clients le verront (ordinateur), collé en haut pendant le défilement */}
      <aside className="hidden lg:sticky lg:top-6 lg:flex lg:h-[calc(100svh-4rem)] lg:min-h-[560px] lg:flex-col">
        <button
          type="button"
          onClick={() => openModificationModal()}
          className={cn(buttonClass("primary"), "mb-3 w-full")}
        >
          <Plus className="size-4" />
          Demander une modification
        </button>
        <SitePreviewCanvas client={client} content={content} url={displayUrl} className="min-h-0 flex-1" />
        {displayUrl && (
          <div className="mt-3 flex items-center justify-center gap-6">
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
    </div>
  );
}

/* ───────── Bandeau de chiffres ───────── */

type StatItem = { href: string; label: string; value: React.ReactNode; meta: string };

/** 3 chiffres dans un seul encadré séparé par des filets (pas 3 cartes identiques), chacun mène à sa page. */
function StatStrip({ items, locked = false }: { items: StatItem[]; locked?: boolean }) {
  return (
    <div className="relative overflow-hidden rounded-[12px] border border-dash-line bg-dash-card">
      <div
        inert={locked}
        aria-hidden={locked || undefined}
        className={cn(
          "grid grid-cols-1 divide-y divide-dash-line sm:grid-cols-3 sm:divide-x sm:divide-y-0",
          locked && "pointer-events-none select-none opacity-60 blur-[5px] grayscale",
        )}
      >
        {items.map((item) => (
          <Link
            key={item.label}
            href={item.href}
            className="group grid grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-x-3 px-4 py-3 transition-colors hover:bg-dash-subtle sm:flex sm:flex-col sm:items-stretch sm:p-4 xl:p-5"
          >
            {/* Mobile : libellé et détail à gauche, chiffre à droite. À partir de 640 px : empilés. */}
            <span className="min-w-0">
              <span className="flex items-center justify-between gap-2 text-meta font-medium text-dash-muted">
                {item.label}
                <ChevronRight className="hidden size-4 shrink-0 text-dash-faint transition-transform group-hover:translate-x-0.5 sm:block" />
              </span>
              <span className="block truncate text-meta text-dash-muted sm:hidden">{item.meta}</span>
            </span>
            <span className="font-wide text-h2 font-extrabold text-dash-fg tabular-nums sm:mt-2 sm:text-stat">
              {item.value}
            </span>
            <ChevronRight className="size-4 shrink-0 text-dash-faint sm:hidden" />
            <span className="mt-1 hidden text-meta text-dash-muted sm:block">{item.meta}</span>
          </Link>
        ))}
      </div>
      {/* Abonnement pas encore démarré : voile gris + cadenas au centre, au-dessus du flou. */}
      {locked && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-dash-subtle/60 px-4 text-center">
          <span className="flex size-12 items-center justify-center rounded-full border border-dash-line bg-dash-card text-dash-fg shadow-sm">
            <Lock className="size-5" aria-hidden />
          </span>
          <span className="text-meta font-medium text-dash-fg">Disponible après votre premier paiement</span>
        </div>
      )}
    </div>
  );
}

function NextStep({
  title,
  text,
  action,
  footer,
}: {
  title: string;
  text: string;
  action: React.ReactNode;
  /** Sous le bloc, sur toute la largeur (ex. la case « J'accepte les CGV »). */
  footer?: React.ReactNode;
}) {
  return (
    <div className="rounded-[12px] border border-dash-line bg-dash-subtle p-5">
      <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <Badge tone="warn" dot>
            À faire
          </Badge>
          <p className="mt-2 text-body font-semibold text-dash-fg">{title}</p>
          <p className="mt-1 max-w-[560px] text-ui text-dash-muted">{text}</p>
        </div>
        {/* Mobile : boutons pleine largeur, empilés. Desktop : côte à côte, à droite. */}
        <div className="flex w-full shrink-0 flex-col gap-2 *:w-full sm:w-auto sm:flex-row sm:flex-wrap sm:items-center sm:*:w-auto">
          {action}
        </div>
      </div>
      {footer && <div className="mt-4 border-t border-dash-line pt-4">{footer}</div>}
    </div>
  );
}

/* ───────── Avancement (pendant la création du site) ───────── */

function Stepper({ stageIndex, label, description }: { stageIndex: number; label: string; description: string }) {
  const total = SITE_STAGES.length;
  const pct = Math.round(((stageIndex + 0.5) / total) * 100);
  return (
    <div className="rounded-[12px] border border-dash-line bg-dash-card p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <p className="text-body font-semibold text-dash-fg">{label}</p>
        <p className="text-meta font-medium text-dash-muted tabular-nums">
          Étape {stageIndex + 1} sur {total}
        </p>
      </div>
      <p className="mt-1 text-ui text-dash-muted">{description}</p>
      {/* Barre pour les lecteurs d'écran seulement. Dans son propre conteneur sr-only : posé sur la barre
          elle-même, sr-only perdait contre son w-full et la barre débordait à droite (défilement horizontal). */}
      <div className="sr-only">
        <ProgressBar value={pct} label="Avancement de la création du site" />
      </div>
      <ol className="mt-4 grid grid-cols-5 gap-1.5">
        {SITE_STAGES.map((stage, index) => {
          const done = index < stageIndex;
          const current = index === stageIndex;
          return (
            <li key={stage.key} className="min-w-0" aria-current={current ? "step" : undefined}>
              <span className="block h-1.5 overflow-hidden rounded-full bg-dash-line">
                <span
                  className={cn(
                    "block h-full rounded-full bg-dash-accent transition-[width] duration-500",
                    done ? "w-full" : current ? "w-1/2" : "w-0",
                  )}
                />
              </span>
              <span
                className={cn(
                  "mt-2 block text-meta leading-tight [overflow-wrap:anywhere]",
                  current ? "font-semibold text-dash-fg" : done ? "text-dash-fg-2" : "text-dash-muted",
                )}
              >
                {stage.shortLabel}
              </span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
