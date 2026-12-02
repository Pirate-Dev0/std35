"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ArrowUpRight,
  Check,
  CreditCard,
  FileText,
  Globe,
  HelpCircle,
  KeyRound,
  LayoutDashboard,
  Mail,
  Menu,
  PencilLine,
  RotateCcw,
  Sparkles,
  X,
} from "lucide-react";
import { useDashboard } from "@/lib/dashboard/store";
import type { SiteStatus } from "@/lib/dashboard/types";
import { cn } from "@/lib/utils";
import { getSiteStageMeta } from "./status-meta";

const NAV_ITEMS = [
  {
    href: "/dashboard",
    label: "Vue d'ensemble",
    icon: LayoutDashboard,
    exact: true,
  },
  {
    href: "/dashboard/contenu",
    label: "Mon contenu",
    icon: FileText,
    exact: false,
  },
  {
    href: "/dashboard/modifications",
    label: "Modifications",
    icon: PencilLine,
    exact: false,
  },
  {
    href: "/dashboard/abonnement",
    label: "Abonnement & factures",
    icon: CreditCard,
    exact: false,
  },
] as const;

const PAGE_TITLES: Record<string, { title: string; subtitle: string }> = {
  "/dashboard": {
    title: "Vue d'ensemble",
    subtitle: "Suivi de votre site vitrine et de votre abonnement STD35",
  },
  "/dashboard/contenu": {
    title: "Mon contenu",
    subtitle: "Horaires, carte, coordonnées et photos transmises à notre équipe",
  },
  "/dashboard/modifications": {
    title: "Demandes de modification",
    subtitle: "1 modification incluse chaque mois — mise en ligne rapide",
  },
  "/dashboard/abonnement": {
    title: "Abonnement & factures",
    subtitle: "Gestion de votre forfait 35 € HT/mois, engagement et reçus",
  },
};

const DEMO_STATUS_OPTIONS: { value: SiteStatus; label: string }[] = [
  { value: "content_pending", label: "Contenu attendu" },
  { value: "building", label: "En création" },
  { value: "preview_ready", label: "Aperçu prêt" },
  { value: "live", label: "En ligne" },
];

export function DashboardShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const {
    state,
    quotaRemainingThisMonth,
    contentCompleteness,
    setSiteStatus,
    resetDemoData,
  } = useDashboard();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);

  // L'écran de connexion par lien magique s'affiche en pleine page épurée, sans barre latérale.
  if (pathname?.endsWith("/connexion")) {
    return (
      <div className="light relative z-[60] min-h-screen bg-[#f7f7f8] text-neutral-950">
        {children}
      </div>
    );
  }

  const normalizedPath =
    pathname && pathname.length > 1 && pathname.endsWith("/")
      ? pathname.slice(0, -1)
      : pathname || "/dashboard";

  const pageMeta = PAGE_TITLES[normalizedPath] ?? PAGE_TITLES["/dashboard"];
  const stageMeta = getSiteStageMeta(state.client.siteStatus);
  const siteUrl =
    state.client.siteStatus === "live"
      ? `https://${state.client.liveDomain}`
      : state.client.previewUrl;

  const sidebarContent = (
    <div className="flex h-full flex-col">
      {/* En-tête marque */}
      <div className="flex h-14 items-center justify-between border-b border-neutral-200/80 px-4">
        <Link href="/dashboard" className="flex items-center gap-2.5">
          <span className="flex size-7 items-center justify-center rounded-lg bg-neutral-950 text-[11px] font-bold tracking-tight text-white">
            35
          </span>
          <div className="flex items-center gap-2">
            <span className="text-[15px] font-semibold tracking-[-0.02em] text-neutral-950">
              STD35
            </span>
            <span className="rounded-md border border-neutral-200 bg-neutral-50 px-1.5 py-0.5 text-[10px] font-medium text-neutral-500">
              Client
            </span>
          </div>
        </Link>
        <button
          type="button"
          onClick={() => setMobileNavOpen(false)}
          className="rounded-md p-1 text-neutral-500 hover:bg-neutral-100 hover:text-neutral-900 lg:hidden"
          aria-label="Fermer le menu"
        >
          <X className="size-4" />
        </button>
      </div>

      {/* Carte commerce actif */}
      <div className="p-3">
        <div className="rounded-xl border border-neutral-200/80 bg-[#fafafa] p-3">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="truncate text-[13px] font-semibold text-neutral-950">
                {state.client.businessName}
              </p>
              <p className="truncate text-[12px] text-neutral-500">
                {state.client.liveDomain}
              </p>
            </div>
            <span
              className={cn(
                "mt-1 size-2 shrink-0 rounded-full",
                stageMeta.dotClass
              )}
              title={stageMeta.label}
            />
          </div>
          <div className="mt-2.5 flex items-center justify-between border-t border-neutral-200/70 pt-2">
            <span className="text-[11px] font-medium text-neutral-500">
              {stageMeta.label}
            </span>
            {state.client.plan === "fondateur" && (
              <span className="inline-flex items-center gap-1 rounded-full bg-neutral-900 px-2 py-0.5 text-[10px] font-medium text-white">
                <Sparkles className="size-2.5" />
                Fondateur
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Navigation principale */}
      <nav className="flex-1 space-y-0.5 px-3 py-1" aria-label="Navigation espace client">
        <p className="px-2.5 pb-1.5 text-[11px] font-medium tracking-wide text-neutral-400 uppercase">
          Espace client
        </p>
        {NAV_ITEMS.map((item) => {
          const isActive = item.exact
            ? normalizedPath === item.href
            : normalizedPath.startsWith(item.href);
          const Icon = item.icon;

          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setMobileNavOpen(false)}
              className={cn(
                "group flex items-center justify-between rounded-lg px-2.5 py-2 text-[13.5px] font-medium transition-colors",
                isActive
                  ? "bg-neutral-900 text-white shadow-[0_1px_2px_rgba(0,0,0,0.08)]"
                  : "text-neutral-600 hover:bg-neutral-100 hover:text-neutral-950"
              )}
            >
              <span className="flex items-center gap-2.5">
                <Icon
                  className={cn(
                    "size-4 transition-colors",
                    isActive
                      ? "text-white"
                      : "text-neutral-400 group-hover:text-neutral-700"
                  )}
                />
                {item.label}
              </span>

              {item.href === "/dashboard/contenu" && (
                <span
                  className={cn(
                    "inline-flex items-center rounded-md px-1.5 py-0.5 text-[11px] font-medium tabular-nums",
                    isActive
                      ? "bg-white/15 text-white"
                      : contentCompleteness === 100
                        ? "bg-emerald-50 text-emerald-700"
                        : "bg-neutral-100 text-neutral-600"
                  )}
                >
                  {contentCompleteness === 100 ? (
                    <Check className="size-3" />
                  ) : (
                    `${contentCompleteness}%`
                  )}
                </span>
              )}

              {item.href === "/dashboard/modifications" && (
                <span
                  className={cn(
                    "rounded-md px-1.5 py-0.5 text-[11px] font-medium tabular-nums",
                    isActive
                      ? "bg-white/15 text-white"
                      : quotaRemainingThisMonth > 0
                        ? "bg-emerald-50 text-emerald-700"
                        : "bg-neutral-100 text-neutral-500"
                  )}
                >
                  {quotaRemainingThisMonth}/1
                </span>
              )}
            </Link>
          );
        })}
      </nav>

      {/* Liens utilitaires en bas de sidebar */}
      <div className="space-y-1 border-t border-neutral-200/80 p-3">
        <a
          href={siteUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center justify-between rounded-lg px-2.5 py-2 text-[13px] font-medium text-neutral-600 transition-colors hover:bg-neutral-100 hover:text-neutral-950"
        >
          <span className="flex items-center gap-2.5">
            <Globe className="size-4 text-neutral-400" />
            {state.client.siteStatus === "live" ? "Voir mon site" : "Lien d'aperçu"}
          </span>
          <ArrowUpRight className="size-3.5 text-neutral-400" />
        </a>

        <button
          type="button"
          onClick={() => setHelpOpen(true)}
          className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-[13px] font-medium text-neutral-600 transition-colors hover:bg-neutral-100 hover:text-neutral-950"
        >
          <HelpCircle className="size-4 text-neutral-400" />
          Besoin d&apos;aide ?
        </button>

        <Link
          href="/dashboard/connexion"
          onClick={() => setMobileNavOpen(false)}
          className="flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13px] font-medium text-neutral-500 transition-colors hover:bg-neutral-100 hover:text-neutral-950"
        >
          <KeyRound className="size-4 text-neutral-400" />
          Écran lien magique
        </Link>

        <div className="mt-2 flex items-center justify-between rounded-lg bg-neutral-50 px-2.5 py-2">
          <div className="min-w-0">
            <p className="truncate text-[12px] font-medium text-neutral-800">
              {state.client.ownerName}
            </p>
            <p className="truncate text-[11px] text-neutral-500">
              {state.client.email}
            </p>
          </div>
          <Link
            href="/"
            className="shrink-0 rounded-md border border-neutral-200 bg-white px-2 py-1 text-[11px] font-medium text-neutral-600 hover:bg-neutral-100 hover:text-neutral-950"
          >
            Site STD35
          </Link>
        </div>
      </div>
    </div>
  );

  return (
    <div className="light relative z-[60] min-h-screen bg-[#f7f7f8] text-neutral-950">
      {/* Sidebar fixe desktop */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[256px] border-r border-neutral-200/80 bg-white lg:block">
        {sidebarContent}
      </aside>

      {/* Drawer mobile */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="fixed inset-0 bg-neutral-950/30 backdrop-blur-[2px]"
            onClick={() => setMobileNavOpen(false)}
          />
          <aside className="fixed inset-y-0 left-0 z-10 w-[272px] bg-white shadow-xl">
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Contenu principal */}
      <div className="flex min-h-screen flex-col lg:pl-[256px]">
        {/* Topbar épurée */}
        <header className="sticky top-0 z-20 flex h-14 items-center justify-between gap-4 border-b border-neutral-200/80 bg-white/85 px-4 backdrop-blur-md sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              className="rounded-lg border border-neutral-200 bg-white p-1.5 text-neutral-600 hover:bg-neutral-50 hover:text-neutral-950 lg:hidden"
              aria-label="Ouvrir la navigation"
            >
              <Menu className="size-4" />
            </button>
            <div className="min-w-0">
              <h1 className="truncate text-[15px] font-semibold tracking-[-0.015em] text-neutral-950">
                {pageMeta.title}
              </h1>
              <p className="hidden truncate text-[12px] text-neutral-500 sm:block">
                {pageMeta.subtitle}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            {/* Sélecteur discret de statut pour prévisualiser les étapes du cycle client */}
            <div className="hidden items-center gap-1.5 rounded-lg border border-neutral-200/90 bg-[#fafafa] px-2 py-1 xl:flex">
              <span className="text-[11px] font-medium text-neutral-400">
                Démo état :
              </span>
              <select
                aria-label="Changer l'état du site en mode démo"
                value={state.client.siteStatus}
                onChange={(e) => setSiteStatus(e.target.value as SiteStatus)}
                className="cursor-pointer bg-transparent text-[12px] font-medium text-neutral-700 outline-none"
              >
                {DEMO_STATUS_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={resetDemoData}
                title="Réinitialiser les données de démo"
                className="rounded p-1 text-neutral-400 hover:bg-neutral-200/60 hover:text-neutral-700"
              >
                <RotateCcw className="size-3" />
              </button>
            </div>

            <Link
              href="/dashboard/modifications"
              className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-neutral-900 px-3 text-[13px] font-medium text-white shadow-[0_1px_2px_rgba(0,0,0,0.08)] transition-colors hover:bg-neutral-800"
            >
              <PencilLine className="size-3.5" />
              <span className="hidden sm:inline">Demander une modif</span>
              <span className="sm:hidden">Modif</span>
            </Link>
          </div>
        </header>

        {/* Zone de page */}
        <main className="mx-auto w-full max-w-[1120px] flex-1 px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
          {children}
        </main>
      </div>

      {/* Modale d'aide directe */}
      {helpOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-neutral-950/30 backdrop-blur-[2px]"
            onClick={() => setHelpOpen(false)}
          />
          <div className="relative z-10 w-full max-w-md rounded-2xl border border-neutral-200 bg-white p-6 shadow-xl">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="text-base font-semibold text-neutral-950">
                  Contacter votre interlocuteur STD35
                </h2>
                <p className="mt-1 text-[13px] text-neutral-500">
                  Pas de ticket sans fin : vous parlez directement à la personne qui gère votre site.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setHelpOpen(false)}
                className="rounded-lg p-1 text-neutral-400 hover:bg-neutral-100 hover:text-neutral-700"
                aria-label="Fermer"
              >
                <X className="size-4" />
              </button>
            </div>

            <div className="mt-5 space-y-2.5">
              <div className="rounded-xl border border-neutral-200/80 bg-[#fafafa] p-3.5">
                <p className="text-[12px] font-medium text-neutral-500">
                  Pour un changement de menu, horaires ou photos
                </p>
                <p className="mt-1 text-[13px] text-neutral-800">
                  Passez par l&apos;onglet <strong>Modifications</strong> pour un suivi clair et une mise en ligne rapide.
                </p>
              </div>

              <a
                href="mailto:contact@std35.com?subject=Support%20Espace%20Client%20STD35"
                className="flex items-center justify-between rounded-xl border border-neutral-200 bg-white px-4 py-3 text-[13.5px] font-medium text-neutral-900 transition-colors hover:bg-neutral-50"
              >
                <span className="flex items-center gap-2.5">
                  <Mail className="size-4 text-neutral-500" />
                  contact@std35.com
                </span>
                <span className="text-[12px] text-neutral-400">Réponse &lt; 24 h</span>
              </a>
            </div>

            <div className="mt-5 flex justify-end">
              <button
                type="button"
                onClick={() => setHelpOpen(false)}
                className="h-8 rounded-lg border border-neutral-200 bg-white px-3.5 text-[13px] font-medium text-neutral-700 hover:bg-neutral-50"
              >
                Fermer
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
