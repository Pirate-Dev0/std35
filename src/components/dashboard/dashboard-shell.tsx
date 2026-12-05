"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ChevronRight,
  Clock,
  CreditCard,
  FileText,
  House,
  LogOut,
  Menu as MenuIcon,
  Moon,
  NotebookText,
  PencilLine,
  Settings,
  Store,
  Sun,
  X,
} from "lucide-react";
import { LogoIcon } from "@/components/brand/logo";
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

const WORKSPACE_NAV: NavItem[] = [
  { href: "/dashboard/parametres", label: "Paramètres", icon: Settings },
];

const ALL_NAV = [OVERVIEW, ...RESTAURANT_NAV, ...WALLET_NAV, ...WORKSPACE_NAV];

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
  const { state, quotaRemainingThisMonth } = useDashboard();
  const { theme, toggleTheme } = useDashTheme();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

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
          "flex h-[38px] items-center gap-3 rounded-[12px] px-3 text-[14.5px] transition-colors",
          active
            ? "bg-dash-accent-soft font-medium text-dash-accent-fg"
            : "text-dash-fg-2 hover:bg-dash-hover hover:text-dash-fg"
        )}
      >
        <Icon
          strokeWidth={1.75}
          className={cn("size-[18px] shrink-0", active ? "text-dash-accent-fg" : "text-dash-muted")}
        />
        <span className="flex-1">{item.label}</span>
        {item.href === "/dashboard/modifications" && quotaRemainingThisMonth > 0 && (
          <span
            title="Modification du mois disponible"
            className="flex h-5 min-w-5 items-center justify-center rounded-full bg-dash-accent px-1.5 text-[11px] font-semibold text-white tabular-nums"
          >
            {quotaRemainingThisMonth}
          </span>
        )}
      </Link>
    );
  };

  const sectionLabel = (label: string) => (
    <p className="px-3 pt-6 pb-2 text-[11px] font-medium tracking-[0.16em] text-dash-faint uppercase">
      {label}
    </p>
  );

  const sidebarContent = (
    <div className="flex h-full flex-col overflow-y-auto px-4 pt-5 pb-6">
      {/* Marque + bascule clair / sombre */}
      <div className="flex items-center justify-between px-1">
        <Link href="/dashboard" className="flex items-center gap-3" onClick={() => setMobileNavOpen(false)}>
          <span className="flex size-10 items-center justify-center rounded-[12px] border border-dash-line bg-dash-card shadow-dash">
            <LogoIcon className="size-7" />
          </span>
          <span className="leading-none">
            <span className="block text-[16px] font-semibold tracking-[-0.02em] text-dash-fg">
              STD35
            </span>
            <span className="mt-1 block font-mono text-[10.5px] tracking-[0.08em] text-dash-muted uppercase">
              Workspace
            </span>
          </span>
        </Link>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === "dark" ? "Passer en mode clair" : "Passer en mode sombre"}
            className="flex size-9 items-center justify-center rounded-full border border-dash-line bg-dash-card text-dash-fg-2 shadow-dash transition-colors hover:bg-dash-hover"
          >
            {theme === "dark" ? <Sun className="size-4" /> : <Moon className="size-4" />}
          </button>
          <button
            type="button"
            onClick={() => setMobileNavOpen(false)}
            className="flex size-9 items-center justify-center rounded-full text-dash-muted hover:bg-dash-hover lg:hidden"
            aria-label="Fermer le menu"
          >
            <X className="size-4" />
          </button>
        </div>
      </div>

      {/* Carte du commerce */}
      <Link
        href="/dashboard/infos"
        onClick={() => setMobileNavOpen(false)}
        className="mt-6 flex items-center gap-3 rounded-[16px] border border-dash-line bg-dash-card p-3 shadow-dash transition-colors hover:bg-dash-hover"
      >
        <span className="flex size-10 shrink-0 items-center justify-center rounded-[12px] bg-gradient-to-b from-[#3d78ff] to-[#1f5bff] text-[14px] font-semibold text-white shadow-[inset_0_1px_0_rgb(255_255_255/0.25)]">
          {initials(client.businessName)}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[14.5px] font-semibold text-dash-fg">
            {client.businessName}
          </span>
          <span className="block truncate text-[12.5px] text-dash-muted">{businessLabel}</span>
        </span>
        <ChevronRight className="size-4 shrink-0 text-dash-faint" />
      </Link>

      {/* Navigation principale */}
      <nav className="mt-5" aria-label="Navigation espace client">
        {navLink(OVERVIEW)}

        {sectionLabel(businessLabel)}
        <div className="space-y-0.5">{RESTAURANT_NAV.map(navLink)}</div>

        {sectionLabel("Portefeuille")}
        <div className="space-y-0.5">{WALLET_NAV.map(navLink)}</div>
      </nav>

      {/* Peu utilisés : envoyés tout en bas */}
      <div className="mt-auto pt-6">
        {sectionLabel("Workspace")}
        <div className="space-y-0.5">
          {WORKSPACE_NAV.map(navLink)}
          <Link
            href="/dashboard/connexion"
            className="flex h-[38px] items-center gap-3 rounded-[12px] px-3 text-[14.5px] text-dash-danger-fg transition-colors hover:bg-dash-danger-soft"
          >
            <LogOut strokeWidth={1.75} className="size-[18px] shrink-0" />
            Déconnexion
          </Link>
        </div>
      </div>
    </div>
  );

  return (
    <div
      className={cn(
        themeClass,
        "light relative z-[60] min-h-screen bg-dash-surface text-dash-fg antialiased"
      )}
    >
      <OverlaysProvider>
        {/* Barre latérale fixe (ordinateur) */}
        <aside className="fixed inset-y-0 left-0 z-30 hidden w-[264px] border-r border-dash-line bg-dash-surface lg:block">
          {sidebarContent}
        </aside>

        {/* Tiroir mobile */}
        {mobileNavOpen && (
          <div className="fixed inset-0 z-50 lg:hidden">
            <div
              className="fixed inset-0 bg-black/30 backdrop-blur-[2px]"
              onClick={() => setMobileNavOpen(false)}
            />
            <aside className="fixed inset-y-0 left-0 z-10 w-[284px] border-r border-dash-line bg-dash-surface shadow-xl">
              {sidebarContent}
            </aside>
          </div>
        )}

        <div className="flex min-h-screen flex-col lg:pl-[264px]">
          {/* Barre du haut : fil d'Ariane + avatar */}
          <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-4 border-b border-dash-line bg-dash-surface/85 px-4 backdrop-blur-md sm:px-6 lg:px-8">
            <div className="flex min-w-0 items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileNavOpen(true)}
                className="flex size-9 items-center justify-center rounded-[10px] border border-dash-line bg-dash-card text-dash-fg-2 lg:hidden"
                aria-label="Ouvrir la navigation"
              >
                <MenuIcon className="size-4" />
              </button>
              <p className="truncate font-mono text-[12.5px] tracking-[0.08em] uppercase">
                <span className="text-dash-muted">Workspace</span>
                <span className="mx-2.5 text-dash-faint">/</span>
                <span className="font-semibold text-dash-fg">{currentItem.label}</span>
              </p>
            </div>

            <Link
              href="/dashboard/parametres"
              aria-label="Mon compte"
              title={`${client.ownerName} · ${client.email}`}
              className="flex size-10 shrink-0 items-center justify-center rounded-[13px] bg-gradient-to-b from-[#3d78ff] to-[#1f5bff] text-[13.5px] font-semibold text-white shadow-[0_4px_12px_rgb(31_91_255/0.3),inset_0_1px_0_rgb(255_255_255/0.25)] transition-transform hover:scale-[1.03]"
            >
              {initials(client.ownerName)}
            </Link>
          </header>

          <main className="w-full flex-1 px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
            <div className="mx-auto w-full max-w-[1240px]">{children}</div>
          </main>
        </div>
      </OverlaysProvider>
    </div>
  );
}
