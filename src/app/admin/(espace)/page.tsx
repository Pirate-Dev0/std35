import { redirect } from "next/navigation";
import { OverviewView } from "@/components/admin/overview-view";
import { adminAgeMinutes, adminAgo, adminDate, durationLabel, euros, monthShort } from "@/lib/admin/format";
import { getAdminOverview } from "@/lib/admin/server";
import { adminEmails, getEnv } from "@/lib/auth/server";

/** Admin : vue d'ensemble (le layout a déjà vérifié l'accès). */
export default async function AdminOverviewPage({ searchParams }: PageProps<"/admin">) {
  // Anciens liens « /admin?etat=… » (la liste des clients était ici) : vers la page Clients.
  const { etat } = await searchParams;
  if (typeof etat === "string") redirect(`/admin/clients?etat=${encodeURIComponent(etat)}`);

  const env = await getEnv();
  const data = await getAdminOverview(env.DB, adminEmails(env));
  const { totals, requests } = data;

  const today = new Intl.DateTimeFormat("fr-FR", {
    timeZone: "Europe/Paris",
    weekday: "long",
    day: "numeric",
    month: "long",
  }).format(new Date());

  return (
    <OverviewView
      today={today.charAt(0).toUpperCase() + today.slice(1)}
      stats={{
        mrr: euros(totals.mrrLiveCents),
        mrrPotential: totals.mrrPotentialCents > totals.mrrLiveCents ? euros(totals.mrrPotentialCents) : null,
        clients: totals.clients,
        new30: totals.new30,
        live: totals.live,
        openRequests: requests.pending + requests.inProgress,
        inProgress: requests.inProgress,
        done7: requests.done7,
        avgTurnaround: requests.avgTurnaroundMinutes === null ? null : durationLabel(requests.avgTurnaroundMinutes),
      }}
      byStatus={data.byStatus}
      signups={data.signupsByMonth.map((m) => ({ label: monthShort(m.month), count: m.count }))}
      openRequests={data.openRequests.map((r) => ({
        id: r.id,
        clientId: r.client_id,
        businessName: r.business_name,
        title: r.title,
        status: r.status,
        age: adminAgo(r.created_at),
        // Plus de 2 jours sans être faite : en retard.
        late: adminAgeMinutes(r.created_at) > 48 * 60,
      }))}
      activity={data.activity.map((a) => ({
        id: a.id,
        clientId: a.client_id,
        businessName: a.business_name,
        kind: a.kind,
        title: a.title,
        when: adminAgo(a.created_at),
      }))}
      pendingSignups={data.pendingSignups.map((s) => ({
        id: s.id,
        name: s.name,
        email: s.email,
        createdAt: adminDate(s.createdAt),
      }))}
    />
  );
}
