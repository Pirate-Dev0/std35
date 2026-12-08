"use client";

import { Fragment, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Check, ChevronDown, Download, Play, Search, X } from "lucide-react";
import type { ModificationCategory, ModificationStatus } from "@/lib/dashboard/types";
import { cn } from "@/lib/utils";
import { plural } from "@/components/dashboard/format";
import { MODIFICATION_CATEGORY_META, MODIFICATION_STATUS_META } from "@/components/dashboard/status-meta";
import { Badge, buttonClass, EmptyState, FieldLabel, Notice, PageHeader, textareaClass } from "@/components/dashboard/ui";
import { AdminPanel, BusinessAvatar, downloadCsv, Pagination, Tabs, toolButtonClass, ToolSelect } from "./admin-ui";

export interface AdminRequestItem {
  id: string;
  clientId: string;
  businessName: string;
  city: string;
  category: ModificationCategory;
  title: string;
  details: string;
  status: ModificationStatus;
  isPreviewRevision: boolean;
  adminNote: string;
  createdAt: string;
  createdAtIso: string;
  age: string;
  late: boolean;
  completedAt: string;
  turnaround: string;
}

type View = "open" | "pending" | "in_progress" | "done" | "all";

async function patchRequest(id: string, body: { status: ModificationStatus; adminNote?: string }) {
  try {
    const response = await fetch(`/api/admin/modifications/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const data = (await response.json().catch(() => null)) as { ok?: boolean; error?: string } | null;
    if (!response.ok || !data?.ok) return data?.error ?? "Enregistrement impossible. Réessaie.";
    return null;
  } catch {
    return "Pas de connexion internet. Réessaie.";
  }
}

const normalize = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "");

/** File de toutes les demandes de modification : à traiter d'abord, les plus anciennes en haut. */
export function RequestsView({ requests }: { requests: AdminRequestItem[] }) {
  const [view, setView] = useState<View>("open");
  const [query, setQuery] = useState("");
  const [client, setClient] = useState("all");
  const [category, setCategory] = useState<ModificationCategory | "all">("all");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  const [openId, setOpenId] = useState<string | null>(null);

  const counts = useMemo(() => {
    const c = { open: 0, pending: 0, in_progress: 0, done: 0, all: requests.length };
    for (const r of requests) {
      c[r.status] += 1;
      if (r.status !== "done") c.open += 1;
    }
    return c;
  }, [requests]);

  const clients = useMemo(() => {
    const map = new Map<string, string>();
    for (const r of requests) map.set(r.clientId, r.businessName);
    return Array.from(map, ([value, label]) => ({ value, label })).sort((a, b) => a.label.localeCompare(b.label, "fr"));
  }, [requests]);

  const categories = useMemo(() => Array.from(new Set(requests.map((r) => r.category))), [requests]);

  const filtered = useMemo(() => {
    const q = normalize(query.trim());
    const rows = requests.filter(
      (r) =>
        (view === "all" || (view === "open" ? r.status !== "done" : r.status === view)) &&
        (client === "all" || r.clientId === client) &&
        (category === "all" || r.category === category) &&
        (!q || normalize(`${r.title} ${r.details} ${r.businessName}`).includes(q)),
    );
    // À traiter : la plus ancienne d'abord. Faites / toutes : la plus récente d'abord.
    const oldestFirst = view === "open" || view === "pending" || view === "in_progress";
    return rows.sort((a, b) =>
      oldestFirst ? a.createdAtIso.localeCompare(b.createdAtIso) : b.createdAtIso.localeCompare(a.createdAtIso),
    );
  }, [requests, view, client, category, query]);

  const pageRows = filtered.slice((page - 1) * pageSize, page * pageSize);
  const late = requests.filter((r) => r.late).length;

  const resetPage = <T,>(set: (v: T) => void) => (v: T) => {
    set(v);
    setPage(1);
  };

  function exportCsv() {
    downloadCsv(`demandes-std35-${new Date().toISOString().slice(0, 10)}.csv`, [
      ["Reçue le", "Commerce", "Catégorie", "Demande", "Détails", "État", "Faite le", "Délai", "Note au client"],
      ...filtered.map((r) => [
        r.createdAt,
        r.businessName,
        MODIFICATION_CATEGORY_META[r.category]?.label ?? r.category,
        r.title,
        r.details,
        MODIFICATION_STATUS_META[r.status].label,
        r.completedAt,
        r.turnaround,
        r.adminNote,
      ]),
    ]);
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Demandes"
        subtitle={
          counts.open === 0 ? (
            "Tout est à jour."
          ) : (
            <>
              <strong className="font-semibold text-dash-fg">
                {counts.open} {plural(counts.open, "demande")} à traiter
              </strong>
              {late > 0 && <span className="text-dash-danger-fg"> · {late} en attente depuis plus de 2 jours</span>}
            </>
          )
        }
        actions={
          <button type="button" onClick={exportCsv} className={buttonClass("secondary", "sm")}>
            <Download className="size-4" />
            Exporter ({filtered.length})
          </button>
        }
      />

      <AdminPanel>
        <div className="border-b border-dash-line px-4 sm:px-5">
          <Tabs
            label="Filtrer par état"
            value={view}
            onChange={resetPage(setView)}
            items={[
              { value: "open", label: "À traiter", count: counts.open },
              { value: "pending", label: "Nouvelles", count: counts.pending },
              { value: "in_progress", label: "En cours", count: counts.in_progress },
              { value: "done", label: "Faites", count: counts.done },
              { value: "all", label: "Toutes", count: counts.all },
            ]}
          />
        </div>

        <div className="flex flex-wrap items-center gap-2 px-4 py-3 sm:px-5">
          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-dash-muted" />
            <input
              type="search"
              value={query}
              onChange={(e) => resetPage(setQuery)(e.target.value)}
              placeholder="Titre, détail, commerce…"
              aria-label="Rechercher une demande"
              className="h-8 w-full rounded-[8px] border border-dash-line bg-dash-card pr-2 pl-8 text-meta text-dash-fg placeholder:text-dash-faint focus:border-dash-accent focus:outline-none max-sm:text-base"
            />
          </div>
          <ToolSelect
            label="Client"
            value={client}
            onChange={resetPage(setClient)}
            options={[{ value: "all", label: "Tous les clients" }, ...clients]}
          />
          <ToolSelect
            label="Catégorie"
            value={category}
            onChange={resetPage(setCategory)}
            options={[
              { value: "all", label: "Toutes les catégories" },
              ...categories.map((c) => ({ value: c, label: MODIFICATION_CATEGORY_META[c]?.label ?? c })),
            ]}
          />
          {(query || client !== "all" || category !== "all") && (
            <button
              type="button"
              className={toolButtonClass}
              onClick={() => {
                setQuery("");
                setClient("all");
                setCategory("all");
                setPage(1);
              }}
            >
              <X className="size-3.5" />
              Effacer
            </button>
          )}
        </div>

        {filtered.length === 0 ? (
          <EmptyState
            className="border-t border-dash-line px-4 sm:px-5"
            title={view === "open" && requests.length > 0 ? "Rien à traiter. Bravo." : "Aucune demande ici."}
            text="Les demandes envoyées par les clients depuis leur espace arrivent dans cette file."
          />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left md:min-w-[860px]">
                <thead className="max-md:sr-only">
                  <tr className="border-y border-dash-line bg-dash-subtle text-meta text-dash-muted">
                    <th scope="col" className="py-2.5 pr-4 pl-5 font-medium">
                      Demande
                    </th>
                    <th scope="col" className="py-2.5 pr-4 font-medium">
                      Commerce
                    </th>
                    <th scope="col" className="py-2.5 pr-4 font-medium">
                      Catégorie
                    </th>
                    <th scope="col" className="py-2.5 pr-4 font-medium">
                      Reçue
                    </th>
                    <th scope="col" className="py-2.5 pr-4 font-medium">
                      État
                    </th>
                    <th scope="col" className="w-10 py-2.5 pr-5">
                      <span className="sr-only">Détails</span>
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-dash-line text-ui">
                  {pageRows.map((r) => {
                    const meta = MODIFICATION_STATUS_META[r.status];
                    const expanded = openId === r.id;
                    return (
                      <Fragment key={r.id}>
                        <tr
                          onClick={() => setOpenId(expanded ? null : r.id)}
                          className={cn(
                            "cursor-pointer align-top transition-colors hover:bg-dash-subtle max-md:flex max-md:flex-wrap max-md:gap-x-3 max-md:px-4 max-md:py-3",
                            expanded && "bg-dash-subtle",
                          )}
                        >
                          <td className="py-3 pr-4 pl-5 max-md:w-full max-md:p-0">
                            <p className="font-semibold text-dash-fg">{r.title}</p>
                            <p className="line-clamp-1 max-w-[420px] text-meta text-dash-muted">{r.details}</p>
                          </td>
                          <td className="py-3 pr-4 max-md:p-0">
                            <div className="flex items-center gap-2.5">
                              <BusinessAvatar name={r.businessName} className="size-7 max-md:hidden" />
                              <span className="truncate text-dash-fg max-md:text-meta max-md:text-dash-muted">
                                {r.businessName}
                              </span>
                            </div>
                          </td>
                          <td className="py-3 pr-4 text-meta text-dash-muted max-md:hidden">
                            {MODIFICATION_CATEGORY_META[r.category]?.label ?? r.category}
                            {r.isPreviewRevision && <span className="block text-dash-faint">hors quota</span>}
                          </td>
                          <td className="py-3 pr-4 text-meta whitespace-nowrap max-md:p-0">
                            <span className={cn(r.late ? "font-semibold text-dash-danger-fg" : "text-dash-muted")}>
                              {r.age}
                            </span>
                            {r.status === "done" && r.turnaround && (
                              <span className="block text-dash-faint max-md:hidden">faite en {r.turnaround}</span>
                            )}
                          </td>
                          <td className="py-3 pr-4 max-md:ml-auto max-md:p-0">
                            <Badge tone={meta.tone} dot>
                              {meta.label}
                            </Badge>
                          </td>
                          <td className="py-3 pr-5 text-dash-muted max-md:hidden">
                            <ChevronDown className={cn("size-4 transition-transform", expanded && "rotate-180")} />
                          </td>
                        </tr>
                        {expanded && (
                          <tr className="bg-dash-subtle max-md:block">
                            <td colSpan={6} className="px-5 pt-1 pb-5 max-md:block max-md:px-4">
                              <RequestDetail request={r} onDone={() => setOpenId(null)} />
                            </td>
                          </tr>
                        )}
                      </Fragment>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <Pagination
              page={page}
              pageSize={pageSize}
              total={filtered.length}
              onPage={setPage}
              onPageSize={(s) => {
                setPageSize(s);
                setPage(1);
              }}
            />
          </>
        )}
      </AdminPanel>
    </div>
  );
}

/** Détail déplié : texte complet, note pour le client, prise en charge / marquer faite. */
function RequestDetail({ request: r, onDone }: { request: AdminRequestItem; onDone: () => void }) {
  const router = useRouter();
  const [note, setNote] = useState(r.adminNote);
  const [saving, setSaving] = useState<ModificationStatus | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function move(status: ModificationStatus) {
    setSaving(status);
    setError(null);
    const err = await patchRequest(r.id, { status, adminNote: note });
    setSaving(null);
    if (err) {
      setError(err);
      return;
    }
    if (status === "done") onDone();
    router.refresh();
  }

  return (
    <div className="grid gap-4 rounded-[12px] border border-dash-line bg-dash-card p-4 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
      <div className="min-w-0">
        <p className="text-meta text-dash-muted">
          Reçue le {r.createdAt}
          {r.completedAt && ` · faite le ${r.completedAt}`}
          {r.turnaround && ` (${r.turnaround})`}
        </p>
        <p className="mt-2 text-ui whitespace-pre-wrap text-dash-fg">{r.details}</p>
        <Link
          href={`/admin/clients/${r.clientId}#demandes`}
          className="mt-3 inline-flex text-meta font-semibold text-dash-accent-fg hover:underline"
        >
          Fiche de {r.businessName} →
        </Link>
      </div>
      <div className="min-w-0">
        <FieldLabel htmlFor={`note-${r.id}`}>Note pour le client (facultatif)</FieldLabel>
        <textarea
          id={`note-${r.id}`}
          rows={2}
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Ex. Photo du burger remplacée en haut de la page."
          className={textareaClass}
        />
        {error && (
          <div className="mt-3">
            <Notice tone="danger">{error}</Notice>
          </div>
        )}
        <div className="mt-3 flex flex-wrap gap-2">
          {r.status === "pending" && (
            <button
              type="button"
              onClick={() => move("in_progress")}
              disabled={saving !== null}
              className={buttonClass("secondary", "sm")}
            >
              <Play className="size-3.5" />
              {saving === "in_progress" ? "…" : "Prendre en charge"}
            </button>
          )}
          {r.status !== "done" ? (
            <button
              type="button"
              onClick={() => move("done")}
              disabled={saving !== null}
              className={buttonClass("primary", "sm")}
            >
              <Check className="size-3.5" />
              {saving === "done" ? "…" : "Marquer faite"}
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={() => move("done")}
                disabled={saving !== null || note === r.adminNote}
                className={buttonClass("secondary", "sm")}
              >
                {saving === "done" ? "…" : "Enregistrer la note"}
              </button>
              <button
                type="button"
                onClick={() => move("in_progress")}
                disabled={saving !== null}
                className={buttonClass("ghost", "sm")}
              >
                Rouvrir
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
