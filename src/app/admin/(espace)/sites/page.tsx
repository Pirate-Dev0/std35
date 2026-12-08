import type { Metadata } from "next";
import { PipelineView } from "@/components/admin/pipeline-view";
import { adminAgeMinutes, adminAgo } from "@/lib/admin/format";
import { listClients } from "@/lib/admin/server";
import { adminEmails, getEnv } from "@/lib/auth/server";
import type { BusinessType } from "@/lib/dashboard/types";

export const metadata: Metadata = { title: "Suivi des sites — Admin STD35" };

/** Admin : chaque client dans la colonne de son étape (contenu attendu → en ligne). */
export default async function AdminSitesPage() {
  const env = await getEnv();
  const { clients } = await listClients(env.DB, adminEmails(env));

  return (
    <PipelineView
      clients={clients.map((c) => ({
        id: c.id,
        businessName: c.business_name,
        businessType: c.business_type as BusinessType,
        city: c.city,
        status: c.site_status,
        since: adminAgo(c.updated_at),
        // Bloqué depuis plus de 7 jours à une étape qui dépend de nous ou du client.
        stale: c.site_status !== "live" && c.site_status !== "suspended" && adminAgeMinutes(c.updated_at) > 7 * 24 * 60,
        contentSent: Boolean(c.submitted_at),
        openRequests: c.open_requests,
        revisions: `${c.preview_revisions_used}/${c.preview_revisions_max}`,
        siteUrl: c.site_status === "live" && c.live_domain ? `https://${c.live_domain}` : (c.preview_url ?? ""),
      }))}
    />
  );
}
