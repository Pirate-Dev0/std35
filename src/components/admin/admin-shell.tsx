"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ArrowUpRight,
  Bell,
  Columns3,
  Inbox,
  LayoutGrid,
  LogOut,
  Newspaper,
  Search,
  Sparkles,
  Target,
  Users,
  X,
} from "lucide-react";
import { Logo, LogoIcon } from "@/components/brand/logo";
import { iconButtonClass } from "@/components/dashboard/ui";
import { authClient } from "@/lib/auth/client";
import { cn } from "@/lib/utils";

type NavItem = {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
  exact?: boolean;
  count?: number;
  /** Compteur mis en avant (bleu) : il y a quelque chose à faire. */
  urgent?: boolean;
};

/** Objectif du premier palier (voir la fiche projet) : ~30 clients ≈ 1 000 €/mois. */
const GOAL_CLIENTS = 30;

function initials(email: string) {
  const name = email.split("@")[0] ?? "";
  const parts = name.split(/[._-]+/).filter(Boolean);
  return ((parts[0]?.[0] ?? "") + (parts[1]?.[0] ?? parts[0]?.[1] ?? "")).toUpperCase() || "A";
}

/**
 * Cadre de l'admin : barre latérale (ordinateur) ou tiroir (mobile), barre du haut avec la recherche
 * de clients (⌘K / Ctrl+K) et le raccourci vers les demandes. Fond gris clair, cartes blanches.
 */
export function AdminShell({
  email,
  counts,
  children,
}: {
  email: string;
  counts: { clients: number; openRequests: number; buildsToReview: number; buildsRunning: number };
  children: React.ReactNode;
}) {
  const pathname = usePathname() ?? "/admin";
  const router = useRouter();
  const [drawer, setDrawer] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  // Deux champs (ordinateur / mobile) : ⌘K donne le focus à celui qui est affiché.
  const searchRefs = useRef<(HTMLInputElement | null)[]>([]);

  const nav: NavItem[] = [
    { href: "/admin", label: "Vue d'ensemble", icon: LayoutGrid, exact: true },
    { href: "/admin/clients", label: "Clients", icon: Users, count: counts.clients },
    {
      href: "/admin/demandes",
      label: "Demandes",
      icon: Inbox,
      count: counts.openRequests,
      urgent: counts.openRequests > 0,
    },
    {
      href: "/admin/creations",
      label: "Créations Claude",
      icon: Sparkles,
      // Bleu quand un aperçu attend ma validation ; sinon, le nombre de créations en cours.
      count: counts.buildsToReview || counts.buildsRunning,
      urgent: counts.buildsToReview > 0,
    },
    { href: "/admin/blog", label: "Blog", icon: Newspaper },
    { href: "/admin/sites", label: "Suivi des sites", icon: Columns3 },
  ];

  // ⌘K / Ctrl+K : chercher un client depuis n'importe quelle page. Échap ferme le tiroir.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        const visible = searchRefs.current.find((el) => el && el.offsetParent !== null);
        visible?.focus();
        visible?.select();
      }
      if (e.key === "Escape") setDrawer(false);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    if (!drawer) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [drawer]);

  async function signOut() {
    setSigningOut(true);
    await authClient.signOut();
    router.replace("/admin/connexion");
    router.refresh();
  }

  function search(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const q = new FormData(e.currentTarget).get("q")?.toString().trim() ?? "";
    router.push(q ? `/admin/clients?q=${encodeURIComponent(q)}` : "/admin/clients");
    setDrawer(false);
  }

  const isActive = (item: NavItem) =>
    item.exact ? pathname === item.href : pathname === item.href || pathname.startsWith(`${item.href}/`);

  const navLink = (item: NavItem) => {
    const active = isActive(item);
    const Icon = item.icon;
    return (
      <Link
        key={item.href}
        href={item.href}
        onClick={() => setDrawer(false)}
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
        <span className="flex-1 truncate">{item.label}</span>
        {item.count !== undefined && item.count > 0 && (
          <span
            className={cn(
              "min-w-5 rounded-full px-1.5 text-center text-meta font-semibold tabular-nums",
              item.urgent ? "bg-dash-accent text-white" : "text-dash-muted",
            )}
          >
            {item.count}
          </span>
        )}
      </Link>
    );
  };

  const externalLink = (href: string, label: string) => (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="flex h-9 items-center gap-2.5 rounded-[8px] px-2.5 text-ui font-medium text-dash-fg-2 transition-colors hover:bg-dash-hover hover:text-dash-fg"
    >
      <ArrowUpRight strokeWidth={1.75} className="size-4 shrink-0 text-dash-muted" />
      {label}
    </a>
  );

  const goalPct = Math.min(100, Math.round((counts.clients / GOAL_CLIENTS) * 100));

  const sidebar = (
    <div className="flex h-full flex-col overflow-y-auto px-3 pt-3 pb-3">
      {/* Espace de travail, comme un sélecteur d'équipe */}
      <div className="flex items-center gap-2.5 rounded-[12px] border border-dash-line bg-dash-card p-2">
        <LogoIcon className="size-9 shrink-0" />
        <div className="min-w-0 flex-1">
          <p className="text-meta text-dash-muted">Admin</p>
          <p className="truncate text-ui font-semibold text-dash-fg">Équipe STD35</p>
        </div>
        <button
          type="button"
          onClick={() => setDrawer(false)}
          className={cn(iconButtonClass(), "lg:hidden")}
          aria-label="Fermer le menu"
        >
          <X className="size-4" />
        </button>
      </div>

      <nav className="mt-5 space-y-5" aria-label="Navigation admin">
        <div className="space-y-0.5">{nav.map(navLink)}</div>
        <div className="border-t border-dash-line pt-4">
          <p className="px-2.5 pb-1 text-meta font-medium text-dash-muted">Raccourcis</p>
          {externalLink("https://std35.com", "Site std35.com")}
          {externalLink("https://dash.cloudflare.com", "Cloudflare")}
          {externalLink("https://github.com/Pirate-Dev0/std35", "Code (GitHub)")}
        </div>
      </nav>

      {/* Objectif du palier 1 */}
      <div className="mt-auto pt-6">
        <div className="relative overflow-hidden rounded-[12px] border border-dash-line bg-dash-card p-3.5">
          <div
            aria-hidden
            className="pointer-events-none absolute -top-10 -right-8 size-28 rounded-full opacity-60 blur-2xl"
            style={{ background: "radial-gradient(circle, #9db7ff, #ffc9e3 60%, transparent 70%)" }}
          />
          <div className="relative">
            <span className="flex size-7 items-center justify-center rounded-full bg-dash-subtle text-dash-fg">
              <Target className="size-3.5" />
            </span>
            <p className="mt-2.5 text-ui font-semibold text-dash-fg">Palier 1 : {GOAL_CLIENTS} clients</p>
            <p className="text-meta text-dash-muted">
              {counts.clients} / {GOAL_CLIENTS} · ≈ 1 000 €/mois
            </p>
            <div
              className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-dash-hover"
              role="progressbar"
              aria-valuenow={goalPct}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label="Progression vers l'objectif"
            >
              <div className="h-full rounded-full bg-dash-accent" style={{ width: `${goalPct}%` }} />
            </div>
          </div>
        </div>

        <div className="mt-3 flex items-center gap-1 border-t border-dash-line pt-3">
          <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-dash-ink text-meta font-semibold text-dash-ink-fg">
            {initials(email)}
          </span>
          <span className="min-w-0 flex-1 truncate px-1 text-meta text-dash-muted">{email}</span>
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

  const searchField = (slot: number, className?: string) => (
    <form role="search" onSubmit={search} className={cn("relative", className)}>
      <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-dash-muted" />
      <input
        ref={(el) => {
          searchRefs.current[slot] = el;
        }}
        name="q"
        type="search"
        placeholder="Chercher un client…"
        aria-label="Chercher un client"
        className="h-9 w-full rounded-full border border-dash-line bg-dash-card pr-14 pl-9 text-ui text-dash-fg placeholder:text-dash-faint focus:border-dash-accent focus:outline-none max-sm:text-base"
      />
      <kbd className="pointer-events-none absolute top-1/2 right-2 hidden -translate-y-1/2 rounded-[6px] border border-dash-line bg-dash-subtle px-1.5 py-0.5 font-sans text-[11px] font-medium text-dash-muted sm:block">
        ⌘ K
      </kbd>
    </form>
  );

  const bell = (
    <Link
      href="/admin/demandes"
      aria-label={
        counts.openRequests > 0 ? `${counts.openRequests} demandes à traiter` : "Demandes de modification"
      }
      className={cn(iconButtonClass(), "relative")}
    >
      <Bell className="size-4" />
      {counts.openRequests > 0 && (
        <span className="absolute top-1.5 right-1.5 size-2 rounded-full bg-dash-danger ring-2 ring-dash-surface" />
      )}
    </Link>
  );

  return (
    <>
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-60 border-r border-dash-line bg-dash-surface lg:block">
        {sidebar}
      </aside>

      {drawer && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Navigation">
          <div
            className="fixed inset-0 animate-[dash-fade-in_.18s_ease-out] bg-black/40"
            onClick={() => setDrawer(false)}
          />
          <aside className="fixed inset-y-0 left-0 z-10 w-[288px] max-w-[85vw] animate-[dash-drawer-in_.22s_cubic-bezier(.16,1,.3,1)] border-r border-dash-line bg-dash-surface">
            {sidebar}
          </aside>
        </div>
      )}

      <div className="flex min-h-screen flex-col bg-[#f2f4f7] lg:pl-60">
        {/* Ordinateur : recherche + demandes. Mobile : menu, logo, demandes, puis la recherche. */}
        <header className="sticky top-0 z-20 border-b border-dash-line bg-dash-surface/90 backdrop-blur">
          <div className="flex h-14 items-center gap-2 px-2 sm:px-4 lg:px-8">
            <button
              type="button"
              onClick={() => setDrawer(true)}
              className="flex size-10 items-center justify-center rounded-full text-dash-fg active:bg-dash-hover lg:hidden"
              aria-label="Ouvrir la navigation"
              aria-expanded={drawer}
            >
              <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className="size-6">
                <path d="M4 8.5h16" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
                <path d="M4 15.5h10" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
              </svg>
            </button>
            <Link href="/admin" aria-label="Vue d'ensemble" className="lg:hidden">
              <Logo className="h-6 w-auto" />
            </Link>
            <div className="ml-auto flex items-center gap-1.5 lg:w-full">
              {searchField(0, "hidden w-full max-w-[360px] sm:block lg:ml-auto")}
              {bell}
              <span className="hidden size-8 shrink-0 items-center justify-center rounded-full bg-dash-ink text-meta font-semibold text-dash-ink-fg lg:flex">
                {initials(email)}
              </span>
            </div>
          </div>
          <div className="px-4 pb-3 sm:hidden">{searchField(1)}</div>
        </header>

        <main className="w-full flex-1 px-4 pt-6 pb-12 sm:px-6 sm:pt-8 lg:px-8">
          <div className="mx-auto w-full max-w-[1280px]">{children}</div>
        </main>
      </div>
    </>
  );
}
