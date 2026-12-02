"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  CreditCard,
  FileText,
  Globe,
  Lock,
  Monitor,
  PencilLine,
  Phone,
  ShieldCheck,
  Smartphone,
  Sparkles,
} from "lucide-react";
import { NEXT_QUOTA_RESET_LABEL } from "@/lib/dashboard/mock-data";
import { useDashboard } from "@/lib/dashboard/store";
import { cn } from "@/lib/utils";
import {
  DESIGN_STYLE_LABELS,
  getSiteStageIndex,
  getSiteStageMeta,
  SITE_STAGES,
} from "./status-meta";

const QUALITY_CHECKS = [
  "Affichage iPhone, Android & ordinateur",
  "Bouton appeler / réserver vérifié",
  "Domaine enregistré à votre nom",
  "Certificat HTTPS & chargement rapide",
  "Google Maps & mentions légales",
];

export function OverviewView() {
  const {
    state,
    quotaRemainingThisMonth,
    contentCompleteness,
    validateSitePreview,
  } = useDashboard();
  const [device, setDevice] = useState<"desktop" | "mobile">("desktop");
  const [copied, setCopied] = useState(false);

  const { client, content, media, activity } = state;
  const stageMeta = getSiteStageMeta(client.siteStatus);
  const currentStageIndex = getSiteStageIndex(client.siteStatus);
  const displayUrl =
    client.siteStatus === "live"
      ? `https://${client.liveDomain}`
      : client.previewUrl;
  const shortUrl =
    client.siteStatus === "live"
      ? client.liveDomain
      : client.previewUrl.replace(/^https?:\/\//, "");

  const totalMenuItems = content.menu.reduce(
    (sum, category) => sum + category.items.length,
    0
  );
  const photoCount = media.filter((m) => m.kind === "photo").length;
  const commitmentPct = Math.min(
    100,
    Math.round((client.monthsCompleted / client.commitmentMonths) * 100)
  );

  function handleCopyUrl() {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      void navigator.clipboard.writeText(displayUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    }
  }

  return (
    <div className="space-y-6">
      {/* En-tête de bienvenue */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-[13px] font-medium text-neutral-500">
            Bonjour {client.ownerName.split(" ")[0]},
          </p>
          <h2 className="mt-0.5 text-[24px] font-semibold tracking-[-0.025em] text-neutral-950">
            {client.businessName}
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[12px] font-medium",
              stageMeta.badgeClass
            )}
          >
            <span className={cn("size-1.5 rounded-full", stageMeta.dotClass)} />
            {stageMeta.label}
          </span>
          <span className="inline-flex items-center gap-1 rounded-full border border-neutral-200 bg-white px-2.5 py-1 text-[12px] font-medium text-neutral-600">
            {DESIGN_STYLE_LABELS[client.designStyle]}
          </span>
        </div>
      </div>

      {/* Bandeau d'action contextuel selon l'étape du site */}
      {client.siteStatus === "content_pending" && (
        <div className="flex flex-col items-start justify-between gap-4 rounded-2xl border border-amber-200/90 bg-amber-50/70 p-4 sm:flex-row sm:items-center sm:px-5">
          <div className="space-y-1">
            <p className="text-[14px] font-semibold text-amber-950">
              Il ne manque que vos éléments pour démarrer la création
            </p>
            <p className="text-[13px] text-amber-900/80">
              Complétez votre carte, vos horaires et vos photos réelles. Une fois transmis, votre site est en ligne en 7 jours maximum.
            </p>
          </div>
          <Link
            href="/dashboard/contenu"
            className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg bg-neutral-900 px-3.5 text-[13px] font-medium text-white transition-colors hover:bg-neutral-800"
          >
            Envoyer mon contenu
            <ArrowRight className="size-3.5" />
          </Link>
        </div>
      )}

      {client.siteStatus === "building" && (
        <div className="flex flex-col items-start justify-between gap-4 rounded-2xl border border-indigo-200/80 bg-indigo-50/60 p-4 sm:flex-row sm:items-center sm:px-5">
          <div className="space-y-1">
            <p className="text-[14px] font-semibold text-indigo-950">
              Votre site est en cours de création
            </p>
            <p className="text-[13px] text-indigo-900/80">
              Nous préparons votre mise en page et retouchons vos photos. Vous recevrez un email dès que votre lien d&apos;aperçu sera prêt.
            </p>
          </div>
          <span className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-indigo-200 bg-white px-3 py-1.5 text-[12px] font-medium text-indigo-700">
            <Clock className="size-3.5" />
            Délai garanti : 7 jours max
          </span>
        </div>
      )}

      {client.siteStatus === "preview_ready" && (
        <div className="flex flex-col items-start justify-between gap-4 rounded-2xl border border-neutral-900/15 bg-white p-5 shadow-[0_1px_3px_rgba(0,0,0,0.04)] sm:flex-row sm:items-center">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-900">
                Action requise
              </span>
              <span className="text-[12px] text-neutral-500">
                Retouches avant mise en ligne : {client.previewRevisionsUsed}/
                {client.previewRevisionsMax} utilisée
              </span>
            </div>
            <p className="text-[15px] font-semibold text-neutral-950">
              Votre aperçu est prêt à être validé
            </p>
            <p className="text-[13px] text-neutral-600">
              Vérifiez les textes, prix et horaires sur mobile. Dès votre feu vert, nous connectons{" "}
              <span className="font-medium text-neutral-900">{client.liveDomain}</span> et activons le HTTPS.
            </p>
          </div>
          <div className="flex shrink-0 flex-wrap items-center gap-2">
            <Link
              href="/dashboard/modifications"
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-neutral-200 bg-white px-3.5 text-[13px] font-medium text-neutral-800 transition-colors hover:bg-neutral-50"
            >
              Demander une retouche
            </Link>
            <button
              type="button"
              onClick={validateSitePreview}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-neutral-900 px-3.5 text-[13px] font-medium text-white transition-colors hover:bg-neutral-800"
            >
              <Check className="size-4" />
              Valider et mettre en ligne
            </button>
          </div>
        </div>
      )}

      {/* 4 cartes KPI clés */}
      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-2xl border border-neutral-200/80 bg-white p-4 shadow-[0_1px_2px_rgba(16,24,40,0.03)]">
          <div className="flex items-center justify-between text-[12px] font-medium text-neutral-500">
            <span>Domaine & sécurité</span>
            <Globe className="size-4 text-neutral-400" />
          </div>
          <p className="mt-2.5 truncate text-[16px] font-semibold tracking-[-0.01em] text-neutral-950">
            {client.liveDomain}
          </p>
          <p className="mt-1 flex items-center gap-1.5 text-[12px] text-neutral-500">
            <ShieldCheck className="size-3.5 text-emerald-600" />
            {client.sslActive ? "HTTPS actif · à votre nom" : "Réservé à votre nom"}
          </p>
        </div>

        <Link
          href="/dashboard/modifications"
          className="group rounded-2xl border border-neutral-200/80 bg-white p-4 shadow-[0_1px_2px_rgba(16,24,40,0.03)] transition-colors hover:border-neutral-300"
        >
          <div className="flex items-center justify-between text-[12px] font-medium text-neutral-500">
            <span>Modification du mois</span>
            <PencilLine className="size-4 text-neutral-400 transition-colors group-hover:text-neutral-700" />
          </div>
          <div className="mt-2.5 flex items-baseline gap-2">
            <p className="text-[20px] font-semibold tracking-[-0.02em] text-neutral-950 tabular-nums">
              {quotaRemainingThisMonth} / 1
            </p>
            <span
              className={cn(
                "text-[12px] font-medium",
                quotaRemainingThisMonth > 0 ? "text-emerald-700" : "text-neutral-500"
              )}
            >
              {quotaRemainingThisMonth > 0 ? "disponible" : "utilisée"}
            </span>
          </div>
          <p className="mt-1 text-[12px] text-neutral-500">
            Remise à zéro le {NEXT_QUOTA_RESET_LABEL}
          </p>
        </Link>

        <Link
          href="/dashboard/contenu"
          className="group rounded-2xl border border-neutral-200/80 bg-white p-4 shadow-[0_1px_2px_rgba(16,24,40,0.03)] transition-colors hover:border-neutral-300"
        >
          <div className="flex items-center justify-between text-[12px] font-medium text-neutral-500">
            <span>Contenu du site</span>
            <FileText className="size-4 text-neutral-400 transition-colors group-hover:text-neutral-700" />
          </div>
          <div className="mt-2.5 flex items-baseline gap-2">
            <p className="text-[20px] font-semibold tracking-[-0.02em] text-neutral-950 tabular-nums">
              {contentCompleteness} %
            </p>
            <span className="text-[12px] text-neutral-500">complet</span>
          </div>
          <p className="mt-1 text-[12px] text-neutral-500">
            {totalMenuItems} articles · {photoCount} photos réelles
          </p>
        </Link>

        <Link
          href="/dashboard/abonnement"
          className="group rounded-2xl border border-neutral-200/80 bg-white p-4 shadow-[0_1px_2px_rgba(16,24,40,0.03)] transition-colors hover:border-neutral-300"
        >
          <div className="flex items-center justify-between text-[12px] font-medium text-neutral-500">
            <span>Abonnement STD35</span>
            <CreditCard className="size-4 text-neutral-400 transition-colors group-hover:text-neutral-700" />
          </div>
          <div className="mt-2.5 flex items-baseline gap-1.5">
            <p className="text-[20px] font-semibold tracking-[-0.02em] text-neutral-950 tabular-nums">
              {client.monthlyPriceHt} €
            </p>
            <span className="text-[12px] text-neutral-500">HT / mois</span>
          </div>
          <p className="mt-1 text-[12px] text-neutral-500 tabular-nums">
            Engagement : mois {client.monthsCompleted} sur {client.commitmentMonths}
          </p>
        </Link>
      </div>

      {/* Grille principale 2/3 + 1/3 */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Colonne gauche : Cycle de mise en ligne + Aperçu interactif */}
        <div className="space-y-6 lg:col-span-2">
          {/* Stepper du process STD35 */}
          <section className="rounded-2xl border border-neutral-200/80 bg-white p-5 shadow-[0_1px_2px_rgba(16,24,40,0.03)]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-[15px] font-semibold text-neutral-950">
                  Avancement de votre site
                </h3>
                <p className="mt-0.5 text-[13px] text-neutral-500">
                  {stageMeta.description}
                </p>
              </div>
              <span className="text-[12px] font-medium text-neutral-400 tabular-nums">
                Étape {currentStageIndex + 1} / {SITE_STAGES.length}
              </span>
            </div>

            <ol className="mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-5">
              {SITE_STAGES.map((stage, index) => {
                const isDone = index < currentStageIndex || client.siteStatus === "live";
                const isCurrent = index === currentStageIndex && client.siteStatus !== "live";
                return (
                  <li
                    key={stage.key}
                    className={cn(
                      "rounded-xl border px-3 py-2.5 transition-colors",
                      isDone
                        ? "border-emerald-200/80 bg-emerald-50/40"
                        : isCurrent
                          ? "border-neutral-900 bg-neutral-900 text-white"
                          : "border-neutral-200/70 bg-[#fafafa]"
                    )}
                  >
                    <div className="flex items-center justify-between">
                      <span
                        className={cn(
                          "text-[11px] font-semibold tabular-nums",
                          isCurrent
                            ? "text-white/70"
                            : isDone
                              ? "text-emerald-700"
                              : "text-neutral-400"
                        )}
                      >
                        0{index + 1}
                      </span>
                      {isDone ? (
                        <CheckCircle2 className="size-3.5 text-emerald-600" />
                      ) : isCurrent ? (
                        <span className="size-2 rounded-full bg-white" />
                      ) : (
                        <span className="size-2 rounded-full bg-neutral-200" />
                      )}
                    </div>
                    <p
                      className={cn(
                        "mt-1.5 text-[12.5px] font-medium",
                        isCurrent ? "text-white" : "text-neutral-900"
                      )}
                    >
                      {stage.shortLabel}
                    </p>
                  </li>
                );
              })}
            </ol>
          </section>

          {/* Aperçu visuel Desktop / Mobile */}
          <section className="overflow-hidden rounded-2xl border border-neutral-200/80 bg-white shadow-[0_1px_2px_rgba(16,24,40,0.03)]">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-neutral-200/80 px-5 py-3.5">
              <div className="flex items-center gap-2">
                <h3 className="text-[14.5px] font-semibold text-neutral-950">
                  Aperçu de votre site
                </h3>
                <span className="hidden items-center gap-1 rounded-md border border-neutral-200 bg-[#fafafa] px-2 py-0.5 text-[11.5px] text-neutral-600 sm:inline-flex">
                  <Lock className="size-3 text-emerald-600" />
                  {shortUrl}
                </span>
              </div>

              <div className="flex items-center gap-2">
                <div className="inline-flex rounded-lg border border-neutral-200 bg-[#fafafa] p-0.5">
                  <button
                    type="button"
                    onClick={() => setDevice("desktop")}
                    className={cn(
                      "inline-flex items-center gap-1 rounded-md px-2 py-1 text-[12px] font-medium transition-colors",
                      device === "desktop"
                        ? "bg-white text-neutral-950 shadow-xs"
                        : "text-neutral-500 hover:text-neutral-800"
                    )}
                  >
                    <Monitor className="size-3.5" />
                    Ordi
                  </button>
                  <button
                    type="button"
                    onClick={() => setDevice("mobile")}
                    className={cn(
                      "inline-flex items-center gap-1 rounded-md px-2 py-1 text-[12px] font-medium transition-colors",
                      device === "mobile"
                        ? "bg-white text-neutral-950 shadow-xs"
                        : "text-neutral-500 hover:text-neutral-800"
                    )}
                  >
                    <Smartphone className="size-3.5" />
                    Mobile
                  </button>
                </div>

                <button
                  type="button"
                  onClick={handleCopyUrl}
                  className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-neutral-200 bg-white px-2.5 text-[12px] font-medium text-neutral-700 hover:bg-neutral-50"
                >
                  {copied ? (
                    <>
                      <Check className="size-3.5 text-emerald-600" />
                      Copié
                    </>
                  ) : (
                    <>
                      <Copy className="size-3.5 text-neutral-400" />
                      Lien
                    </>
                  )}
                </button>

                <a
                  href={displayUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-8 items-center gap-1 rounded-lg border border-neutral-200 bg-white px-2.5 text-[12px] font-medium text-neutral-700 hover:bg-neutral-50"
                >
                  Ouvrir
                  <ArrowUpRight className="size-3.5 text-neutral-400" />
                </a>
              </div>
            </div>

            {/* Cadre de prévisualisation */}
            <div className="flex justify-center bg-[#f3f4f6] px-5 py-6">
              <div
                className={cn(
                  "overflow-hidden rounded-xl border border-neutral-200 bg-white shadow-sm transition-all duration-200",
                  device === "mobile" ? "w-[300px]" : "w-full"
                )}
              >
                {/* Barre navigateur simulée */}
                <div className="flex items-center justify-between border-b border-neutral-100 bg-neutral-50/90 px-3 py-2">
                  <div className="flex items-center gap-1.5">
                    <span className="size-2 rounded-full bg-neutral-300" />
                    <span className="size-2 rounded-full bg-neutral-300" />
                    <span className="size-2 rounded-full bg-neutral-300" />
                  </div>
                  <span className="truncate rounded bg-white px-2.5 py-0.5 text-[10.5px] text-neutral-500">
                    {shortUrl}
                  </span>
                  <span className="w-8" />
                </div>

                {/* Mini rendu du site vitrine basé sur les vraies données client */}
                <div className="bg-neutral-950 p-5 text-white">
                  <div className="flex items-center justify-between">
                    <span className="text-[12px] font-extrabold tracking-tight uppercase">
                      {client.businessName}
                    </span>
                    <span className="rounded-full bg-amber-400 px-2.5 py-1 text-[10px] font-bold text-neutral-950">
                      {content.primaryCtaLabel || "Appeler"}
                    </span>
                  </div>

                  <div className="mt-5 max-w-md space-y-2">
                    <span className="inline-block rounded-full border border-white/15 bg-white/10 px-2 py-0.5 text-[10px] font-medium text-amber-300">
                      {client.city} · Ouvert ce soir
                    </span>
                    <h4
                      className={cn(
                        "font-extrabold tracking-tight text-white",
                        device === "mobile" ? "text-[18px] leading-tight" : "text-[22px] leading-tight"
                      )}
                    >
                      {content.tagline}
                    </h4>
                    <p className="line-clamp-2 text-[11.5px] leading-relaxed text-neutral-300">
                      {content.shortDescription}
                    </p>
                  </div>

                  <div className="mt-4 flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-lg bg-white px-3 py-1.5 text-[11px] font-semibold text-neutral-950">
                      <Phone className="size-3" />
                      {content.phone}
                    </span>
                    <span className="inline-flex items-center rounded-lg border border-white/15 px-3 py-1.5 text-[11px] font-medium text-neutral-200">
                      Voir la carte ({totalMenuItems})
                    </span>
                  </div>
                </div>

                {/* Bandeau aperçu carte */}
                <div className="grid grid-cols-1 gap-2 border-t border-neutral-100 bg-white p-4 sm:grid-cols-2">
                  {content.menu[0]?.items.slice(0, 2).map((item) => (
                    <div
                      key={item.id}
                      className="rounded-lg border border-neutral-100 bg-[#fafafa] p-2.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <p className="truncate text-[12px] font-semibold text-neutral-900">
                          {item.name}
                        </p>
                        <span className="shrink-0 text-[11.5px] font-semibold text-neutral-900 tabular-nums">
                          {item.price}
                        </span>
                      </div>
                      <p className="mt-0.5 line-clamp-1 text-[11px] text-neutral-500">
                        {item.description}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Checklist qualité STD35 */}
            <div className="border-t border-neutral-200/80 px-5 py-3.5">
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
                {QUALITY_CHECKS.map((label) => (
                  <span
                    key={label}
                    className="inline-flex items-center gap-1.5 text-[12px] text-neutral-600"
                  >
                    <Check className="size-3.5 text-emerald-600" />
                    {label}
                  </span>
                ))}
              </div>
            </div>
          </section>
        </div>

        {/* Colonne droite : Engagement + Activité récente */}
        <div className="space-y-6">
          {/* Carte raccourci abonnement & offre fondateur */}
          <section className="rounded-2xl border border-neutral-200/80 bg-white p-5 shadow-[0_1px_2px_rgba(16,24,40,0.03)]">
            <div className="flex items-center justify-between">
              <h3 className="text-[14.5px] font-semibold text-neutral-950">
                Votre formule
              </h3>
              {client.plan === "fondateur" && (
                <span className="inline-flex items-center gap-1 rounded-full bg-neutral-100 px-2 py-0.5 text-[11px] font-semibold text-neutral-800">
                  <Sparkles className="size-3" />
                  Bloqué à vie
                </span>
              )}
            </div>

            <div className="mt-3 flex items-baseline justify-between">
              <div>
                <p className="text-[24px] font-semibold tracking-[-0.03em] text-neutral-950 tabular-nums">
                  {client.monthlyPriceHt} €{" "}
                  <span className="text-[13px] font-normal text-neutral-500">
                    HT / mois
                  </span>
                </p>
                <p className="mt-0.5 text-[12px] text-neutral-500">
                  Création offerte · tout compris
                </p>
              </div>
            </div>

            <div className="mt-4 space-y-1.5">
              <div className="flex items-center justify-between text-[12px]">
                <span className="text-neutral-500">Engagement 12 mois</span>
                <span className="font-medium text-neutral-800 tabular-nums">
                  {client.monthsCompleted} / {client.commitmentMonths} mois
                </span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-neutral-100">
                <div
                  className="h-full rounded-full bg-neutral-900 transition-all"
                  style={{ width: `${commitmentPct}%` }}
                />
              </div>
              <p className="text-[11.5px] text-neutral-500">
                Prochain prélèvement le 1er janvier 2027 ({client.paymentMethodLabel.split("·")[0].trim()}).
              </p>
            </div>

            <Link
              href="/dashboard/abonnement"
              className="mt-4 inline-flex h-8 w-full items-center justify-center gap-1.5 rounded-lg border border-neutral-200 bg-white text-[12.5px] font-medium text-neutral-800 transition-colors hover:bg-neutral-50"
            >
              Voir mes factures et mon contrat
              <ArrowRight className="size-3.5 text-neutral-400" />
            </Link>
          </section>

          {/* Journal d'activité */}
          <section className="rounded-2xl border border-neutral-200/80 bg-white p-5 shadow-[0_1px_2px_rgba(16,24,40,0.03)]">
            <h3 className="text-[14.5px] font-semibold text-neutral-950">
              Activité récente
            </h3>

            <ol className="mt-4 space-y-4">
              {activity.slice(0, 5).map((item, idx) => (
                <li key={item.id} className="relative flex gap-3">
                  {idx < Math.min(activity.length, 5) - 1 && (
                    <span className="absolute top-6 left-[9px] h-[calc(100%-8px)] w-px bg-neutral-200" />
                  )}
                  <span
                    className={cn(
                      "mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full border bg-white",
                      item.kind === "site"
                        ? "border-emerald-200 text-emerald-600"
                        : item.kind === "modification"
                          ? "border-indigo-200 text-indigo-600"
                          : item.kind === "billing"
                            ? "border-neutral-200 text-neutral-600"
                            : "border-amber-200 text-amber-600"
                    )}
                  >
                    <span className="size-1.5 rounded-full bg-current" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline justify-between gap-2">
                      <p className="text-[13px] font-medium text-neutral-900">
                        {item.title}
                      </p>
                    </div>
                    <p className="mt-0.5 text-[12px] leading-relaxed text-neutral-500">
                      {item.description}
                    </p>
                    <p className="mt-1 text-[11px] text-neutral-400">
                      {item.timestamp}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          </section>
        </div>
      </div>
    </div>
  );
}
