"use client";

import Link from "next/link";
import { ArrowRight, Euro, Globe, Inbox, Mail, Users } from "lucide-react";
import type { AdminSiteStatus } from "@/lib/admin/server";
import type { ModificationStatus } from "@/lib/dashboard/types";
import { plural } from "@/components/dashboard/format";
import { MODIFICATION_STATUS_META } from "@/components/dashboard/status-meta";
import { Badge, buttonClass, PageHeader, TONE_DOT } from "@/components/dashboard/ui";
import { cn } from "@/lib/utils";
import { AdminPanel, BusinessAvatar, StatCard } from "./admin-ui";
import { ADMIN_STATUS_META, ADMIN_STATUS_ORDER } from "./status";

interface OverviewProps {
  today: string;
  stats: {
    mrr: string;
    mrrPotential: string | null;
    clients: number;
    new30: number;
    live: number;
    openRequests: number;
    inProgress: number;
    done7: number;
    avgTurnaround: string | null;
  };
  byStatus: Partial<Record<AdminSiteStatus, number>>;
  signups: { label: string; count: number }[];
  openRequests: {
    id: string;
    clientId: string;
    businessName: string;
    title: string;
    status: ModificationStatus;
    age: string;
    late: boolean;
  }[];
  activity: { id: string; clientId: string; businessName: string; kind: string; title: string; when: string }[];
  pendingSignups: { id: string; name: string; email: string; createdAt: string }[];
}

/** Couleurs des segments de la barre « Parcours des sites » (mêmes familles que les pastilles d'état). */
const STAGE_BAR: Record<AdminSiteStatus, string> = {
  content_pending: "bg-dash-warn",
  building: "bg-[#6f97ff]",
  preview_ready: "bg-dash-accent",
  live: "bg-dash-ok",
  suspended: "bg-dash-danger",
  contract_signed: "bg-dash-faint",
};

const ACTIVITY_DOT: Record<string, string> = {
  site: TONE_DOT.ok,
  modification: "bg-dash-accent",
};

export function OverviewView({ today, stats, byStatus, signups, openRequests, activity, pendingSignups }: OverviewProps) {
  const stageTotal = ADMIN_STATUS_ORDER.reduce((sum, s) => sum + (byStatus[s] ?? 0), 0);
  const maxSignups = Math.max(1, ...signups.map((m) => m.count));

  return (
    <div className="space-y-6">
      <PageHeader
        title="Vue d'ensemble"
        subtitle={
          <>
            {today}
            {stats.openRequests > 0 && (
              <>
                {" · "}
                <strong className="font-semibold text-dash-fg">
                  {stats.openRequests} {plural(stats.openRequests, "demande")} à traiter
                </strong>
              </>
            )}
          </>
        }
        actions={
          <>
            <Link href="/admin/clients" className={buttonClass("secondary", "sm")}>
              Tous les clients
            </Link>
            <Link
              href="/admin/demandes"
              className={buttonClass(stats.openRequests > 0 ? "primary" : "secondary", "sm")}
            >
              Traiter les demandes
            </Link>
          </>
        }
      />

      {/* Chiffres clés */}
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          icon={Euro}
          palette="blue"
          value={stats.mrr}
          label="Revenu mensuel (sites en ligne)"
          hint={stats.mrrPotential ? `${stats.mrrPotential} quand tout sera en ligne` : undefined}
        />
        <StatCard
          icon={Users}
          palette="sunset"
          value={stats.clients}
          label={plural(stats.clients, "client")}
          hint={stats.new30 > 0 ? `+${stats.new30} en 30 jours` : "aucun nouveau en 30 jours"}
        />
        <StatCard
          icon={Globe}
          palette="mint"
          value={
            <>
              {stats.live}
              <span className="text-h2 font-semibold text-dash-muted"> / {stats.clients}</span>
            </>
          }
          label="Sites en ligne"
          hint={stats.clients > 0 ? `${Math.round((stats.live / stats.clients) * 100)} %` : undefined}
        />
        <StatCard
          icon={Inbox}
          palette="aurora"
          value={stats.openRequests}
          label={`${plural(stats.openRequests, "demande")} à traiter`}
          hint={
            stats.avgTurnaround
              ? `faites en ${stats.avgTurnaround} en moyenne`
              : stats.done7 > 0
                ? `${stats.done7} faites en 7 jours`
                : undefined
          }
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        {/* Parcours des sites */}
        <AdminPanel
          className="lg:col-span-2"
          title="Parcours des sites"
          subtitle="Où en est chaque client, du contenu attendu à la mise en ligne."
          actions={
            <Link href="/admin/sites" className="inline-flex items-center gap-1 text-meta font-semibold text-dash-accent-fg">
              Suivi des sites <ArrowRight className="size-3.5" />
            </Link>
          }
          bodyClassName="p-4 sm:p-5"
        >
          {stageTotal === 0 ? (
            <p className="text-ui text-dash-muted">Aucun client pour l&apos;instant.</p>
          ) : (
            <>
              <div className="flex h-3 overflow-hidden rounded-full bg-dash-hover" aria-hidden>
                {ADMIN_STATUS_ORDER.map((s) =>
                  byStatus[s] ? (
                    <div
                      key={s}
                      className={cn("h-full first:rounded-l-full last:rounded-r-full", STAGE_BAR[s])}
                      style={{ width: `${((byStatus[s] ?? 0) / stageTotal) * 100}%` }}
                    />
                  ) : null,
                )}
              </div>
              <ul className="mt-4 grid grid-cols-2 gap-x-6 gap-y-2.5 sm:grid-cols-3">
                {ADMIN_STATUS_ORDER.map((s) => (
                  <li key={s}>
                    <Link
                      href={`/admin/clients?etat=${s}`}
                      className="flex items-center justify-between gap-2 rounded-[8px] text-ui hover:text-dash-accent-fg"
                    >
                      <span className="flex min-w-0 items-center gap-2 text-dash-fg-2">
                        <span className={cn("size-2 shrink-0 rounded-full", STAGE_BAR[s])} />
                        <span className="truncate">{ADMIN_STATUS_META[s].label}</span>
                      </span>
                      <span className="font-semibold text-dash-fg tabular-nums">{byStatus[s] ?? 0}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </>
          )}

          {/* Nouveaux clients, 6 derniers mois */}
          <div className="mt-6 border-t border-dash-line pt-5">
            <p className="text-ui font-semibold text-dash-fg">Nouveaux clients</p>
            <p className="text-meta text-dash-muted">6 derniers mois</p>
            <div className="mt-4 flex h-32 items-end gap-2 sm:gap-4">
              {signups.map((m, i) => {
                const current = i === signups.length - 1;
                return (
                  <div key={m.label} className="flex h-full flex-1 flex-col items-center justify-end gap-1.5">
                    <span className="text-meta font-semibold text-dash-fg tabular-nums">{m.count}</span>
                    <div
                      className={cn(
                        "w-full max-w-12 rounded-t-[6px]",
                        current ? "bg-dash-accent" : "bg-dash-accent/25",
                      )}
                      style={{ height: `${Math.max(4, (m.count / maxSignups) * 100)}%` }}
                      title={`${m.count} ${plural(m.count, "nouveau client", "nouveaux clients")}`}
                    />
                    <span className={cn("text-meta", current ? "font-semibold text-dash-fg" : "text-dash-muted")}>
                      {m.label}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </AdminPanel>

        {/* Demandes à traiter, les plus anciennes d'abord */}
        <AdminPanel
          title="À traiter en premier"
          subtitle="Les demandes les plus anciennes."
          actions={
            <Link href="/admin/demandes" className="inline-flex items-center gap-1 text-meta font-semibold text-dash-accent-fg">
              Toutes <ArrowRight className="size-3.5" />
            </Link>
          }
        >
          {openRequests.length === 0 ? (
            <p className="px-4 py-6 text-ui text-dash-muted sm:px-5">Rien à traiter. Tout est à jour.</p>
          ) : (
            <ul className="divide-y divide-dash-line">
              {openRequests.map((r) => {
                const meta = MODIFICATION_STATUS_META[r.status];
                return (
                  <li key={r.id}>
                    <Link
                      href={`/admin/clients/${r.clientId}#demandes`}
                      className="flex items-start gap-3 px-4 py-3 transition-colors hover:bg-dash-subtle sm:px-5"
                    >
                      <BusinessAvatar name={r.businessName} />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-ui font-semibold text-dash-fg">{r.title}</p>
                        <p className="truncate text-meta text-dash-muted">
                          {r.businessName} ·{" "}
                          <span className={cn(r.late && "font-semibold text-dash-danger-fg")}>{r.age}</span>
                        </p>
                      </div>
                      <Badge tone={meta.tone} dot>
                        {meta.label}
                      </Badge>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </AdminPanel>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <AdminPanel title="Activité récente" subtitle="Ce que les clients voient dans leur espace.">
          {activity.length === 0 ? (
            <p className="px-4 py-6 text-ui text-dash-muted sm:px-5">Pas encore d&apos;activité.</p>
          ) : (
            <ol className="px-4 py-2 sm:px-5">
              {activity.map((a, i) => (
                <li key={a.id} className="relative flex gap-3 py-2.5">
                  {i < activity.length - 1 && (
                    <span aria-hidden className="absolute top-6 bottom-0 left-[3px] w-px bg-dash-line" />
                  )}
                  <span className={cn("mt-1.5 size-[7px] shrink-0 rounded-full", ACTIVITY_DOT[a.kind] ?? TONE_DOT.neutral)} />
                  <div className="min-w-0 flex-1">
                    <p className="text-ui text-dash-fg">{a.title}</p>
                    <p className="text-meta text-dash-muted">
                      <Link href={`/admin/clients/${a.clientId}`} className="font-medium hover:text-dash-fg hover:underline">
                        {a.businessName}
                      </Link>{" "}
                      · {a.when}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          )}
        </AdminPanel>

        <AdminPanel
          title="Inscriptions à relancer"
          subtitle="Compte créé, mais la fiche commerce n'est pas remplie."
        >
          {pendingSignups.length === 0 ? (
            <p className="px-4 py-6 text-ui text-dash-muted sm:px-5">Personne à relancer.</p>
          ) : (
            <ul className="divide-y divide-dash-line">
              {pendingSignups.slice(0, 6).map((s) => (
                <li key={s.id} className="flex items-center gap-3 px-4 py-3 sm:px-5">
                  <BusinessAvatar name={s.name || s.email} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-ui font-semibold text-dash-fg">{s.name || "Sans nom"}</p>
                    <p className="truncate text-meta text-dash-muted">
                      {s.email} · {s.createdAt}
                    </p>
                  </div>
                  <a
                    href={`mailto:${s.email}?subject=${encodeURIComponent("Votre espace STD35")}`}
                    className={buttonClass("secondary", "sm")}
                  >
                    <Mail className="size-4" />
                    <span className="max-sm:sr-only">Relancer</span>
                  </a>
                </li>
              ))}
            </ul>
          )}
        </AdminPanel>
      </div>
    </div>
  );
}
