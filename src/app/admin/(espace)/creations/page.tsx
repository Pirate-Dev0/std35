import type { Metadata } from "next";
import { BuildsView } from "@/components/admin/builds-view";
import { getEnv } from "@/lib/auth/server";
import { listBuilds, toBuildItem } from "@/lib/sites/admin";

export const metadata: Metadata = { title: "Créations Claude — Admin STD35" };

/** Admin : suivi des créations automatiques (le layout a déjà vérifié l'accès). */
export default async function AdminBuildsPage() {
  const env = await getEnv();
  const rows = await listBuilds(env.DB);
  const builds = await Promise.all(rows.map((row) => toBuildItem(env, row)));
  return <BuildsView builds={builds} />;
}
