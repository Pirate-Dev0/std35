import { Hero } from "@/components/landing/hero";
import { Nav } from "@/components/landing/nav";

export default function Home() {
  return (
    // overflow-x-clip : les calques pleine largeur du hero ne créent pas de scroll horizontal.
    <div className="relative min-h-svh overflow-x-clip bg-dots p-2 text-paper sm:p-3">
      {/* Carte blanche arrondie posée sur le fond noir : navigation + hero en clair */}
      <div className="light relative isolate min-h-[calc(100svh-1rem)] overflow-hidden rounded-[28px] bg-white sm:min-h-[calc(100svh-1.5rem)]">
        <div className="mx-auto max-w-[1120px] px-6">
          <Nav tone="light" />
          <main>
            <Hero />
          </main>
        </div>
      </div>
    </div>
  );
}
