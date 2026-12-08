import { ClientsView } from "@/components/admin/clients-view";
import { adminDate } from "@/lib/admin/format";
import { ADMIN_SITE_STATUSES, listClients, type AdminSiteStatus } from "@/lib/admin/server";
import { adminEmails, getEnv } from "@/lib/auth/server";
import type { BusinessType } from "@/lib/dashboard/types";

/** Admin : tous les clients (le layout a déjà vérifié l'accès). */
export default async function AdminPage({ searchParams }: PageProps<"/admin">) {
  const { etat } = await searchParams;
  const filter = ADMIN_SITE_STATUSES.some((s) => s.value === etat) ? (etat as AdminSiteStatus) : null;

  const env = await getEnv();
  const { clients, pendingSignups } = await listClients(env.DB, adminEmails(env));

  const byStatus: Partial<Record<AdminSiteStatus, number>> = {};
  for (const c of clients) byStatus[c.site_status] = (byStatus[c.site_status] ?? 0) + 1;

  return (
    <ClientsView
      filter={filter}
      allCounts={{
        total: clients.length,
        openRequests: clients.reduce((sum, c) => sum + c.open_requests, 0),
        byStatus,
      }}
      clients={clients
        .filter((c) => !filter || c.site_status === filter)
        .map((c) => ({
          id: c.id,
          businessName: c.business_name,
          businessType: c.business_type as BusinessType,
          city: c.city,
          ownerName: c.owner_name,
          email: c.email,
          status: c.site_status,
          createdAt: adminDate(c.created_at),
          submittedAt: adminDate(c.submitted_at),
          openRequests: c.open_requests,
          mediaCount: c.media_count,
        }))}
      pendingSignups={pendingSignups.map((s) => ({
        id: s.id,
        name: s.name,
        email: s.email,
        createdAt: adminDate(s.createdAt),
      }))}
    />
  );
}
