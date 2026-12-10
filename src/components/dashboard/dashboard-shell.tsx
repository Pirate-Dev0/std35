"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ArrowUpRight,
  Clock,
  CreditCard,
  House,
  LogOut,
  NotebookText,
  PencilLine,
  Settings,
  Store,
  X,
} from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { authClient } from "@/lib/auth/client";
import { useDashboard } from "@/lib/dashboard/store";
import { cn } from "@/lib/utils";
import { OverlaysProvider } from "./overlays";
import { getSiteStageMeta } from "./status-meta";
import { DashThemeProvider, useDashTheme } from "./theme";
import { iconButtonClass, TONE_DOT } from "./ui";

type NavItem = {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
  exact?: boolean;
};

const OVERVIEW: NavItem = {
  href: "/dashboard",
  label: "Vue d'ensemble",
  icon: House,
  exact: true,
};

/** Ce que le client gère lui-même, plus ses demandes de design. */
const SITE_NAV: NavItem[] = [
  { href: "/dashboard/menu", label: "Menu", icon: NotebookText },
  { href: "/dashboard/horaires", label: "Horaires", icon: Clock },
  { href: "/dashboard/infos", label: "Infos & photos", icon: Store },
  { href: "/dashboard/modifications", label: "Modifications", icon: PencilLine },
];

const ACCOUNT_NAV: NavItem[] = [
  { href: "/dashboard/abonnement", label: "Abonnement", icon: CreditCard },
  { href: "/dashboard/parametres", label: "Paramètres", icon: Settings },
];

/** Largeur de la barre latérale (ordinateur) : reprise par la barre d'enregistrement (ui.tsx). */
const SIDEBAR_W = "w-60";

function initials(value: string) {
  return value
    .replace(/[^\p{L}\s&-]/gu, " ")
    .split(/[\s&-]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0]?.toUpperCase())
    .join("");
}

export function DashboardShell({ children }: { children: React.ReactNode }) {
  return (
    <DashThemeProvider>
      <ShellInner>{children}</ShellInner>
    </DashThemeProvider>
  );
}

function ShellInner({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { state } = useDashboard();
  const { theme } = useDashTheme();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const router = useRouter();
  const [signingOut, setSigningOut] = useState(false);

  async function signOut() {
    setSigningOut(true);
    await authClient.signOut();
    router.replace("/dashboard/connexion");
    router.refresh();
  }

  // Tiroir mobile : Échap le ferme, la page ne défile plus derrière.
  useEffect(() => {
    if (!mobileNavOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setMobileNavOpen(false);
    document.addEventListener("keydown", onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [mobileNavOpen]);

  const normalizedPath =
    pathname && pathname.length > 1 && pathname.endsWith("/") ? pathname.slice(0, -1) : pathname || "/dashboard";

  const isActive = (item: NavItem) =>
    item.exact ? normalizedPath === item.href : normalizedPath.startsWith(item.href);

  const { client } = state;
  const stage = client.siteSuspended
    ? { label: "Site hors ligne", tone: "danger" as const }
    : getSiteStageMeta(client.siteStatus);
  // Site suspendu : pas de lien, l'adresse ne répond plus.
  const siteUrl = client.siteSuspended
    ? ""
    : client.siteStatus === "live" && client.liveDomain
      ? `https://${client.liveDomain}`
      : client.previewUrl;
  const themeClass = theme === "dark" ? "dash-dark" : "dash-light";

  const navLink = (item: NavItem) => {
    const active = isActive(item);
    const Icon = item.icon;
    return (
      <Link
        key={item.href}
        href={item.href}
        onClick={() => setMobileNavOpen(false)}
        aria-current={active ? "page" : undefined}
        className={cn(
          "flex h-9 items-center gap-2.5 rounded-[8px] px-2.5 text-ui font-medium transition-colors",
          active ? "bg-dash-accent/10 text-dash-accent-fg" : "text-dash-fg-2 hover:bg-dash-hover hover:text-dash-fg",
        )}
      >
        <Icon
          strokeWidth={active ? 2.25 : 1.75}
          className={cn("size-4 shrink-0", active ? "text-dash-accent-fg" : "text-dash-muted")}
        />
        {item.label}
      </Link>
    );
  };

  const groupLabel = (label: string) => <p className="px-2.5 pb-1 text-meta font-medium text-dash-muted">{label}</p>;

  const sidebarContent = (
    <div className="flex h-full flex-col overflow-y-auto px-3 pt-4 pb-3">
      {/* Marque */}
      <div className="flex h-10 items-center justify-between pl-2.5">
        <Link href="/dashboard" onClick={() => setMobileNavOpen(false)} aria-label="STD35, vue d'ensemble">
          <Logo tone={theme === "dark" ? "dark" : "light"} className="h-7 w-auto" />
        </Link>
        <button
          type="button"
          onClick={() => setMobileNavOpen(false)}
          className={cn(iconButtonClass(), "lg:hidden")}
          aria-label="Fermer le menu"
        >
          <X className="size-4" />
        </button>
      </div>

      {/* Le commerce : son état et un accès direct au site, depuis toutes les pages */}
      <div className="mt-4 flex items-center gap-2 rounded-[12px] border border-dash-line bg-dash-card py-2 pr-1.5 pl-3">
        <div className="min-w-0 flex-1">
          <p className="truncate text-ui font-semibold text-dash-fg">{client.businessName}</p>
          <p className="flex items-center gap-1.5 truncate text-meta text-dash-muted">
            <span className={cn("size-1.5 shrink-0 rounded-full", TONE_DOT[stage.tone])} />
            {stage.label}
          </p>
        </div>
        {/* Lien masqué tant que le site n'a pas encore d'adresse (avant le premier aperçu) */}
        {siteUrl && (
          <a
            href={siteUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Voir mon site (nouvel onglet)"
            title="Voir mon site"
            className={iconButtonClass()}
          >
            <ArrowUpRight className="size-4" />
          </a>
        )}
      </div>

      {/* Navigation principale */}
      <nav className="mt-5 space-y-5" aria-label="Navigation espace client">
        <div>{navLink(OVERVIEW)}</div>
        <div>
          {groupLabel("Mon site")}
          {SITE_NAV.map(navLink)}
        </div>
        <div>
          {groupLabel("Compte")}
          {ACCOUNT_NAV.map(navLink)}
        </div>
      </nav>

      {/* Compte, tout en bas : qui est connecté, et la déconnexion (en gris : rien de dangereux) */}
      <div className="mt-auto border-t border-dash-line pt-3">
        <div className="flex items-center gap-1">
          <Link
            href="/dashboard/parametres"
            onClick={() => setMobileNavOpen(false)}
            className="flex min-w-0 flex-1 items-center gap-2.5 rounded-[8px] p-1.5 transition-colors hover:bg-dash-hover"
          >
            <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-dash-hover text-meta font-semibold text-dash-fg">
              {initials(client.ownerName)}
            </span>
            <span className="min-w-0">
              <span className="block truncate text-ui font-medium text-dash-fg">{client.ownerName}</span>
              <span className="block truncate text-meta text-dash-muted">{client.email}</span>
            </span>
          </Link>
          <button
            type="button"
            onClick={signOut}
            disabled={signingOut}
            aria-label="Se déconnecter"
            title="Se déconnecter"
            className={iconButtonClass()}
          >
            <LogOut className="size-4" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div
      id="dash-root"
      className={cn(themeClass, "light relative z-[60] min-h-screen bg-dash-surface text-dash-fg antialiased")}
    >
      <OverlaysProvider>
        {/* Barre latérale fixe (ordinateur) : pas de barre du haut, le contenu commence en haut de l'écran */}
        <aside
          className={cn(
            "fixed inset-y-0 left-0 z-30 hidden border-r border-dash-line bg-dash-surface lg:block",
            SIDEBAR_W,
          )}
        >
          {sidebarContent}
        </aside>

        {/* Tiroir mobile */}
        {mobileNavOpen && (
          <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Navigation">
            <div
              className="fixed inset-0 animate-[dash-fade-in_.18s_ease-out] bg-black/40"
              onClick={() => setMobileNavOpen(false)}
            />
            <aside className="fixed inset-y-0 left-0 z-10 w-[288px] max-w-[85vw] animate-[dash-drawer-in_.22s_cubic-bezier(.16,1,.3,1)] border-r border-dash-line bg-dash-surface">
              {sidebarContent}
            </aside>
          </div>
        )}

        <div className="flex min-h-screen flex-col lg:pl-60">
          {/* Barre du haut, mobile seulement : menu, logo, compte */}
          <header className="sticky top-0 z-20 flex h-14 items-center justify-between gap-2 border-b border-dash-line bg-dash-surface px-2 lg:hidden">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              className="flex size-10 items-center justify-center rounded-full text-dash-fg transition-colors active:bg-dash-hover"
              aria-label="Ouvrir la navigation"
              aria-expanded={mobileNavOpen}
            >
              {/* Deux traits arrondis, celui du bas plus court : plus léger que les trois barres classiques. */}
              <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className="size-6">
                <path d="M4 8.5h16" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
                <path d="M4 15.5h10" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
              </svg>
            </button>
            <Link href="/dashboard" aria-label="STD35, vue d'ensemble">
              <Logo tone={theme === "dark" ? "dark" : "light"} className="h-6 w-auto" />
            </Link>
            <Link
              href="/dashboard/parametres"
              aria-label="Mon compte"
              className="flex size-10 items-center justify-center rounded-full"
            >
              <span className="flex size-8 items-center justify-center rounded-full bg-dash-hover text-meta font-semibold text-dash-fg">
                {initials(client.ownerName)}
              </span>
            </Link>
          </header>

          <main className="w-full flex-1 px-4 pt-6 pb-12 sm:px-6 sm:pt-8 lg:px-10 lg:pt-10">
            <div className="mx-auto w-full max-w-[1200px]">{children}</div>
          </main>
        </div>
      </OverlaysProvider>
    </div>
  );
}
