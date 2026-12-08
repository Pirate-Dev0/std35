import type { Metadata } from "next";
import { Archivo } from "next/font/google";
import { notFound, redirect } from "next/navigation";
import { AdminHeader } from "@/components/admin/admin-header";
import { getAdminSession, getSession } from "@/lib/auth/server";

const archivo = Archivo({
  variable: "--font-archivo",
  axes: ["wdth"],
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Admin — STD35",
  robots: { index: false, follow: false },
};

/**
 * Écran admin de l'équipe STD35. Réservé aux emails du secret ADMIN_EMAILS (adresse confirmée).
 * Pour tout autre compte, la page n'existe pas (404) : on ne signale pas qu'il y a un admin ici.
 */
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const admin = await getAdminSession();
  if (!admin) {
    if (!(await getSession())) redirect("/dashboard/connexion");
    notFound();
  }

  return (
    <div className={archivo.variable}>
      <div
        id="dash-root"
        className="dash-light light relative z-[60] min-h-screen bg-dash-surface text-dash-fg antialiased"
      >
        <AdminHeader email={admin.user.email} />
        <main className="mx-auto max-w-[1200px] px-4 py-8 sm:px-6 sm:py-10">{children}</main>
      </div>
    </div>
  );
}
