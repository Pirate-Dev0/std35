import { redirect } from "next/navigation";
import { AdminShell } from "@/components/admin/admin-shell";
import { getAdminCounts } from "@/lib/admin/server";
import { getAdminSession } from "@/lib/auth/server";

/**
 * Pages protégées de l'admin. Réservées aux emails du secret ADMIN_EMAILS (adresse confirmée).
 * Pas connecté, ou connecté avec un compte sans droits : direction /admin/connexion, qui dit pourquoi.
 */
export default async function AdminEspaceLayout({ children }: { children: React.ReactNode }) {
  const admin = await getAdminSession();
  if (!admin) redirect("/admin/connexion");
  const counts = await getAdminCounts(admin.env.DB);

  return (
    <AdminShell email={admin.user.email} counts={counts}>
      {children}
    </AdminShell>
  );
}
