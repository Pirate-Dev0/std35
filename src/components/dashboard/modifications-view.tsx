"use client";

import { useState } from "react";
import Link from "next/link";
import { Paperclip, Plus } from "lucide-react";
import { DAILY_MODIFICATION_LIMIT } from "@/lib/dashboard/constants";
import { useDashboard } from "@/lib/dashboard/store";
import { cn } from "@/lib/utils";
import type { ModificationStatus } from "@/lib/dashboard/types";
import { plural } from "./format";
import { useOverlays } from "./overlays";
import { MODIFICATION_CATEGORY_META, MODIFICATION_STATUS_META } from "./status-meta";
import { Badge, buttonClass, EmptyState, PageHeader, Segmented, SectionTitle } from "./ui";

type Filter = "all" | "open" | "done";

const FILTER_STATUSES: Record<Filter, ModificationStatus[]> = {
  all: ["pending", "in_progress", "done"],
  open: ["pending", "in_progress"],
  done: ["done"],
};

const inlineLink = "font-medium text-dash-fg underline decoration-dash-line-strong underline-offset-4 hover:decoration-current";

export function ModificationsView() {
  const { state, quotaRemainingToday } = useDashboard();
  const { openModificationModal } = useOverlays();
  const [filter, setFilter] = useState<Filter>("all");

  const isPreviewStage = state.client.siteStatus === "preview_ready";
  const previewRevisionsLeft = Math.max(0, state.client.previewRevisionsMax - state.client.previewRevisionsUsed);
  const openCount = state.modifications.filter((m) => m.status !== "done").length;
  const doneCount = state.modifications.length - openCount;
  const filtered = state.modifications.filter((m) => FILTER_STATUSES[filter].includes(m.status));

  return (
    <div className="space-y-8">
      <PageHeader
        title="Modifications"
        subtitle="Pour changer le design ou le code de votre site : mise en page, couleurs, police, une section à ajouter ou à retirer."
        actions={
          <button
            type="button"
            onClick={() => openModificationModal()}
            className={cn(buttonClass("primary"), "w-full sm:w-auto")}
          >
            <Plus className="size-4" />
            Nouvelle demande
          </button>
        }
      />

      {/* Quota du jour : une jauge de 3 crans plutôt qu'un paragraphe */}
      <div className="flex flex-col gap-4 rounded-[12px] border border-dash-line bg-dash-card p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
        <div className="flex items-center gap-4">
          <div className="flex shrink-0 gap-1" aria-hidden>
            {Array.from({ length: DAILY_MODIFICATION_LIMIT }, (_, i) => (
              <span
                key={i}
                className={cn("h-9 w-2 rounded-full", i < quotaRemainingToday ? "bg-dash-accent" : "bg-dash-line")}
              />
            ))}
          </div>
          <div>
            <p className="text-body font-semibold text-dash-fg">
              {quotaRemainingToday > 0
                ? `${quotaRemainingToday} ${plural(quotaRemainingToday, "demande disponible", "demandes disponibles")} aujourd'hui`
                : "Demandes du jour toutes envoyées"}
            </p>
            <p className="text-ui text-dash-muted">
              {quotaRemainingToday > 0 ? `Sur ${DAILY_MODIFICATION_LIMIT}, remises à zéro à minuit.` : "De nouveau possible demain."}
              {isPreviewStage &&
                ` Pendant l'aperçu : ${previewRevisionsLeft} ${plural(previewRevisionsLeft, "retouche")} en plus.`}
            </p>
          </div>
        </div>
        <p className="max-w-[340px] text-meta text-dash-muted">
          Votre{" "}
          <Link href="/dashboard/menu" className={inlineLink}>
            carte
          </Link>
          , vos{" "}
          <Link href="/dashboard/horaires" className={inlineLink}>
            horaires
          </Link>{" "}
          et vos{" "}
          <Link href="/dashboard/infos" className={inlineLink}>
            infos
          </Link>{" "}
          se changent sans demande, sans limite.
        </p>
      </div>

      <section>
        <div className="flex flex-col gap-3 border-b border-dash-line pb-3 sm:flex-row sm:items-center sm:justify-between">
          <SectionTitle>Historique</SectionTitle>
          <Segmented
            ariaLabel="Filtrer les demandes"
            value={filter}
            onChange={setFilter}
            options={[
              { value: "all", label: `Toutes (${state.modifications.length})` },
              { value: "open", label: `En cours (${openCount})` },
              { value: "done", label: `En ligne (${doneCount})` },
            ]}
          />
        </div>

        {filtered.length === 0 && (
          <EmptyState
            title={
              state.modifications.length === 0
                ? "Aucune demande pour l'instant."
                : filter === "open"
                  ? "Aucune demande en cours."
                  : "Aucune demande en ligne pour l'instant."
            }
            text={
              state.modifications.length === 0
                ? "Une section à déplacer, une couleur à changer ? Envoyez votre première demande : elle est en ligne en 15 minutes en moyenne."
                : "Tout est à jour de notre côté."
            }
            action={
              state.modifications.length === 0 ? (
                <button type="button" onClick={() => openModificationModal()} className={buttonClass("primary", "sm")}>
                  Nouvelle demande
                </button>
              ) : null
            }
          />
        )}

        <ol className="divide-y divide-dash-line">
          {filtered.map((item) => {
            const catMeta = MODIFICATION_CATEGORY_META[item.category];
            const statusMeta = MODIFICATION_STATUS_META[item.status];
            return (
              <li key={item.id} className="grid grid-cols-1 gap-2 py-5 sm:grid-cols-[128px_minmax(0,1fr)] sm:gap-6">
                <div className="text-meta text-dash-muted">
                  <p className="tabular-nums">{item.createdAt}</p>
                  <p className="mt-0.5">
                    {catMeta.label}
                    {!item.countsTowardQuota && " · hors quota"}
                  </p>
                </div>
                <div className="min-w-0 max-w-[68ch]">
                  <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-1.5">
                    <h3 className="text-body font-semibold text-dash-fg">{item.title}</h3>
                    <Badge tone={statusMeta.tone} dot>
                      {statusMeta.label}
                      {item.turnaroundMinutes !== null && ` en ${item.turnaroundMinutes} min`}
                    </Badge>
                  </div>
                  <p className="mt-1 text-ui text-dash-fg-2">{item.details}</p>

                  {item.attachments.length > 0 && (
                    <p className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-meta text-dash-muted">
                      {item.attachments.map((file) => (
                        <span key={file} className="inline-flex items-center gap-1">
                          <Paperclip className="size-3" />
                          {file}
                        </span>
                      ))}
                    </p>
                  )}

                  {item.adminNote && (
                    <p className="mt-3 rounded-[8px] bg-dash-subtle px-3 py-2 text-ui text-dash-fg-2">
                      <span className="font-semibold text-dash-fg">STD35 :</span> {item.adminNote}
                    </p>
                  )}
                </div>
              </li>
            );
          })}
        </ol>
      </section>
    </div>
  );
}
