"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Clock,
  CreditCard,
  FileText,
  House,
  LogOut,
  Moon,
  NotebookText,
  PencilLine,
  Settings,
  UserRound,
  Store,
  Sun,
  X,
} from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { useDashboard } from "@/lib/dashboard/store";
import type { BusinessType } from "@/lib/dashboard/types";
import { cn } from "@/lib/utils";
import { OverlaysProvider } from "./overlays";
import { DashThemeProvider, useDashTheme } from "./theme";

type NavItem = {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
  exact?: boolean;
};

const BUSINESS_LABELS: Record<BusinessType, string> = {
  restaurant: "Restaurant",
  cafe: "Café",
  boulangerie: "Boulangerie",
  coiffeur: "Salon",
  artisan: "Artisan",
  commerce: "Commerce",
};

const OVERVIEW: NavItem = {
  href: "/dashboard",
  label: "Vue d'ensemble",
  icon: House,
  exact: true,
};

const RESTAURANT_NAV: NavItem[] = [
  { href: "/dashboard/menu", label: "Menu", icon: NotebookText },
  { href: "/dashboard/horaires", label: "Horaires", icon: Clock },
  { href: "/dashboard/infos", label: "Infos & photos", icon: Store },
  { href: "/dashboard/modifications", label: "Modifications", icon: PencilLine },
];

const WALLET_NAV: NavItem[] = [
  { href: "/dashboard/factures", label: "Factures", icon: FileText },
  { href: "/dashboard/paiement", label: "Moyens de paiement", icon: CreditCard },
];

const WORKSPACE_NAV: NavItem[] = [{ href: "/dashboard/profil", label: "Profil", icon: UserRound }];

/** Dans la catégorie Compte, après Profil. */
const SETTINGS_NAV: NavItem = { href: "/dashboard/parametres", label: "Paramètres", icon: Settings };

const ALL_NAV = [OVERVIEW, ...RESTAURANT_NAV, ...WALLET_NAV, ...WORKSPACE_NAV, SETTINGS_NAV];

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
  const { state, quotaRemainingToday } = useDashboard();
  const { theme, toggleTheme } = useDashTheme();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  // L'écran de connexion par lien magique s'affiche en pleine page épurée, sans barre latérale.
  if (pathname?.endsWith("/connexion")) {
    return (
      <div id="dash-root" className="light relative z-[60] min-h-screen bg-white text-neutral-950">
        {children}
      </div>
    );
  }

  const normalizedPath =
    pathname && pathname.length > 1 && pathname.endsWith("/") ? pathname.slice(0, -1) : pathname || "/dashboard";

  const isActive = (item: NavItem) =>
    item.exact ? normalizedPath === item.href : normalizedPath.startsWith(item.href);

  const currentItem = ALL_NAV.find(isActive) ?? OVERVIEW;
  const { client } = state;
  const businessLabel = BUSINESS_LABELS[client.businessType];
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
          "flex h-9 items-center gap-2 rounded-[8px] px-2 text-[15px] transition-colors",
          active
            ? "bg-dash-accent/10 font-semibold text-dash-accent"
            : "text-dash-fg-2 hover:bg-dash-hover/60 hover:text-dash-fg"
        )}
      >
        <Icon
          strokeWidth={active ? 2.25 : 1.75}
          className={cn("size-[18px] shrink-0", active ? "text-dash-accent" : "text-dash-muted")}
        />
        <span className="flex-1">{item.label}</span>
        {item.href === "/dashboard/modifications" && quotaRemainingToday > 0 && (
          <span
            title="Demandes de modification disponibles aujourd'hui"
            className="flex size-6 items-center justify-center rounded-full bg-dash-accent text-[13px] font-semibold text-white tabular-nums"
          >
            {quotaRemainingToday}
          </span>
        )}
      </Link>
    );
  };

  const sectionLabel = (label: string) => (
    <p className="px-2 pt-4 pb-1 text-[13px] font-semibold text-dash-muted">{label}</p>
  );

  const sidebarContent = (
    <div className="flex h-full flex-col overflow-hidden px-4 py-6">
      {/* Marque + bascule clair / sombre */}
      <div className="flex items-center justify-between px-2">
        <Link href="/dashboard" onClick={() => setMobileNavOpen(false)} aria-label="STD35, vue d'ensemble">
          <Logo tone={theme === "dark" ? "dark" : "light"} className="h-8 w-auto" />
        </Link>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === "dark" ? "Passer en mode clair" : "Passer en mode sombre"}
            className="flex size-8 items-center justify-center rounded-full text-dash-muted transition-colors hover:bg-dash-hover hover:text-dash-fg"
          >
            {theme === "dark" ? <Sun className="size-4" /> : <Moon className="size-4" />}
          </button>
          <button
            type="button"
            onClick={() => setMobileNavOpen(false)}
            className="flex size-8 items-center justify-center rounded-full text-dash-muted hover:bg-dash-hover lg:hidden"
            aria-label="Fermer le menu"
          >
            <X className="size-4" />
          </button>
        </div>
      </div>

      {/* Le commerce */}
      <Link
        href="/dashboard/infos"
        onClick={() => setMobileNavOpen(false)}
        className="mt-4 block rounded-[8px] p-2 transition-colors hover:bg-dash-hover/60"
      >
        <span className="block truncate text-[15px] font-semibold text-dash-fg">{client.businessName}</span>
        <span className="block truncate text-[13px] text-dash-muted">
          {businessLabel} · {client.city}
        </span>
      </Link>

      {/* Navigation principale */}
      <nav className="mt-2" aria-label="Navigation espace client">
        {navLink(OVERVIEW)}

        {sectionLabel(businessLabel)}
        <div>{RESTAURANT_NAV.map(navLink)}</div>

        {sectionLabel("Portefeuille")}
        <div>{WALLET_NAV.map(navLink)}</div>

        {sectionLabel("Compte")}
        <div>
          {WORKSPACE_NAV.map(navLink)}
          {navLink(SETTINGS_NAV)}
        </div>
      </nav>

      {/* Déconnexion seule, tout en bas */}
      <div className="mt-auto pt-4">
        <Link
          href="/dashboard/connexion"
          className="flex h-9 items-center gap-2 rounded-[8px] px-2 text-[15px] font-medium text-dash-danger-fg transition-colors hover:bg-dash-danger-soft"
        >
          <LogOut strokeWidth={1.75} className="size-[18px] shrink-0" />
          Déconnexion
        </Link>
      </div>
    </div>
  );

  return (
    <div id="dash-root" className={cn(themeClass, "light relative z-[60] min-h-screen bg-dash-surface text-dash-fg antialiased")}>
      <OverlaysProvider>
        {/* Barre latérale fixe (ordinateur) */}
        <aside className="fixed inset-y-0 left-0 z-30 hidden w-[256px] border-r border-dash-line bg-dash-surface lg:block">
          {sidebarContent}
        </aside>

        {/* Tiroir mobile */}
        {mobileNavOpen && (
          <div className="fixed inset-0 z-50 lg:hidden">
            <div className="fixed inset-0 bg-black/40" onClick={() => setMobileNavOpen(false)} />
            <aside className="fixed inset-y-0 left-0 z-10 w-[280px] border-r border-dash-line bg-dash-surface">
              {sidebarContent}
            </aside>
          </div>
        )}

        <div className="flex min-h-screen flex-col lg:pl-[256px]">
          {/* Barre du haut : fil d'Ariane + compte */}
          <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-4 border-b border-dash-line bg-dash-surface px-4 sm:px-6 lg:px-12">
            <div className="flex min-w-0 items-center gap-4">
              <button
                type="button"
                onClick={() => setMobileNavOpen(true)}
                className="-ml-2 flex size-10 items-center justify-center rounded-full text-dash-fg transition-colors active:bg-dash-hover lg:hidden"
                aria-label="Ouvrir la navigation"
              >
                {/* Deux traits arrondis, celui du bas plus court : plus léger que les trois barres classiques. */}
                <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className="size-6">
                  <path d="M4 8.5h16" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
                  <path d="M4 15.5h10" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
                </svg>
              </button>
              <p className="truncate text-[13px]">
                <span className="text-dash-muted">Espace client</span>
                <span className="mx-2 text-dash-faint">/</span>
                <span className="font-semibold text-dash-fg">{currentItem.label}</span>
              </p>
            </div>

            <Link
              href="/dashboard/profil"
              aria-label="Mon compte"
              title={`${client.ownerName} · ${client.email}`}
              className="flex size-10 shrink-0 items-center justify-center rounded-full bg-dash-hover text-[13px] font-semibold text-dash-fg transition-colors hover:bg-dash-line"
            >
              {initials(client.ownerName)}
            </Link>
          </header>

          <main className="w-full flex-1 px-4 py-8 sm:px-6 sm:py-12 lg:px-12">
            <div className="w-full max-w-[1120px]">{children}</div>
          </main>
        </div>
      </OverlaysProvider>
    </div>
  );
}
