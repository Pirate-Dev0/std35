"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Plus } from "lucide-react";
import { BUSINESS_LABELS } from "@/lib/dashboard/constants";
import { useDashboard } from "@/lib/dashboard/store";
import type { MediaAsset } from "@/lib/dashboard/types";
import { cn } from "@/lib/utils";
import { formatDayHours } from "./site-phone-preview";
import { buttonClass, ReceiptRow, Section } from "./ui";

/**
 * Profil du commerce, sur le modèle d'une page profil de portfolio :
 * bandeau, grand avatar arrondi, nom + pastille, deux boutons, chiffres à droite, onglets, grille.
 * Dans la DA STD35 : bandeau plat (le nom du commerce en très grand, comme le mot géant du hero de la landing),
 * pastille inclinée de la forme du logo, bleu seulement sur le bouton principal.
 */

type Tab = "photos" | "infos";

const DAYS_FR = ["Dimanche", "Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi"];

function initials(value: string) {
  return value
    .replace(/[^\p{L}\s&-]/gu, " ")
    .split(/[\s&-]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0]?.toUpperCase())
    .join("");
}

export function ProfileView() {
  const { state, contentCompleteness } = useDashboard();
  const { client, content, media, modifications } = state;
  const [tab, setTab] = useState<Tab>("photos");

  const logo = media.find((m) => m.kind === "logo");
  const photos = media.filter((m) => m.kind === "photo");
  const dishes = content.menu.reduce((sum, c) => sum + c.items.length, 0);
  const published = modifications.filter((m) => m.status === "done").length;
  const isLive = client.siteStatus === "live";
  const siteUrl = isLive && client.liveDomain ? `https://${client.liveDomain}` : client.previewUrl;

  const stats = [
    { label: "Mois avec STD35", value: client.monthsCompleted },
    { label: "Modifications en ligne", value: published },
    { label: "Plats à la carte", value: dishes },
  ];

  const tabs: { key: Tab; label: string; count?: number }[] = [
    { key: "photos", label: "Photos", count: photos.length },
    { key: "infos", label: "Infos" },
  ];

  return (
    <div className="space-y-12">
      {/* En-tête façon profil */}
      <header>
        {/* Bandeau : le nom du commerce en très grand, coupé, sur un aplat neutre */}
        <div
          aria-hidden
          className="relative h-32 overflow-hidden rounded-[24px] bg-dash-hover sm:h-40"
        >
          <span className="font-wide absolute -bottom-6 left-4 text-[96px] leading-none font-black tracking-[-0.02em] whitespace-nowrap text-dash-surface/80 select-none sm:-bottom-8 sm:text-[144px]">
            {client.businessName}
          </span>
        </div>

        <div className="flex flex-col gap-8 px-0 sm:px-6 xl:flex-row xl:items-end xl:justify-between">
          <div className="flex flex-col gap-6 sm:flex-row sm:items-start">
            {/* Avatar arrondi qui déborde du bandeau */}
            <div className="relative z-10 -mt-16 shrink-0 sm:-mt-20">
              {logo?.dataUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={logo.dataUrl}
                  alt={`Logo ${client.businessName}`}
                  className="size-32 rounded-[32px] border-4 border-dash-surface bg-dash-surface object-cover sm:size-40 sm:rounded-[40px]"
                />
              ) : (
                <span className="font-wide flex size-32 items-center justify-center rounded-[32px] border-4 border-dash-surface bg-dash-accent text-[40px] font-extrabold text-white sm:size-40 sm:rounded-[40px] sm:text-[48px]">
                  {initials(client.businessName)}
                </span>
              )}
            </div>

            <div className="min-w-0 sm:pt-6">
              <div className="flex flex-wrap items-center gap-4">
                <h1 className="font-wide text-[32px] leading-[1.05] font-extrabold tracking-[-0.01em] text-dash-fg">
                  {client.businessName}
                </h1>
                {client.plan === "fondateur" && (
                  <span className="inline-flex -rotate-6 items-center rounded-full border-2 border-dash-surface bg-dash-accent px-4 py-1 text-[13px] font-bold text-white">
                    Fondateur
                  </span>
                )}
              </div>
              <p className="mt-2 text-[15px] text-dash-muted">
                {BUSINESS_LABELS[client.businessType]} à {client.city}
                <br />
                Client STD35 depuis {client.memberSince}
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                {siteUrl && (
                  <a href={siteUrl} target="_blank" rel="noopener noreferrer" className={buttonClass("primary")}>
                    Voir mon site
                    <ArrowUpRight className="size-4" />
                  </a>
                )}
                <Link href="/dashboard/infos" className={buttonClass("secondary")}>
                  Modifier mes infos
                </Link>
              </div>
            </div>
          </div>

          {/* Les chiffres, à droite comme sur un profil */}
          <dl className="grid grid-cols-3 gap-6 xl:shrink-0 xl:pb-2">
            {stats.map((s) => (
              <div key={s.label}>
                <dt className="text-[13px] text-dash-muted xl:whitespace-nowrap">{s.label}</dt>
                <dd className="font-wide mt-1 text-[32px] leading-none font-extrabold text-dash-fg tabular-nums">
                  {s.value}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </header>

      {/* Onglets */}
      <div>
        <div role="tablist" aria-label="Profil" className="flex gap-6 border-b border-dash-line">
          {tabs.map((t) => {
            const active = tab === t.key;
            return (
              <button
                key={t.key}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setTab(t.key)}
                className={cn(
                  "-mb-px border-b-2 pb-2 text-[15px] transition-colors",
                  active
                    ? "border-dash-accent font-semibold text-dash-accent"
                    : "border-transparent text-dash-muted hover:text-dash-fg"
                )}
              >
                {t.label}
                {t.count !== undefined && <sup className="ml-1 text-[13px] text-dash-muted">{t.count}</sup>}
              </button>
            );
          })}
        </div>

        <div className="pt-8">
          {tab === "photos" && <PhotosTab photos={photos} />}
          {tab === "infos" && <InfosTab completeness={contentCompleteness} />}
        </div>
      </div>
    </div>
  );
}

/* ───────── Onglet Photos : la grille, comme les projets d'un portfolio ───────── */

function PhotosTab({ photos }: { photos: MediaAsset[] }) {
  return (
    <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {photos.map((p) => (
        <figure key={p.id}>
          {p.dataUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={p.dataUrl}
              alt={p.caption || p.filename}
              className="aspect-[4/3] w-full rounded-[16px] border border-dash-line object-cover"
            />
          ) : (
            <div className="flex aspect-[4/3] w-full items-end rounded-[16px] bg-dash-hover p-4">
              <span className="truncate text-[13px] text-dash-muted">{p.filename}</span>
            </div>
          )}
          <figcaption className="mt-4 flex items-baseline justify-between gap-4">
            <span className="min-w-0">
              <span className="block truncate text-[15px] font-semibold text-dash-fg">{p.caption || p.filename}</span>
              <span className="block text-[13px] text-dash-muted">
                {p.retouched ? "Retouchée par STD35" : "Telle quelle"} · {p.uploadedAt}
              </span>
            </span>
          </figcaption>
        </figure>
      ))}

      <Link
        href="/dashboard/infos"
        className="flex aspect-[4/3] w-full flex-col items-center justify-center gap-2 rounded-[16px] border border-dashed border-dash-line-strong text-[15px] font-semibold text-dash-fg transition-colors hover:border-dash-fg"
      >
        <Plus className="size-5" />
        Ajouter des photos
      </Link>
    </div>
  );
}

/* ───────── Onglet Infos : ce que voient les clients du restaurant ───────── */

function InfosTab({ completeness }: { completeness: number }) {
  const { state } = useDashboard();
  const { client, content } = state;
  const todayName = DAYS_FR[new Date().getDay()];
  const today = content.hours.find((h) => h.day === todayName);

  return (
    <div className="grid grid-cols-1 gap-12 lg:grid-cols-2">
      <Section title="Sur votre site">
        <p className="text-[15px] font-semibold text-dash-fg">{content.tagline}</p>
        <p className="mt-2 text-[15px] leading-relaxed text-dash-muted">{content.shortDescription}</p>
        <div className="mt-6 space-y-2">
          <ReceiptRow label="Adresse" value={content.address} />
          <ReceiptRow label="Téléphone" value={content.phone} />
          <ReceiptRow label="Instagram" value={content.instagramHandle || "—"} />
          <ReceiptRow label="Bouton principal" value={content.primaryCtaLabel} />
          {today && <ReceiptRow label={`Aujourd'hui (${todayName.toLowerCase()})`} value={formatDayHours(today)} />}
        </div>
        <div className="mt-6 flex flex-wrap gap-6">
          <Link href="/dashboard/infos" className={buttonClass("ghost")}>
            Modifier les infos
          </Link>
          <Link href="/dashboard/horaires" className={buttonClass("ghost")}>
            Modifier les horaires
          </Link>
        </div>
      </Section>

      <Section title="Votre adresse web">
        <div className="space-y-2">
          <ReceiptRow label="Nom de domaine" value={client.liveDomain || "À choisir ensemble"} />
          <ReceiptRow label="Enregistré à votre nom" value={client.domainOwnerVerified ? "oui" : "en cours"} />
          <ReceiptRow label="HTTPS" value={client.sslActive ? "actif" : "en attente"} />
          <ReceiptRow label="Contenu complété" value={`${completeness} %`} />
        </div>
      </Section>
    </div>
  );
}
