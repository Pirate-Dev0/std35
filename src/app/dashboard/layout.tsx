import type { Metadata } from "next";
import { Archivo } from "next/font/google";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { site } from "@/config/site";
import { DashboardProvider } from "@/lib/dashboard/store";

/** Même police que la landing : Archivo seule (titres en largeur étendue via la classe font-wide). */
const archivo = Archivo({
  variable: "--font-archivo",
  axes: ["wdth"],
  subsets: ["latin"],
});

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
    <div className={archivo.variable}>
      <DashboardProvider>
        <DashboardShell>{children}</DashboardShell>
      </DashboardProvider>
    </div>
  );
}
