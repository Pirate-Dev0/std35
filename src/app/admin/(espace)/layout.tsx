import { redirect } from "next/navigation";
import { AdminHeader } from "@/components/admin/admin-header";
import { getAdminSession } from "@/lib/auth/server";

/**
 * Pages protégées de l'admin. Réservées aux emails du secret ADMIN_EMAILS (adresse confirmée).
 * Pas connecté, ou connecté avec un compte sans droits : direction /admin/connexion, qui dit pourquoi.
 */
export default async function AdminEspaceLayout({ children }: { children: React.ReactNode }) {
  const admin = await getAdminSession();
  if (!admin) redirect("/admin/connexion");

  return (
    <>
      <AdminHeader email={admin.user.email} />
      <main className="mx-auto max-w-[1200px] px-4 py-8 sm:px-6 sm:py-10">{children}</main>
    </>
  );
}
