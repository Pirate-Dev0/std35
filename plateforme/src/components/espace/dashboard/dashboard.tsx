"use client";

import { useEffect, useState } from "react";
import { signOut } from "@/app/actions/auth";
import { Wordmark } from "@/components/espace/auth-ui";
import {
  IcoCard,
  IcoEdit,
  IcoHome,
  IcoImage,
  IcoLogout,
  IcoMenu,
  IcoSettings,
} from "@/components/espace/icons";
import { site as siteConfig } from "@/config/site";
import {
  STATUS_LABEL,
  identity,
  type Business,
  type ChangeRequest,
  type Site,
  type SiteContent,
  type Subscription,
} from "@/lib/espace";
import { ContentPanel } from "./content-panel";
import { Overview } from "./overview";
import { RequestsPanel } from "./requests-panel";
import { SettingsPanel } from "./settings-panel";
import { SubscriptionPanel } from "./subscription-panel";

export const ROUTES = [
  "overview",
  "contenu",
  "modifications",
  "abonnement",
  "parametres",
] as const;
export type RouteKey = (typeof ROUTES)[number];

const ROUTE_LABEL: Record<RouteKey, string> = {
  overview: "Vue d'ensemble",
  contenu: "Mon contenu",
  modifications: "Modifications",
  abonnement: "Abonnement",
  parametres: "Paramètres",
};

export type DashboardProps = {
  user: { id: string; email: string; fullName: string };
  business: Business;
  site: Site;
  content: SiteContent | null;
  emptyContent: SiteContent;
  requests: ChangeRequest[];
  subscription: Subscription | null;
  initialRoute: RouteKey;
  welcome: boolean;
};

export function Dashboard(props: DashboardProps) {
  const { user, business, site } = props;
  const [route, setRoute] = useState<RouteKey>(props.initialRoute);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { firstName, initials } = identity(user.fullName, user.email);

  // L'URL suit l'onglet (?route=…) pour qu'un rechargement ou un lien ramène au bon endroit.
  useEffect(() => {
    const url = new URL(window.location.href);
    url.searchParams.delete("welcome");
    if (route === "overview") url.searchParams.delete("route");
    else url.searchParams.set("route", route);
    window.history.replaceState(null, "", url.pathname + url.search);
  }, [route]);

  const go = (r: RouteKey) => {
    setRoute(r);
    setSidebarOpen(false);
    document.querySelector(".espace .main")?.scrollTo({ top: 0 });
  };

  // Pastille rouge sur l'onglet qui attend une action du client.
  const needsContent =
    site.status === "attente_contenu" && !site.content_submitted_at;
  const needsValidation = site.status === "apercu";

  return (
    <div className="db">
      <div
        className={`overlay${sidebarOpen ? " open" : ""}`}
        onClick={() => setSidebarOpen(false)}
      />
      <div className="app">
        <aside
          className={`side${sidebarOpen ? " open" : ""}`}
          aria-label="Menu de l'espace client"
        >
          <div className="brand">
            <Wordmark size={24} />
            <small>Espace client</small>
          </div>

          <div className="ws">
            <div className="avi">{businessInitials(business.name)}</div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div className="ws-name">{business.name}</div>
              <div className="ws-meta">
                <span
                  className="dot"
                  style={{ background: dotColor(site.status) }}
                />
                {STATUS_LABEL[site.status].label}
              </div>
            </div>
          </div>

          <nav className="nav">
            <NavItem
              active={route === "overview"}
              onClick={() => go("overview")}
              icon={<IcoHome />}
              pip={needsValidation}
            >
              Vue d&apos;ensemble
            </NavItem>
            <div className="navh">Mon site</div>
            <NavItem
              active={route === "contenu"}
              onClick={() => go("contenu")}
              icon={<IcoImage />}
              pip={needsContent}
            >
              Mon contenu
            </NavItem>
            <NavItem
              active={route === "modifications"}
              onClick={() => go("modifications")}
              icon={<IcoEdit />}
            >
              Modifications
            </NavItem>
            <div className="navh">Compte</div>
            <NavItem
              active={route === "abonnement"}
              onClick={() => go("abonnement")}
              icon={<IcoCard />}
            >
              Abonnement
            </NavItem>
            <NavItem
              active={route === "parametres"}
              onClick={() => go("parametres")}
              icon={<IcoSettings />}
            >
              Paramètres
            </NavItem>
            <form action={signOut}>
              <button
                type="submit"
                className="nav-item"
                style={{ color: "var(--db-coral)" }}
              >
                <IcoLogout /> Déconnexion
              </button>
            </form>
          </nav>

          <div className="side-help">
            <b>Une question ?</b>
            Répondez simplement à nos emails, ou envoyez une demande depuis{" "}
            <button
              type="button"
              className="lnk"
              style={{
                border: 0,
                background: "none",
                padding: 0,
                cursor: "pointer",
              }}
              onClick={() => go("modifications")}
            >
              Modifications
            </button>
            .
          </div>
        </aside>

        <main className="main">
          <div className="topbar">
            <button
              className="iconbtn menu-toggle"
              type="button"
              onClick={() => setSidebarOpen((o) => !o)}
              aria-label="Ouvrir le menu"
            >
              <IcoMenu size={18} />
            </button>
            <div className="crumb">
              <span>{siteConfig.name}</span>
              <span aria-hidden>/</span>
              <b>{ROUTE_LABEL[route]}</b>
            </div>
            <div className="tools">
              <AccountMenu
                email={user.email}
                fullName={user.fullName}
                initials={initials}
                onSettings={() => go("parametres")}
              />
            </div>
          </div>

          {route === "overview" && (
            <Overview {...props} firstName={firstName} go={go} />
          )}
          {route === "contenu" && <ContentPanel {...props} />}
          {route === "modifications" && <RequestsPanel {...props} />}
          {route === "abonnement" && <SubscriptionPanel {...props} />}
          {route === "parametres" && <SettingsPanel {...props} />}
        </main>
      </div>
    </div>
  );
}

function NavItem({
  active,
  onClick,
  icon,
  pip,
  children,
}: {
  active: boolean;
  onClick: () => void;
  icon: React.ReactNode;
  pip?: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      className={`nav-item${active ? " active" : ""}`}
      onClick={onClick}
      aria-current={active ? "page" : undefined}
    >
      {icon}
      {children}
      {pip && <span className="pip" aria-label="Action attendue" />}
    </button>
  );
}

function AccountMenu({
  email,
  fullName,
  initials,
  onSettings,
}: {
  email: string;
  fullName: string;
  initials: string;
  onSettings: () => void;
}) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => {
      if (!(e.target as HTMLElement).closest(".acct-wrap")) setOpen(false);
    };
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("click", close);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("click", close);
      document.removeEventListener("keydown", esc);
    };
  }, [open]);

  return (
    <div className="acct-wrap" style={{ position: "relative" }}>
      <button
        type="button"
        className="avi"
        style={{
          width: 42,
          height: 42,
          borderRadius: 13,
          border: 0,
          cursor: "pointer",
        }}
        onClick={() => setOpen((o) => !o)}
        aria-label="Mon compte"
        aria-expanded={open}
      >
        {initials}
      </button>
      {open && (
        <div className="acct">
          <div className="acct-head">
            <div className="avi">{initials}</div>
            <div style={{ minWidth: 0 }}>
              <div className="acct-name">{fullName || email}</div>
              <div className="acct-mail">{email}</div>
            </div>
          </div>
          <button
            type="button"
            className="acct-item"
            onClick={() => {
              setOpen(false);
              onSettings();
            }}
          >
            <IcoSettings size={14} /> Paramètres
          </button>
          <form action={signOut}>
            <button type="submit" className="acct-item danger">
              <IcoLogout size={14} /> Déconnexion
            </button>
          </form>
        </div>
      )}
    </div>
  );
}

const businessInitials = (name: string) =>
  name
    .split(/\s+/)
    .map((p) => p[0])
    .filter(Boolean)
    .slice(0, 2)
    .join("")
    .toUpperCase() || "MC";

function dotColor(status: Site["status"]) {
  const tone = STATUS_LABEL[status].tone;
  return tone === "green"
    ? "var(--db-green)"
    : tone === "amber"
      ? "var(--db-amber)"
      : tone === "red"
        ? "var(--db-coral)"
        : "var(--db-accent)";
}
