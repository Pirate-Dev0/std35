import type { Metadata } from "next";
import { RequestsView } from "@/components/admin/requests-view";
import { adminAgeMinutes, adminAgo, adminDateTime, durationLabel } from "@/lib/admin/format";
import { listAllModifications } from "@/lib/admin/server";
import { getEnv } from "@/lib/auth/server";
import type { ModificationCategory } from "@/lib/dashboard/types";

export const metadata: Metadata = { title: "Demandes — Admin STD35" };

/** Admin : toutes les demandes de modification, tous clients confondus. */
export default async function AdminRequestsPage() {
  const env = await getEnv();
  const rows = await listAllModifications(env.DB);

  return (
    <RequestsView
      requests={rows.map((r) => ({
        id: r.id,
        clientId: r.client_id,
        businessName: r.business_name,
        city: r.city,
        category: r.category as ModificationCategory,
        title: r.title,
        details: r.details,
        status: r.status,
        isPreviewRevision: r.counts_toward_quota === 0,
        adminNote: r.admin_note ?? "",
        createdAt: adminDateTime(r.created_at),
        createdAtIso: r.created_at,
        age: adminAgo(r.created_at),
        late: r.status !== "done" && adminAgeMinutes(r.created_at) > 48 * 60,
        completedAt: adminDateTime(r.completed_at),
        turnaround: r.turnaround_minutes === null ? "" : durationLabel(r.turnaround_minutes),
      }))}
    />
  );
}
