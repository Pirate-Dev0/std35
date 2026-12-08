"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowDown, ArrowUp, ArrowUpRight, ChevronRight, Copy, Download, Mail, Search, X } from "lucide-react";
import { BUSINESS_LABELS } from "@/lib/dashboard/constants";
import type { BusinessType } from "@/lib/dashboard/types";
import type { AdminSiteStatus } from "@/lib/admin/server";
import { cn } from "@/lib/utils";
import { plural } from "@/components/dashboard/format";
import { Badge, buttonClass, EmptyState, PageHeader } from "@/components/dashboard/ui";
import {
  AdminPanel,
  BusinessAvatar,
  downloadCsv,
  Pagination,
  Tabs,
  toolButtonClass,
  ToolSelect,
} from "./admin-ui";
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
  createdAtIso: string;
  updatedAgo: string;
  submittedAt: string;
  openRequests: number;
  mediaCount: number;
  price: string;
  siteUrl: string;
}

export interface AdminSignupItem {
  id: string;
  name: string;
  email: string;
  createdAt: string;
}

type StatusFilter = AdminSiteStatus | "all";
type SortKey = "recent" | "oldest" | "name" | "requests";

const SORTS: { value: SortKey; label: string }[] = [
  { value: "requests", label: "Demandes d'abord" },
  { value: "recent", label: "Plus récents" },
  { value: "oldest", label: "Plus anciens" },
  { value: "name", label: "Nom (A → Z)" },
];

const normalize = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "");

/** Tableau des clients : onglets par étape, recherche, filtres, tri, sélection, export CSV, pagination. */
export function ClientsView({
  clients,
  pendingSignups,
  initialStatus,
  initialQuery,
}: {
  clients: AdminClientItem[];
  pendingSignups: AdminSignupItem[];
  initialStatus: StatusFilter;
  initialQuery: string;
}) {
  const router = useRouter();
  const [status, setStatus] = useState<StatusFilter>(initialStatus);
  const [query, setQuery] = useState(initialQuery);
  const [type, setType] = useState<BusinessType | "all">("all");
  const [onlyRequests, setOnlyRequests] = useState<"all" | "open">("all");
  const [sort, setSort] = useState<SortKey>("requests");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [copied, setCopied] = useState(false);

  // Garde les filtres dans l'adresse (lien partageable, retour arrière), sans recharger la page.
  useEffect(() => {
    const params = new URLSearchParams();
    if (status !== "all") params.set("etat", status);
    if (query.trim()) params.set("q", query.trim());
    const url = `/admin/clients${params.size ? `?${params}` : ""}`;
    window.history.replaceState(window.history.state, "", url);
  }, [status, query]);

  const countsByStatus = useMemo(() => {
    const counts: Partial<Record<AdminSiteStatus, number>> = {};
    for (const c of clients) counts[c.status] = (counts[c.status] ?? 0) + 1;
    return counts;
  }, [clients]);

  const types = useMemo(() => Array.from(new Set(clients.map((c) => c.businessType))), [clients]);

  const filtered = useMemo(() => {
    const q = normalize(query.trim());
    const rows = clients.filter(
      (c) =>
        (status === "all" || c.status === status) &&
        (type === "all" || c.businessType === type) &&
        (onlyRequests === "all" || c.openRequests > 0) &&
        (!q || normalize(`${c.businessName} ${c.ownerName} ${c.email} ${c.city}`).includes(q)),
    );
    const byDate = (a: AdminClientItem, b: AdminClientItem) => a.createdAtIso.localeCompare(b.createdAtIso);
    return rows.sort((a, b) => {
      switch (sort) {
        case "recent":
          return byDate(b, a);
        case "oldest":
          return byDate(a, b);
        case "name":
          return a.businessName.localeCompare(b.businessName, "fr");
        default:
          return b.openRequests - a.openRequests || byDate(b, a);
      }
    });
  }, [clients, status, type, onlyRequests, query, sort]);

  // Tout changement de filtre, de tri ou de taille de page revient en page 1.
  const resetting =
    <T,>(set: (value: T) => void) =>
    (value: T) => {
      set(value);
      setPage(1);
    };

  const pageRows = filtered.slice((page - 1) * pageSize, page * pageSize);
  const allOnPageSelected = pageRows.length > 0 && pageRows.every((c) => selected.has(c.id));
  const selectedRows = clients.filter((c) => selected.has(c.id));

  function toggle(id: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function togglePage() {
    setSelected((prev) => {
      const next = new Set(prev);
      for (const c of pageRows) {
        if (allOnPageSelected) next.delete(c.id);
        else next.add(c.id);
      }
      return next;
    });
  }

  function exportCsv(rows: AdminClientItem[]) {
    downloadCsv(`clients-std35-${new Date().toISOString().slice(0, 10)}.csv`, [
      ["Commerce", "Métier", "Ville", "Gérant", "Email", "État du site", "Demandes à traiter", "Abonnement", "Inscrit le", "Site"],
      ...rows.map((c) => [
        c.businessName,
        BUSINESS_LABELS[c.businessType],
        c.city,
        c.ownerName,
        c.email,
        ADMIN_STATUS_META[c.status].label,
        c.openRequests,
        c.price,
        c.createdAt,
        c.siteUrl,
      ]),
    ]);
  }

  async function copyEmails() {
    await navigator.clipboard.writeText(selectedRows.map((c) => c.email).join(", "));
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  }

  const sortHeader = (label: string, asc: SortKey, desc: SortKey) => {
    const active = sort === asc || sort === desc;
    return (
      <button
        type="button"
        onClick={() => resetting(setSort)(sort === desc ? asc : desc)}
        className={cn("inline-flex items-center gap-1 hover:text-dash-fg", active && "text-dash-fg")}
      >
        {label}
        {active && (sort === asc ? <ArrowUp className="size-3" /> : <ArrowDown className="size-3" />)}
      </button>
    );
  };

  const statusTabs = [
    { value: "all" as StatusFilter, label: "Tous", count: clients.length },
    ...ADMIN_STATUS_ORDER.filter((s) => (countsByStatus[s] ?? 0) > 0 || s === status).map((s) => ({
      value: s as StatusFilter,
      label: ADMIN_STATUS_META[s].label,
      count: countsByStatus[s] ?? 0,
    })),
  ];

  const filtersActive = type !== "all" || onlyRequests !== "all" || query.trim() !== "";

  return (
    <div className="space-y-6">
      <PageHeader
        title="Clients"
        subtitle="Tous les commerces, leur étape et leurs demandes."
        actions={
          <button type="button" onClick={() => exportCsv(filtered)} className={buttonClass("secondary", "sm")}>
            <Download className="size-4" />
            Exporter ({filtered.length})
          </button>
        }
      />

      <AdminPanel>
        {/* Onglets par étape */}
        <div className="border-b border-dash-line px-4 sm:px-5">
          <Tabs label="Filtrer par étape" value={status} onChange={resetting(setStatus)} items={statusTabs} />
        </div>

        {/* Barre d'outils */}
        <div className="flex flex-wrap items-center gap-2 px-4 py-3 sm:px-5">
          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-dash-muted" />
            <input
              type="search"
              value={query}
              onChange={(e) => resetting(setQuery)(e.target.value)}
              placeholder="Commerce, gérant, email, ville…"
              aria-label="Rechercher"
              className="h-8 w-full rounded-[8px] border border-dash-line bg-dash-card pr-2 pl-8 text-meta text-dash-fg placeholder:text-dash-faint focus:border-dash-accent focus:outline-none max-sm:text-base"
            />
          </div>
          <ToolSelect
            label="Métier"
            value={type}
            onChange={resetting(setType)}
            options={[
              { value: "all", label: "Tous les métiers" },
              ...types.map((t) => ({ value: t, label: BUSINESS_LABELS[t] })),
            ]}
          />
          <ToolSelect
            label="Demandes"
            value={onlyRequests}
            onChange={resetting(setOnlyRequests)}
            options={[
              { value: "all", label: "Toutes les demandes" },
              { value: "open", label: "Avec demandes à traiter" },
            ]}
          />
          <ToolSelect label="Trier" value={sort} onChange={resetting(setSort)} options={SORTS} />
          {filtersActive && (
            <button
              type="button"
              className={toolButtonClass}
              onClick={() => {
                setQuery("");
                setType("all");
                setOnlyRequests("all");
                setPage(1);
              }}
            >
              <X className="size-3.5" />
              Effacer
            </button>
          )}
        </div>

        {/* Actions sur la sélection */}
        {selected.size > 0 && (
          <div className="flex flex-wrap items-center gap-2 border-y border-dash-accent/20 bg-dash-accent/5 px-4 py-2 sm:px-5">
            <p className="mr-auto text-meta font-semibold text-dash-fg">
              {selected.size} {plural(selected.size, "client")} {plural(selected.size, "sélectionné")}
            </p>
            <button type="button" className={toolButtonClass} onClick={copyEmails}>
              <Copy className="size-3.5" />
              {copied ? "Copié !" : "Copier les emails"}
            </button>
            <a
              className={toolButtonClass}
              href={`mailto:?bcc=${encodeURIComponent(selectedRows.map((c) => c.email).join(","))}`}
            >
              <Mail className="size-3.5" />
              Écrire (Cci)
            </a>
            <button type="button" className={toolButtonClass} onClick={() => exportCsv(selectedRows)}>
              <Download className="size-3.5" />
              Exporter
            </button>
            <button type="button" className={toolButtonClass} onClick={() => setSelected(new Set())}>
              Annuler
            </button>
          </div>
        )}

        {filtered.length === 0 ? (
          <EmptyState
            className="border-t border-dash-line px-4 sm:px-5"
            title={clients.length === 0 ? "Aucun client pour l'instant." : "Aucun client ne correspond."}
            text={
              clients.length === 0
                ? "Dès qu'un commerçant crée son espace et remplit sa fiche, il apparaît ici."
                : "Change la recherche ou les filtres."
            }
          />
        ) : (
          <>
            {/* Ordinateur : tableau */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full min-w-[920px] text-left">
                <thead>
                  <tr className="border-y border-dash-line bg-dash-subtle text-meta text-dash-muted">
                    <th scope="col" className="w-10 py-2.5 pl-5">
                      <input
                        type="checkbox"
                        checked={allOnPageSelected}
                        onChange={togglePage}
                        aria-label="Sélectionner les clients de la page"
                        className="size-4 accent-[var(--dash-accent)]"
                      />
                    </th>
                    <th scope="col" className="py-2.5 pr-4 font-medium">
                      {sortHeader("Commerce", "name", "name")}
                    </th>
                    <th scope="col" className="py-2.5 pr-4 font-medium">
                      Contact
                    </th>
                    <th scope="col" className="py-2.5 pr-4 font-medium">
                      Étape
                    </th>
                    <th scope="col" className="py-2.5 pr-4 font-medium">
                      Contenu
                    </th>
                    <th scope="col" className="py-2.5 pr-4 font-medium">
                      {sortHeader("Demandes", "requests", "requests")}
                    </th>
                    <th scope="col" className="py-2.5 pr-4 font-medium">
                      Abonnement
                    </th>
                    <th scope="col" className="py-2.5 pr-4 font-medium">
                      {sortHeader("Inscrit le", "oldest", "recent")}
                    </th>
                    <th scope="col" className="w-20 py-2.5 pr-5">
                      <span className="sr-only">Actions</span>
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-dash-line text-ui">
                  {pageRows.map((c) => {
                    const meta = ADMIN_STATUS_META[c.status];
                    const isSelected = selected.has(c.id);
                    return (
                      <tr
                        key={c.id}
                        onClick={() => router.push(`/admin/clients/${c.id}`)}
                        className={cn(
                          "cursor-pointer transition-colors hover:bg-dash-subtle",
                          isSelected && "bg-dash-accent/5",
                        )}
                      >
                        <td className="py-3 pl-5" onClick={(e) => e.stopPropagation()}>
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() => toggle(c.id)}
                            aria-label={`Sélectionner ${c.businessName}`}
                            className="size-4 accent-[var(--dash-accent)]"
                          />
                        </td>
                        <td className="py-3 pr-4">
                          <div className="flex items-center gap-3">
                            <BusinessAvatar name={c.businessName} />
                            <div className="min-w-0">
                              <Link
                                href={`/admin/clients/${c.id}`}
                                onClick={(e) => e.stopPropagation()}
                                className="block truncate font-semibold text-dash-fg hover:underline"
                              >
                                {c.businessName}
                              </Link>
                              <p className="truncate text-meta text-dash-muted">
                                {BUSINESS_LABELS[c.businessType]} · {c.city}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="max-w-[220px] py-3 pr-4">
                          <p className="truncate text-dash-fg">{c.ownerName}</p>
                          <p className="truncate text-meta text-dash-muted">{c.email}</p>
                        </td>
                        <td className="py-3 pr-4">
                          <Badge tone={meta.tone} dot>
                            {meta.label}
                          </Badge>
                          <p className="mt-1 text-meta text-dash-faint">{c.updatedAgo}</p>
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
                            <span className="text-meta text-dash-faint">—</span>
                          )}
                        </td>
                        <td className="py-3 pr-4 text-dash-fg tabular-nums">
                          {c.price}
                          <span className="text-meta text-dash-muted"> /mois</span>
                        </td>
                        <td className="py-3 pr-4 text-meta whitespace-nowrap text-dash-muted">{c.createdAt}</td>
                        <td className="py-3 pr-5" onClick={(e) => e.stopPropagation()}>
                          <div className="flex items-center justify-end gap-1">
                            {c.siteUrl && (
                              <a
                                href={c.siteUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                aria-label={`Voir le site de ${c.businessName}`}
                                title="Voir le site"
                                className="flex size-7 items-center justify-center rounded-full border border-dash-line text-dash-muted hover:text-dash-fg"
                              >
                                <ArrowUpRight className="size-3.5" />
                              </a>
                            )}
                            <Link
                              href={`/admin/clients/${c.id}`}
                              aria-label={`Ouvrir la fiche de ${c.businessName}`}
                              className="flex size-7 items-center justify-center rounded-full border border-dash-line text-dash-muted hover:text-dash-fg"
                            >
                              <ChevronRight className="size-3.5" />
                            </Link>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile : cartes */}
            <ul className="divide-y divide-dash-line border-t border-dash-line md:hidden">
              {pageRows.map((c) => {
                const meta = ADMIN_STATUS_META[c.status];
                return (
                  <li key={c.id}>
                    <Link href={`/admin/clients/${c.id}`} className="flex items-center gap-3 px-4 py-3">
                      <BusinessAvatar name={c.businessName} />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <p className="truncate text-ui font-semibold text-dash-fg">{c.businessName}</p>
                          <Badge tone={meta.tone} dot>
                            {meta.label}
                          </Badge>
                        </div>
                        <p className="mt-0.5 truncate text-meta text-dash-muted">
                          {c.ownerName} · {c.city}
                          {c.openRequests > 0 && (
                            <span className="font-semibold text-dash-warn-fg"> · {c.openRequests} à traiter</span>
                          )}
                        </p>
                      </div>
                      <ChevronRight className="size-4 shrink-0 text-dash-muted" />
                    </Link>
                  </li>
                );
              })}
            </ul>

            <Pagination
              page={page}
              pageSize={pageSize}
              total={filtered.length}
              onPage={setPage}
              onPageSize={resetting(setPageSize)}
            />
          </>
        )}
      </AdminPanel>

      {pendingSignups.length > 0 && (
        <AdminPanel
          title="Inscriptions non terminées"
          subtitle="Compte créé, mais la fiche commerce (page Bienvenue) n'est pas remplie. À relancer."
        >
          <ul className="divide-y divide-dash-line">
            {pendingSignups.map((s) => (
              <li key={s.id} className="flex flex-wrap items-center gap-3 px-4 py-3 sm:px-5">
                <BusinessAvatar name={s.name || s.email} />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-ui font-semibold text-dash-fg">{s.name || "Sans nom"}</p>
                  <p className="truncate text-meta text-dash-muted">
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
        </AdminPanel>
      )}
    </div>
  );
}
