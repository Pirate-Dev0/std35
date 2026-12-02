import type { Metadata } from "next";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { site } from "@/config/site";
import { DashboardProvider } from "@/lib/dashboard/store";

export const metadata: Metadata = {
  title: `Espace client — ${site.name}`,
  description:
    "Suivez la création et la mise en ligne de votre site vitrine STD35, transmettez vos contenus et gérez vos modifications mensuelles.",
};

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <DashboardProvider>
      <DashboardShell>{children}</DashboardShell>
    </DashboardProvider>
  );
}
