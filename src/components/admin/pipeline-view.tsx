"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, ArrowUpRight, Clock3, GripVertical } from "lucide-react";
import { BUSINESS_LABELS } from "@/lib/dashboard/constants";
import type { BusinessType } from "@/lib/dashboard/types";
import type { AdminSiteStatus } from "@/lib/admin/server";
import { cn } from "@/lib/utils";
import { plural } from "@/components/dashboard/format";
import { Badge, buttonClass, PageHeader, TONE_DOT } from "@/components/dashboard/ui";
import { BusinessAvatar } from "./admin-ui";
import { ADMIN_STATUS_META } from "./status";

export interface PipelineClient {
  id: string;
  businessName: string;
  businessType: BusinessType;
  city: string;
  status: AdminSiteStatus;
  since: string;
  stale: boolean;
  contentSent: boolean;
  openRequests: number;
  revisions: string;
  siteUrl: string;
}

/** Les 4 étapes du parcours, dans l'ordre. Les clients suspendus ou « contrat validé » sont listés à part. */
const COLUMNS: { status: AdminSiteStatus; hint: string; next?: AdminSiteStatus }[] = [
  { status: "content_pending", hint: "Le client remplit sa fiche.", next: "building" },
  { status: "building", hint: "On crée le site.", next: "preview_ready" },
  { status: "preview_ready", hint: "Le client vérifie l'aperçu.", next: "live" },
  { status: "live", hint: "Visible par ses clients." },
];

/** Étapes qui envoient un email au client : on demande confirmation avant. */
const NOTIFIES: AdminSiteStatus[] = ["preview_ready", "live"];

export function PipelineView({ clients }: { clients: PipelineClient[] }) {
  const router = useRouter();
  const [dragId, setDragId] = useState<string | null>(null);
  const [overColumn, setOverColumn] = useState<AdminSiteStatus | null>(null);
  const [confirm, setConfirm] = useState<{ id: string; to: AdminSiteStatus } | null>(null);
  const [saving, setSaving] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  // Déplacement affiché tout de suite, avant la réponse du serveur.
  const [moved, setMoved] = useState<Record<string, AdminSiteStatus>>({});

  const statusOf = (c: PipelineClient) => moved[c.id] ?? c.status;
  const others = clients.filter((c) => !COLUMNS.some((col) => col.status === statusOf(c)));

  function requestMove(client: PipelineClient, to: AdminSiteStatus) {
    if (statusOf(client) === to) return;
    if (NOTIFIES.includes(to)) setConfirm({ id: client.id, to });
    else void move(client.id, to);
  }

  async function move(id: string, to: AdminSiteStatus) {
    setConfirm(null);
    setSaving(id);
    setErrors((e) => ({ ...e, [id]: "" }));
    setMoved((m) => ({ ...m, [id]: to }));
    let error: string | null = null;
    try {
      const response = await fetch(`/api/admin/clients/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ siteStatus: to }),
      });
      const data = (await response.json().catch(() => null)) as { ok?: boolean; error?: string } | null;
      if (!response.ok || !data?.ok) error = data?.error ?? "Changement impossible. Réessaie.";
    } catch {
      error = "Pas de connexion internet. Réessaie.";
    }
    setSaving(null);
    if (error) {
      // Retour à la colonne d'origine, avec la raison (ex. adresse de l'aperçu manquante).
      setMoved((m) => {
        const next = { ...m };
        delete next[id];
        return next;
      });
      setErrors((e) => ({ ...e, [id]: error }));
      return;
    }
    router.refresh();
  }

  const card = (c: PipelineClient, next?: AdminSiteStatus) => {
    const pendingConfirm = confirm?.id === c.id ? confirm : null;
    const error = errors[c.id];
    return (
      <li
        key={c.id}
        draggable
        onDragStart={(e) => {
          setDragId(c.id);
          e.dataTransfer.effectAllowed = "move";
          e.dataTransfer.setData("text/plain", c.id);
        }}
        onDragEnd={() => {
          setDragId(null);
          setOverColumn(null);
        }}
        className={cn(
          "group rounded-[12px] border border-dash-line bg-dash-card p-3 transition-shadow hover:shadow-[0_2px_10px_rgba(20,20,20,0.06)]",
          dragId === c.id && "opacity-50",
          saving === c.id && "animate-pulse",
        )}
      >
        <div className="flex items-start gap-2.5">
          <BusinessAvatar name={c.businessName} />
          <div className="min-w-0 flex-1">
            <Link
              href={`/admin/clients/${c.id}`}
              className="block truncate text-ui font-semibold text-dash-fg hover:underline"
            >
              {c.businessName}
            </Link>
            <p className="truncate text-meta text-dash-muted">
              {BUSINESS_LABELS[c.businessType]} · {c.city}
            </p>
          </div>
          <GripVertical
            aria-hidden
            className="size-4 shrink-0 cursor-grab text-dash-faint opacity-0 transition-opacity group-hover:opacity-100 max-lg:hidden"
          />
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-1.5">
          <span
            className={cn(
              "inline-flex items-center gap-1 text-meta",
              c.stale ? "font-semibold text-dash-danger-fg" : "text-dash-muted",
            )}
            title={c.stale ? "Rien n'a bougé depuis plus de 7 jours" : undefined}
          >
            <Clock3 className="size-3" />
            {c.since}
          </span>
          {statusOf(c) === "content_pending" && (
            <Badge tone={c.contentSent ? "ok" : "neutral"}>{c.contentSent ? "Contenu reçu" : "Contenu à venir"}</Badge>
          )}
          {statusOf(c) === "preview_ready" && <Badge>Retouches {c.revisions}</Badge>}
          {c.openRequests > 0 && (
            <Badge tone="warn">
              {c.openRequests} {plural(c.openRequests, "demande")}
            </Badge>
          )}
        </div>

        {error && <p className="mt-2 text-meta font-medium text-dash-danger-fg">{error}</p>}

        {pendingConfirm ? (
          <div className="mt-3 rounded-[8px] bg-dash-subtle p-2.5">
            <p className="text-meta text-dash-fg">
              Passer à « {ADMIN_STATUS_META[pendingConfirm.to].label} » ? Le client est prévenu par email.
            </p>
            <div className="mt-2 flex gap-2">
              <button
                type="button"
                onClick={() => void move(c.id, pendingConfirm.to)}
                className={buttonClass("primary", "sm")}
              >
                Confirmer
              </button>
              <button type="button" onClick={() => setConfirm(null)} className={buttonClass("secondary", "sm")}>
                Annuler
              </button>
            </div>
          </div>
        ) : (
          <div className="mt-3 flex items-center justify-between gap-2 border-t border-dash-line pt-2.5">
            {c.siteUrl ? (
              <a
                href={c.siteUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-meta font-medium text-dash-muted hover:text-dash-fg"
              >
                {statusOf(c) === "live" ? "Voir le site" : "Aperçu"}
                <ArrowUpRight className="size-3" />
              </a>
            ) : (
              <span className="truncate text-meta text-dash-faint">Pas d&apos;adresse</span>
            )}
            {next && (
              <button
                type="button"
                onClick={() => requestMove(c, next)}
                disabled={saving === c.id}
                className="inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-1 text-meta font-semibold whitespace-nowrap text-dash-accent-fg transition-colors hover:bg-dash-accent/10 disabled:opacity-40"
              >
                {ADMIN_STATUS_META[next].label}
                <ArrowRight className="size-3" />
              </button>
            )}
          </div>
        )}
      </li>
    );
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Suivi des sites"
        subtitle="Fais glisser une carte (ou utilise la flèche) pour changer l'étape. « Aperçu prêt » et « En ligne » préviennent le client."
      />

      <div className="-mx-4 overflow-x-auto px-4 pb-2 sm:-mx-6 sm:px-6 lg:mx-0 lg:px-0">
        <div className="grid min-w-[1040px] grid-cols-4 gap-3">
          {COLUMNS.map((col) => {
            const items = clients.filter((c) => statusOf(c) === col.status);
            const meta = ADMIN_STATUS_META[col.status];
            const isOver = overColumn === col.status && dragId !== null;
            return (
              <section
                key={col.status}
                aria-label={meta.label}
                onDragOver={(e) => {
                  e.preventDefault();
                  e.dataTransfer.dropEffect = "move";
                  setOverColumn(col.status);
                }}
                onDragLeave={(e) => {
                  if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setOverColumn(null);
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  const id = e.dataTransfer.getData("text/plain");
                  const client = clients.find((c) => c.id === id);
                  setOverColumn(null);
                  setDragId(null);
                  if (client) requestMove(client, col.status);
                }}
                className={cn(
                  "flex min-h-[420px] flex-col rounded-[14px] border bg-dash-hover/50 p-2 transition-colors",
                  isOver ? "border-dash-accent bg-dash-accent/5" : "border-dash-line",
                )}
              >
                <header className="px-1.5 pt-1 pb-3">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="flex items-center gap-2 text-ui font-semibold text-dash-fg">
                      <span className={cn("size-2 rounded-full", TONE_DOT[meta.tone])} />
                      {meta.label}
                    </h2>
                    <span className="rounded-full bg-dash-card px-2 text-meta font-semibold text-dash-muted tabular-nums ring-1 ring-dash-line">
                      {items.length}
                    </span>
                  </div>
                  <p className="mt-0.5 text-meta text-dash-muted">{col.hint}</p>
                </header>
                {items.length === 0 ? (
                  <p className="m-1 rounded-[10px] border border-dashed border-dash-line p-4 text-center text-meta text-dash-faint">
                    Aucun client
                  </p>
                ) : (
                  <ul className="space-y-2">{items.map((c) => card(c, col.next))}</ul>
                )}
              </section>
            );
          })}
        </div>
      </div>

      {others.length > 0 && (
        <section className="rounded-[14px] border border-dash-line bg-dash-card p-4 sm:p-5">
          <h2 className="text-body font-semibold text-dash-fg">Hors parcours</h2>
          <p className="text-meta text-dash-muted">Sites suspendus ou contrat validé sans contenu demandé.</p>
          <ul className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
            {others.map((c) => (
              <li key={c.id}>
                <Link
                  href={`/admin/clients/${c.id}`}
                  className="flex items-center gap-2.5 rounded-[10px] border border-dash-line p-2.5 hover:bg-dash-subtle"
                >
                  <BusinessAvatar name={c.businessName} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-ui font-semibold text-dash-fg">{c.businessName}</span>
                    <span className="block truncate text-meta text-dash-muted">{c.city}</span>
                  </span>
                  <Badge tone={ADMIN_STATUS_META[statusOf(c)].tone} dot>
                    {ADMIN_STATUS_META[statusOf(c)].label}
                  </Badge>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
