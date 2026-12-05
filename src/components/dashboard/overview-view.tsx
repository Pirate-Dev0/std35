"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  Copy,
  History,
  Lock,
  Plus,
  Sparkles,
} from "lucide-react";
import { NEXT_QUOTA_RESET_LABEL } from "@/lib/dashboard/mock-data";
import { useDashboard } from "@/lib/dashboard/store";
import { cn } from "@/lib/utils";
import { useOverlays } from "./overlays";
import { SitePhonePreview } from "./site-phone-preview";
import { getSiteStageIndex, getSiteStageMeta, SITE_STAGES } from "./status-meta";
import {
  Badge,
  buttonClass,
  Card,
  CardHint,
  CardTitle,
  EmptyState,
  FieldLabel,
  ProgressBar,
  TONE_DOT,
} from "./ui";

const QUALITY_CHECKS = [
  "Affichage iPhone, Android & ordinateur",
  "Bouton appeler / réserver vérifié",
  "Domaine enregistré à votre nom",
  "HTTPS & chargement rapide",
];

function useGreeting() {
  const [greeting, setGreeting] = useState("Bonjour");
  useEffect(() => {
    const h = new Date().getHours();
    // eslint-disable-next-line react-hooks/set-state-in-effect -- heure lue côté navigateur (export statique)
    setGreeting(h >= 18 || h < 5 ? "Bonsoir" : h >= 13 ? "Bon après-midi" : "Bonjour");
  }, []);
  return greeting;
}

export function OverviewView() {
  const { state, quotaRemainingThisMonth, contentCompleteness, validateSitePreview } =
    useDashboard();
  const greeting = useGreeting();
  const { openModificationModal, toast } = useOverlays();
  const [copied, setCopied] = useState(false);

  const { client, content, activity } = state;
  const stageMeta = getSiteStageMeta(client.siteStatus);
  const currentStageIndex = getSiteStageIndex(client.siteStatus);
  const isLive = client.siteStatus === "live";
  const displayUrl = isLive ? `https://${client.liveDomain}` : client.previewUrl;
  const shortUrl = displayUrl.replace(/^https?:\/\//, "");
  const commitmentPct = Math.round((client.monthsCompleted / client.commitmentMonths) * 100);

  function handleCopyUrl() {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      void navigator.clipboard.writeText(displayUrl);
      setCopied(true);
      toast("Lien copié dans le presse-papiers.");
      setTimeout(() => setCopied(false), 1800);
    }
  }

  return (
    <div className="space-y-8">
      {/* Accueil */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-[30px] leading-[1.1] font-semibold tracking-[-0.035em] text-dash-fg sm:text-[38px]">
            {greeting} {client.ownerName.split(" ")[0]}{" "}
            <span className="text-[0.85em] text-dash-fg">✦</span>
          </h1>
          <div className="mt-3 flex flex-wrap items-center gap-2 text-[13px] text-dash-muted">
            <Badge tone={stageMeta.tone} dot>
              {stageMeta.label}
            </Badge>
            <span>{shortUrl}</span>
          </div>
        </div>
        <button
          type="button"
          onClick={() => openModificationModal()}
          className={cn(buttonClass("primary"), "self-start sm:self-auto")}
        >
          <Plus className="size-4" />
          Demander une modification
        </button>
      </div>

      {/* Bandeau d'action selon l'étape */}
      {client.siteStatus === "content_pending" && (
        <ActionBanner
          title="Il ne manque que vos éléments pour démarrer la création"
          text="Complétez votre carte, vos horaires et vos photos. Une fois transmis, votre site est en ligne en 7 jours maximum."
          action={
            <Link href="/dashboard/infos" className={buttonClass("primary")}>
              Envoyer mon contenu
              <ArrowRight className="size-4" />
            </Link>
          }
        />
      )}
      {client.siteStatus === "preview_ready" && (
        <ActionBanner
          title="Votre aperçu est prêt à être validé"
          text={`Vérifiez textes, prix et horaires sur mobile. Dès votre feu vert, on connecte ${client.liveDomain} et on active le HTTPS. Retouches utilisées : ${client.previewRevisionsUsed}/${client.previewRevisionsMax}.`}
          action={
            <>
              <button
                type="button"
                onClick={() => openModificationModal("retouche_apercu")}
                className={buttonClass("secondary")}
              >
                Demander une retouche
              </button>
              <button type="button" onClick={validateSitePreview} className={buttonClass("primary")}>
                <Check className="size-4" />
                Valider et mettre en ligne
              </button>
            </>
          }
        />
      )}

      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-2 xl:grid-cols-[minmax(0,1fr)_300px_minmax(0,1fr)]">
        {/* Colonne gauche */}
        <div className="order-1 space-y-5">
          <Card>
            <CardTitle
              aside={
                <span className="text-[12px] font-medium text-dash-faint tabular-nums">
                  Étape {currentStageIndex + 1}/{SITE_STAGES.length}
                </span>
              }
            >
              Avancement du site
            </CardTitle>
            <CardHint>{stageMeta.description}</CardHint>

            <ol className="mt-4 grid grid-cols-2 gap-2.5">
              {SITE_STAGES.map((stage, index) => {
                const done = index < currentStageIndex || isLive;
                const current = index === currentStageIndex && !isLive;
                return (
                  <li
                    key={stage.key}
                    className={cn(
                      "rounded-[14px] border p-3 transition-colors",
                      index === SITE_STAGES.length - 1 && "col-span-2",
                      current
                        ? "border-dash-accent ring-[3px] ring-dash-accent/12"
                        : "border-dash-line"
                    )}
                  >
                    <div className="flex items-center gap-1.5">
                      <span
                        className={cn(
                          "flex size-[18px] items-center justify-center rounded-full",
                          done
                            ? "bg-dash-ok text-white"
                            : current
                              ? "bg-dash-accent text-white"
                              : "bg-dash-subtle"
                        )}
                      >
                        {done ? (
                          <Check className="size-3" strokeWidth={3} />
                        ) : (
                          <span
                            className={cn(
                              "size-1.5 rounded-full",
                              current ? "bg-white" : "bg-dash-faint"
                            )}
                          />
                        )}
                      </span>
                      <span className="text-[11px] font-medium text-dash-faint tabular-nums">
                        0{index + 1}
                      </span>
                    </div>
                    <p className="mt-2 text-[13.5px] font-medium text-dash-fg">{stage.shortLabel}</p>
                  </li>
                );
              })}
            </ol>
          </Card>

          <Card>
            <CardTitle
              aside={
                client.plan === "fondateur" ? (
                  <Badge tone="accent">
                    <Sparkles className="size-3" />
                    Tarif fondateur
                  </Badge>
                ) : null
              }
            >
              Votre formule
            </CardTitle>
            <p className="mt-3 text-[30px] font-semibold tracking-[-0.035em] text-dash-fg tabular-nums">
              {client.monthlyPriceHt} €
              <span className="ml-1.5 text-[13px] font-normal tracking-normal text-dash-muted">
                HT / mois
              </span>
            </p>
            <CardHint className="mt-0.5">Création offerte · hébergement, domaine et 1 modif/mois inclus</CardHint>

            <div className="mt-4">
              <div className="mb-1.5 flex items-center justify-between text-[12.5px]">
                <span className="text-dash-muted">Engagement</span>
                <span className="font-medium text-dash-fg tabular-nums">
                  Mois {client.monthsCompleted} / {client.commitmentMonths}
                </span>
              </div>
              <ProgressBar value={commitmentPct} />
            </div>

            <Link href="/dashboard/factures" className={cn(buttonClass("secondary", "sm"), "mt-4 w-full")}>
              Voir mes factures
              <ArrowRight className="size-3.5 text-dash-faint" />
            </Link>
          </Card>
        </div>

        {/* Aperçu téléphone */}
        <div className="order-2 lg:order-3 lg:col-span-2 xl:order-2 xl:col-span-1">
          <SitePhonePreview client={client} content={content} />
          <div className="mt-4 flex items-center justify-center gap-2">
            <button type="button" onClick={handleCopyUrl} className={buttonClass("secondary", "sm")}>
              {copied ? (
                <>
                  <Check className="size-3.5 text-dash-ok" />
                  Copié
                </>
              ) : (
                <>
                  <Copy className="size-3.5 text-dash-faint" />
                  Copier le lien
                </>
              )}
            </button>
            <a
              href={displayUrl}
              target="_blank"
              rel="noopener noreferrer"
              className={buttonClass("secondary", "sm")}
            >
              Ouvrir
              <ArrowUpRight className="size-3.5 text-dash-faint" />
            </a>
          </div>
        </div>

        {/* Colonne droite */}
        <div className="order-3 space-y-5 lg:order-2 xl:order-3">
          <Card>
            <CardTitle>Ce mois-ci</CardTitle>
            <FieldLabel className="mt-4">Modification incluse</FieldLabel>
            <div className="flex items-baseline gap-2">
              <span className="text-[26px] font-semibold tracking-[-0.03em] text-dash-fg tabular-nums">
                {quotaRemainingThisMonth} / 1
              </span>
              <Badge tone={quotaRemainingThisMonth > 0 ? "ok" : "neutral"}>
                {quotaRemainingThisMonth > 0 ? "Disponible" : "Utilisée"}
              </Badge>
            </div>
            <CardHint>Remise à zéro le {NEXT_QUOTA_RESET_LABEL}</CardHint>

            <FieldLabel className="mt-4">Contenu du site</FieldLabel>
            <div className="flex items-center gap-3">
              <ProgressBar value={contentCompleteness} />
              <span className="shrink-0 text-[12.5px] font-medium text-dash-fg tabular-nums">
                {contentCompleteness} %
              </span>
            </div>

            <Link
              href="/dashboard/modifications"
              className={cn(buttonClass("secondary"), "mt-5 w-full")}
            >
              Voir mes demandes
              <ArrowRight className="size-4 text-dash-faint" />
            </Link>
          </Card>

          <Card>
            <CardTitle
              aside={
                <Badge tone={client.sslActive ? "ok" : "neutral"}>
                  <Lock className="size-3" />
                  {client.sslActive ? "HTTPS" : "En attente"}
                </Badge>
              }
            >
              Votre site
            </CardTitle>
            <div className="mt-4 rounded-[12px] border border-dash-line bg-dash-subtle px-3 py-2.5 text-[13.5px] font-medium text-dash-fg">
              <span className="block truncate">{shortUrl}</span>
            </div>
            <ul className="mt-4 space-y-2">
              {QUALITY_CHECKS.map((label) => (
                <li key={label} className="flex items-center gap-2.5 text-[13px] text-dash-fg-2">
                  <span className="flex size-[18px] shrink-0 items-center justify-center rounded-full bg-dash-ok-soft text-dash-ok-fg">
                    <Check className="size-3" strokeWidth={3} />
                  </span>
                  {label}
                </li>
              ))}
            </ul>
          </Card>

          <Card>
            <CardTitle>Activité récente</CardTitle>
            {activity.length === 0 && (
              <EmptyState
                icon={History}
                title="Rien pour l'instant"
                text="Vos demandes, mises en ligne et factures apparaîtront ici."
                className="py-6"
              />
            )}
            <ol className="mt-4 space-y-4">
              {activity.slice(0, 4).map((item) => (
                <li key={item.id} className="flex gap-3">
                  <span
                    className={cn(
                      "mt-[7px] size-2 shrink-0 rounded-full",
                      item.kind === "site"
                        ? TONE_DOT.ok
                        : item.kind === "modification"
                          ? TONE_DOT.accent
                          : item.kind === "billing"
                            ? TONE_DOT.neutral
                            : TONE_DOT.warn
                    )}
                  />
                  <div className="min-w-0">
                    <p className="text-[13.5px] font-medium text-dash-fg">{item.title}</p>
                    <p className="mt-0.5 text-[12.5px] leading-relaxed text-dash-muted">
                      {item.description}
                    </p>
                    <p className="mt-1 text-[11.5px] text-dash-faint">{item.timestamp}</p>
                  </div>
                </li>
              ))}
            </ol>
          </Card>
        </div>
      </div>
    </div>
  );
}

function ActionBanner({
  title,
  text,
  action,
}: {
  title: string;
  text: string;
  action: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-start justify-between gap-4 rounded-[18px] border border-dash-accent/25 bg-dash-accent-soft p-5 sm:flex-row sm:items-center">
      <div className="space-y-1">
        <p className="text-[14.5px] font-semibold text-dash-fg">{title}</p>
        <p className="text-[13px] leading-relaxed text-dash-fg-2">{text}</p>
      </div>
      <div className="flex shrink-0 flex-wrap items-center gap-2">{action}</div>
    </div>
  );
}
