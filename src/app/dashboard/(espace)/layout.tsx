import { redirect } from "next/navigation";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { getEnv, getSession, isAdminUser, isGoogleConfigured } from "@/lib/auth/server";
import { getClientByUserId, loadDashboardState } from "@/lib/dashboard/server";
import { DashboardProvider } from "@/lib/dashboard/store";

/**
 * Espace client protégé : il faut être connecté et avoir créé sa fiche commerce.
 * L'état complet est lu dans D1 ici, côté serveur, puis transmis à l'interface.
 */
export default async function EspaceLayout({ children }: { children: React.ReactNode }) {
  const session = await getSession();
  if (!session) redirect("/dashboard/connexion");

  const env = await getEnv();
  const client = await getClientByUserId(env.DB, session.user.id);
  // L'équipe STD35 n'a pas de fiche commerce : elle arrive sur l'écran admin.
  if (!client) redirect(isAdminUser(env, session.user) ? "/admin" : "/dashboard/bienvenue");

  const state = await loadDashboardState(env.DB, session.user, client);

  return (
    // key : un autre compte connecté dans le même onglet repart d'un état neuf.
    <DashboardProvider key={session.user.id} initialState={state} googleEnabled={isGoogleConfigured(env)}>
      <DashboardShell>{children}</DashboardShell>
    </DashboardProvider>
  );
}
