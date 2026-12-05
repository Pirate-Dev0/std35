"use client";

import { useState } from "react";
import { Check, Clock, Inbox, Paperclip, Plus, Sparkles } from "lucide-react";
import { NEXT_QUOTA_RESET_LABEL } from "@/lib/dashboard/mock-data";
import { useDashboard } from "@/lib/dashboard/store";
import type { ModificationStatus } from "@/lib/dashboard/types";
import { useOverlays } from "./overlays";
import { MODIFICATION_CATEGORY_META, MODIFICATION_STATUS_META } from "./status-meta";
import { Badge, buttonClass, Card, CardHint, CardTitle, EmptyState, PageHeader, Segmented } from "./ui";

type Filter = "all" | "open" | "done";

const FILTER_STATUSES: Record<Filter, ModificationStatus[]> = {
  all: ["pending", "in_progress", "done"],
  open: ["pending", "in_progress"],
  done: ["done"],
};

export function ModificationsView() {
  const { state, quotaUsedThisMonth, quotaRemainingThisMonth } = useDashboard();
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
    <div className="space-y-8">
      <PageHeader
        title="Modifications"
        subtitle={`1 modification incluse chaque mois · remise à zéro le ${NEXT_QUOTA_RESET_LABEL}`}
        actions={
          <button type="button" onClick={() => openModificationModal()} className={buttonClass("primary")}>
            <Plus className="size-4" />
            Nouvelle demande
          </button>
        }
      />

      <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
        <Card className="md:col-span-2">
          <CardTitle>Compteur du mois</CardTitle>
          <div className="mt-3 flex flex-wrap items-baseline gap-3">
            <span className="text-[34px] font-semibold tracking-[-0.035em] text-dash-fg tabular-nums">
              {quotaRemainingThisMonth} / 1
            </span>
            <Badge tone={quotaRemainingThisMonth > 0 ? "ok" : "neutral"} dot>
              {quotaRemainingThisMonth > 0 ? "Modification disponible" : "Utilisée ce mois-ci"}
            </Badge>
            {isPreviewStage && (
              <Badge tone="accent">
                Aperçu : {previewRevisionsLeft}/{state.client.previewRevisionsMax} retouches (hors quota)
              </Badge>
            )}
          </div>
          <CardHint>
            {quotaUsedThisMonth} utilisée ce mois-ci. Délai moyen de mise en ligne : 15 minutes.
          </CardHint>
        </Card>

        <Card>
          <CardTitle>Inclus chaque mois</CardTitle>
          <ul className="mt-3 space-y-2 text-[13px] text-dash-fg-2">
            {[
              "Menu, plats ou tarifs",
              "Horaires ou fermetures",
              "Ajout ou remplacement de photos",
            ].map((label) => (
              <li key={label} className="flex items-center gap-2.5">
                <span className="flex size-[18px] shrink-0 items-center justify-center rounded-full bg-dash-ok-soft text-dash-ok-fg">
                  <Check className="size-3" strokeWidth={3} />
                </span>
                {label}
              </li>
            ))}
          </ul>
          <p className="mt-3 border-t border-dash-line pt-3 text-[12px] text-dash-faint">
            Hors forfait : refonte complète, création de logo, rédaction longue.
          </p>
        </Card>
      </div>

      <Card flush>
        <div className="flex flex-col justify-between gap-3 px-5 pt-5 pb-4 sm:flex-row sm:items-center">
          <div>
            <CardTitle>Historique</CardTitle>
            <CardHint className="mt-0.5">Suivez l&apos;avancement de chaque demande.</CardHint>
          </div>
          <Segmented
            ariaLabel="Filtrer les demandes"
            className="sm:w-[300px]"
            value={filter}
            onChange={setFilter}
            options={[
              { value: "all", label: `Toutes (${state.modifications.length})` },
              { value: "open", label: `En cours (${openCount})` },
              { value: "done", label: "En ligne" },
            ]}
          />
        </div>

        <div className="divide-y divide-dash-line border-t border-dash-line">
          {filtered.length === 0 && (
            <EmptyState
              icon={Inbox}
              title={
                state.modifications.length === 0
                  ? "Aucune demande pour l'instant"
                  : filter === "open"
                    ? "Aucune demande en cours"
                    : "Aucune demande en ligne pour l'instant"
              }
              text={
                state.modifications.length === 0
                  ? "Un prix à changer, une photo à ajouter ? Envoyez votre première demande, elle est en ligne en moyenne en 15 minutes."
                  : "Tout est à jour de notre côté."
              }
              action={
                state.modifications.length === 0 ? (
                  <button type="button" onClick={() => openModificationModal()} className={buttonClass("primary", "sm")}>
                    <Plus className="size-3.5" />
                    Nouvelle demande
                  </button>
                ) : null
              }
            />
          )}
          {filtered.map((item) => {
            const catMeta = MODIFICATION_CATEGORY_META[item.category];
            const statusMeta = MODIFICATION_STATUS_META[item.status];
            return (
              <article key={item.id} className="space-y-2.5 px-5 py-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge tone={catMeta.tone}>{catMeta.label}</Badge>
                      {!item.countsTowardQuota && (
                        <span className="inline-flex items-center gap-1 text-[11.5px] font-medium text-dash-accent-fg">
                          <Sparkles className="size-3" />
                          Hors quota
                        </span>
                      )}
                    </div>
                    <h3 className="text-[14px] font-semibold text-dash-fg">{item.title}</h3>
                  </div>
                  <Badge tone={statusMeta.tone} dot>
                    {statusMeta.label}
                  </Badge>
                </div>

                <p className="text-[13px] leading-relaxed text-dash-fg-2">{item.details}</p>

                {item.attachments.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {item.attachments.map((file) => (
                      <span
                        key={file}
                        className="inline-flex items-center gap-1 rounded-[8px] bg-dash-subtle px-2 py-0.5 text-[11.5px] text-dash-muted"
                      >
                        <Paperclip className="size-3 text-dash-faint" />
                        {file}
                      </span>
                    ))}
                  </div>
                )}

                {item.adminNote && (
                  <div className="rounded-[12px] bg-dash-subtle px-3.5 py-2.5 text-[12.5px] text-dash-fg-2">
                    <span className="font-medium text-dash-fg">Retour STD35 :</span> {item.adminNote}
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11.5px] text-dash-faint">
                  <span>Envoyée : {item.createdAt}</span>
                  {item.turnaroundMinutes !== null && (
                    <span className="inline-flex items-center gap-1 font-medium text-dash-ok-fg">
                      <Clock className="size-3" />
                      En ligne en {item.turnaroundMinutes} min
                    </span>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      </Card>
    </div>
  );
}
