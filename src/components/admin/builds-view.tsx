"use client";

import { useMemo, useState } from "react";
import type { AdminBuildItem } from "@/lib/sites/admin";
import { EmptyState, PageHeader } from "@/components/dashboard/ui";
import { Tabs } from "./admin-ui";
import { BuildCard, isActive, useBuildPolling } from "./build-card";

type View = "review" | "running" | "failed" | "approved" | "all";

function viewOf(build: AdminBuildItem): Exclude<View, "all"> {
  if (build.state === "awaiting_ethan") return "review";
  if (build.state === "failed" || build.stuck) return "failed";
  if (build.state === "approved") return "approved";
  return "running";
}

const EMPTY: Record<View, string> = {
  review: "Aucun aperçu à valider.",
  running: "Aucune création en cours.",
  failed: "Aucun échec.",
  approved: "Aucune création validée pour l'instant.",
  all: "Aucune création lancée pour l'instant. Elle part toute seule quand un resto ou un café envoie sa fiche.",
};

/** Admin : suivi des sites créés par Claude (GitHub Action du repo std35-sites). */
export function BuildsView({ builds }: { builds: AdminBuildItem[] }) {
  const counts = useMemo(() => {
    const c: Record<View, number> = { review: 0, running: 0, failed: 0, approved: 0, all: builds.length };
    for (const b of builds) c[viewOf(b)] += 1;
    return c;
  }, [builds]);

  // Ouvre sur ce qui demande une action : d'abord les aperçus à valider, puis ce qui tourne.
  const [view, setView] = useState<View>(() =>
    counts.review > 0 ? "review" : counts.running > 0 ? "running" : counts.failed > 0 ? "failed" : "all",
  );
  useBuildPolling(builds.some((b) => isActive(b.state, b.stuck)));

  const shown = view === "all" ? builds : builds.filter((b) => viewOf(b) === view);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Créations Claude"
        subtitle="Les sites créés par Claude Code dans la GitHub Action. Rien ne part chez le client avant votre validation."
      />

      <div className="border-b border-dash-line">
        <Tabs
          label="Filtrer les créations"
          value={view}
          onChange={setView}
          items={[
            { value: "review", label: "À valider", count: counts.review },
            { value: "running", label: "En cours", count: counts.running },
            { value: "failed", label: "Échecs", count: counts.failed },
            { value: "approved", label: "Validées", count: counts.approved },
            { value: "all", label: "Toutes", count: counts.all },
          ]}
        />
      </div>

      {shown.length === 0 ? (
        <EmptyState title={EMPTY[view]} className="rounded-[12px] border border-dash-line bg-dash-card py-10" />
      ) : (
        <div className="space-y-4">
          {shown.map((build) => (
            <BuildCard key={build.clientId} build={build} showClient />
          ))}
        </div>
      )}
    </div>
  );
}
