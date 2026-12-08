import { ClientsView } from "@/components/admin/clients-view";
import { adminAgo, adminDate, euros } from "@/lib/admin/format";
import { ADMIN_SITE_STATUSES, listClients, type AdminSiteStatus } from "@/lib/admin/server";
import { adminEmails, getEnv } from "@/lib/auth/server";
import type { BusinessType } from "@/lib/dashboard/types";

/** Admin : tous les clients, en tableau (le layout a déjà vérifié l'accès). */
export default async function AdminClientsPage({ searchParams }: PageProps<"/admin/clients">) {
  const { etat, q } = await searchParams;
  const status = ADMIN_SITE_STATUSES.some((s) => s.value === etat) ? (etat as AdminSiteStatus) : "all";

  const env = await getEnv();
  const { clients, pendingSignups } = await listClients(env.DB, adminEmails(env));

  return (
    <ClientsView
      // Nouvelle recherche depuis la barre du haut (?q=) : le tableau repart de ces filtres.
      key={`${status}|${typeof q === "string" ? q : ""}`}
      initialStatus={status}
      initialQuery={typeof q === "string" ? q : ""}
      clients={clients.map((c) => ({
        id: c.id,
        businessName: c.business_name,
        businessType: c.business_type as BusinessType,
        city: c.city,
        ownerName: c.owner_name,
        email: c.email,
        status: c.site_status,
        createdAt: adminDate(c.created_at),
        createdAtIso: c.created_at,
        updatedAgo: adminAgo(c.updated_at),
        submittedAt: adminDate(c.submitted_at),
        openRequests: c.open_requests,
        mediaCount: c.media_count,
        price: euros(c.monthly_price_ht_cents),
        siteUrl: c.site_status === "live" && c.live_domain ? `https://${c.live_domain}` : (c.preview_url ?? ""),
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
