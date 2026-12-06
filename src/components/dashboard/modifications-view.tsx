"use client";

import { useState } from "react";
import { Paperclip, Plus } from "lucide-react";
import { DAILY_MODIFICATION_LIMIT } from "@/lib/dashboard/constants";
import { useDashboard } from "@/lib/dashboard/store";
import { cn } from "@/lib/utils";
import type { ModificationStatus } from "@/lib/dashboard/types";
import { useOverlays } from "./overlays";
import { MODIFICATION_CATEGORY_META, MODIFICATION_STATUS_META } from "./status-meta";
import { buttonClass, EmptyState, PageHeader, Section, Segmented, Status } from "./ui";

type Filter = "all" | "open" | "done";

const FILTER_STATUSES: Record<Filter, ModificationStatus[]> = {
  all: ["pending", "in_progress", "done"],
  open: ["pending", "in_progress"],
  done: ["done"],
};

export function ModificationsView() {
  const { state, quotaUsedToday, quotaRemainingToday } = useDashboard();
  const { openModificationModal } = useOverlays();
  const [filter, setFilter] = useState<Filter>("all");

  const isPreviewStage = state.client.siteStatus === "preview_ready";
  const previewRevisionsLeft = Math.max(
    0,
    state.client.previewRevisionsMax - state.client.previewRevisionsUsed
  );
  const openCount = state.modifications.filter((m) => m.status !== "done").length;
  const filtered = state.modifications.filter((m) => FILTER_STATUSES[filter].includes(m.status));

  return (
    <div className="space-y-12">
      <PageHeader
        title="Modifications"
        subtitle={`${DAILY_MODIFICATION_LIMIT} demandes comprises chaque jour. Le compteur repart à zéro à minuit.`}
        actions={
          <button type="button" onClick={() => openModificationModal()} className={cn(buttonClass("primary"), "h-12 w-full sm:h-10 sm:w-auto")}>
            <Plus className="size-4" />
            Nouvelle demande
          </button>
        }
      />

      <Section title="Aujourd'hui">
        <p className="text-[15px] text-dash-fg">
          {quotaRemainingToday > 0 ? (
            <>
              Il vous reste{" "}
              <strong>
                {quotaRemainingToday} demande{quotaRemainingToday > 1 ? "s" : ""} sur {DAILY_MODIFICATION_LIMIT}
              </strong>{" "}
              aujourd&apos;hui.
            </>
          ) : (
            <>
              Vos {quotaUsedToday} demandes du jour sont envoyées. Le compteur repart à zéro à minuit.
            </>
          )}
          {isPreviewStage && (
            <>
              {" "}
              Pendant l&apos;aperçu, {previewRevisionsLeft} retouche{previewRevisionsLeft > 1 ? "s" : ""} sur{" "}
              {state.client.previewRevisionsMax} reste{previewRevisionsLeft > 1 ? "nt" : ""} en plus.
            </>
          )}
        </p>
        <p className="mt-2 max-w-[640px] text-[15px] leading-relaxed text-dash-muted">
          Une demande sert à changer le design ou le code de votre site : mise en page, couleurs, police, une
          section à ajouter ou à retirer. Votre carte, vos horaires, vos photos et vos coordonnées, vous les
          changez vous-même, sans limite. Hors forfait : refonte complète, création de logo.
        </p>
      </Section>

      <section>
        <div className="flex flex-col justify-between gap-4 border-b-2 border-dash-fg pb-2 sm:flex-row sm:items-end">
          <h2 className="font-wide text-[20px] font-bold text-dash-fg">Historique</h2>
          <Segmented
            className="justify-center gap-3 sm:justify-start"
            itemClassName="px-5"
            ariaLabel="Filtrer les demandes"
            value={filter}
            onChange={setFilter}
            options={[
              { value: "all", label: `Toutes (${state.modifications.length})` },
              { value: "open", label: `En cours (${openCount})` },
              { value: "done", label: "En ligne" },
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
                ? "Un prix à changer, une photo à ajouter ? Envoyez votre première demande : elle est en ligne en 15 minutes en moyenne."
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
              <li key={item.id} className="grid grid-cols-1 gap-2 py-6 sm:grid-cols-[136px_1fr] sm:gap-6">
                <div className="text-[13px] text-dash-muted">
                  <p>{item.createdAt}</p>
                  <p className="mt-1">
                    {catMeta.label}
                    {!item.countsTowardQuota && " · hors quota"}
                  </p>
                </div>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-2">
                    <h3 className="text-[15px] font-semibold text-dash-fg">{item.title}</h3>
                    <Status tone={statusMeta.tone}>
                      {statusMeta.label}
                      {item.turnaroundMinutes !== null && ` en ${item.turnaroundMinutes} min`}
                    </Status>
                  </div>
                  <p className="mt-2 text-[15px] leading-relaxed text-dash-fg-2">{item.details}</p>

                  {item.attachments.length > 0 && (
                    <p className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px] text-dash-muted">
                      {item.attachments.map((file) => (
                        <span key={file} className="inline-flex items-center gap-1">
                          <Paperclip className="size-3" />
                          {file}
                        </span>
                      ))}
                    </p>
                  )}

                  {item.adminNote && (
                    <p className="mt-4 text-[15px] leading-relaxed text-dash-fg-2">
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
