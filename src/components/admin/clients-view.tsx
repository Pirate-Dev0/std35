"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronRight, Mail } from "lucide-react";
import { BUSINESS_LABELS } from "@/lib/dashboard/constants";
import type { BusinessType } from "@/lib/dashboard/types";
import type { AdminSiteStatus } from "@/lib/admin/server";
import { cn } from "@/lib/utils";
import { plural } from "@/components/dashboard/format";
import { Badge, buttonClass, EmptyState, PageHeader, Section } from "@/components/dashboard/ui";
import { ADMIN_STATUS_META, ADMIN_STATUS_ORDER } from "./status";

export interface AdminClientItem {
  id: string;
  businessName: string;
  businessType: BusinessType;
  city: string;
  ownerName: string;
  email: string;
  status: AdminSiteStatus;
  createdAt: string;
  submittedAt: string;
  openRequests: number;
  mediaCount: number;
}

export interface AdminSignupItem {
  id: string;
  name: string;
  email: string;
  createdAt: string;
}

/** Liste des clients : filtres par état, demandes à traiter en premier, inscriptions non terminées en bas. */
export function ClientsView({
  clients,
  allCounts,
  pendingSignups,
  filter,
}: {
  clients: AdminClientItem[];
  allCounts: { total: number; openRequests: number; byStatus: Partial<Record<AdminSiteStatus, number>> };
  pendingSignups: AdminSignupItem[];
  filter: AdminSiteStatus | null;
}) {
  const router = useRouter();
  const statuses = ADMIN_STATUS_ORDER.filter((s) => (allCounts.byStatus[s] ?? 0) > 0 || s === filter);

  const chip = (active: boolean) =>
    cn(
      "inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-meta font-semibold transition-colors",
      active
        ? "border-dash-fg bg-dash-fg text-dash-surface"
        : "border-dash-line text-dash-fg hover:border-dash-line-strong",
    );

  return (
    <div className="space-y-8">
      <PageHeader
        title="Clients"
        subtitle={
          <>
            {allCounts.total} {plural(allCounts.total, "client")}
            {allCounts.openRequests > 0 && (
              <>
                {" · "}
                <strong className="font-semibold text-dash-fg">
                  {allCounts.openRequests} {plural(allCounts.openRequests, "demande")} à traiter
                </strong>
              </>
            )}
          </>
        }
      />

      {allCounts.total > 0 && (
        <nav aria-label="Filtrer par état" className="flex flex-wrap gap-2">
          <Link href="/admin" className={chip(filter === null)}>
            Tous <span className="tabular-nums opacity-70">{allCounts.total}</span>
          </Link>
          {statuses.map((status) => (
            <Link key={status} href={`/admin?etat=${status}`} className={chip(filter === status)}>
              {ADMIN_STATUS_META[status].label}
              <span className="tabular-nums opacity-70">{allCounts.byStatus[status] ?? 0}</span>
            </Link>
          ))}
        </nav>
      )}

      {clients.length === 0 ? (
        <EmptyState
          title={filter ? "Aucun client à cette étape." : "Aucun client pour l'instant."}
          text={
            filter
              ? undefined
              : "Dès qu'un commerçant crée son espace sur /dashboard/inscription et remplit sa fiche, il apparaît ici."
          }
        />
      ) : (
        <>
          {/* Ordinateur : tableau, une ligne = un client */}
          <table className="hidden w-full text-left md:table">
            <thead>
              <tr className="border-b border-dash-line text-meta text-dash-muted">
                <th scope="col" className="py-2.5 pr-4 font-medium">
                  Commerce
                </th>
                <th scope="col" className="py-2.5 pr-4 font-medium">
                  Contact
                </th>
                <th scope="col" className="py-2.5 pr-4 font-medium">
                  État du site
                </th>
                <th scope="col" className="py-2.5 pr-4 font-medium">
                  Contenu
                </th>
                <th scope="col" className="py-2.5 pr-4 font-medium">
                  Demandes
                </th>
                <th scope="col" className="w-8 py-2.5">
                  <span className="sr-only">Ouvrir</span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-dash-line text-ui">
              {clients.map((c) => {
                const status = ADMIN_STATUS_META[c.status];
                return (
                  <tr
                    key={c.id}
                    onClick={() => router.push(`/admin/clients/${c.id}`)}
                    className="cursor-pointer transition-colors hover:bg-dash-hover/60"
                  >
                    <td className="py-3 pr-4">
                      <Link
                        href={`/admin/clients/${c.id}`}
                        className="font-semibold text-dash-fg hover:underline"
                        onClick={(e) => e.stopPropagation()}
                      >
                        {c.businessName}
                      </Link>
                      <p className="text-meta text-dash-muted">
                        {BUSINESS_LABELS[c.businessType]} · {c.city}
                      </p>
                    </td>
                    <td className="py-3 pr-4">
                      <p className="text-dash-fg">{c.ownerName}</p>
                      <p className="text-meta text-dash-muted">{c.email}</p>
                    </td>
                    <td className="py-3 pr-4">
                      <Badge tone={status.tone} dot>
                        {status.label}
                      </Badge>
                    </td>
                    <td className="py-3 pr-4 text-meta text-dash-muted">
                      {c.submittedAt ? `Transmis le ${c.submittedAt}` : "Pas encore transmis"}
                      <br />
                      {c.mediaCount} {plural(c.mediaCount, "fichier")}
                    </td>
                    <td className="py-3 pr-4">
                      {c.openRequests > 0 ? (
                        <Badge tone="warn">{c.openRequests} à traiter</Badge>
                      ) : (
                        <span className="text-meta text-dash-muted">—</span>
                      )}
                    </td>
                    <td className="py-3 text-dash-muted">
                      <ChevronRight className="size-4" />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>

          {/* Mobile : cartes */}
          <ul className="divide-y divide-dash-line md:hidden">
            {clients.map((c) => {
              const status = ADMIN_STATUS_META[c.status];
              return (
                <li key={c.id}>
                  <Link href={`/admin/clients/${c.id}`} className="flex items-center gap-3 py-3">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-3">
                        <p className="truncate text-ui font-semibold text-dash-fg">{c.businessName}</p>
                        <Badge tone={status.tone} dot>
                          {status.label}
                        </Badge>
                      </div>
                      <p className="mt-1 truncate text-meta text-dash-muted">
                        {c.ownerName} · {c.city}
                        {c.openRequests > 0 && ` · ${c.openRequests} à traiter`}
                      </p>
                    </div>
                    <ChevronRight className="size-4 shrink-0 text-dash-muted" />
                  </Link>
                </li>
              );
            })}
          </ul>
        </>
      )}

      {pendingSignups.length > 0 && (
        <Section
          title="Inscriptions non terminées"
          hint="Compte créé, mais la fiche commerce (page Bienvenue) n'est pas remplie. À relancer."
        >
          <ul className="divide-y divide-dash-line">
            {pendingSignups.map((s) => (
              <li key={s.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <div className="min-w-0">
                  <p className="text-ui font-semibold text-dash-fg">{s.name}</p>
                  <p className="text-meta text-dash-muted">
                    {s.email} · inscrit le {s.createdAt}
                  </p>
                </div>
                <a
                  href={`mailto:${s.email}?subject=${encodeURIComponent("Votre espace STD35")}`}
                  className={buttonClass("secondary", "sm")}
                >
                  <Mail className="size-4" />
                  Relancer
                </a>
              </li>
            ))}
          </ul>
        </Section>
      )}
    </div>
  );
}
