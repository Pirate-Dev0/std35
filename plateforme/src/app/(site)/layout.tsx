import { HeroCanvas } from "@/components/ui/hero-designali";

/** Pages publiques (landing, mentions légales) : traînées colorées qui suivent la souris. */
export default function SiteLayout({ children }: LayoutProps<"/">) {
  return (
    <>
      {children}
      {/* Au-dessus du contenu, sans bloquer les clics */}
      <HeroCanvas className="fixed inset-0 z-50 size-full" />
    </>
  );
}
