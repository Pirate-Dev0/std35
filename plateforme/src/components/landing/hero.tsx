import { buttonVariants } from "@/components/ui/button";
import { ShineBorder, TypeWriter } from "@/components/ui/hero-designali";
import { ctaLink, site } from "@/config/site";
import { cn } from "@/lib/utils";

/** Équerre dans un coin du cadre du titre. */
function Corner({ className }: { className: string }) {
  return <span aria-hidden className={cn("absolute size-5 border-neutral-950", className)} />;
}

/**
 * Hero clair (d'après la capture). À placer dans une zone `.light`
 * pour que les boutons shadcn prennent leurs couleurs claires.
 */
export function Hero() {
  const h = site.hero;

  return (
    <section className="relative pt-6 pb-16 text-center text-neutral-950 md:pt-16 md:pb-24">
      {/* Fond : halo pastel qui remonte derrière la navigation, puis grille */}
      <div
        aria-hidden
        className="hero-glow pointer-events-none absolute -top-44 left-1/2 -z-10 h-[560px] w-screen -translate-x-1/2"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute top-[220px] left-1/2 -z-10 h-[400px] w-screen -translate-x-1/2 bg-[linear-gradient(to_right,#57534e_1px,transparent_1px),linear-gradient(to_bottom,#57534e_1px,transparent_1px)] bg-size-[3rem_3rem] opacity-20 mask-[radial-gradient(ellipse_80%_50%_at_50%_0%,#000_70%,transparent_110%)] max-md:hidden"
      />

      <div className="mx-auto flex max-w-5xl flex-col items-center">
        <a
          href="#" /* la section « offre » a été supprimée : à rebrancher ou retirer */
          className="mb-6 inline-flex items-center gap-1 rounded-full border border-neutral-200 bg-white px-3 py-1 text-xs text-neutral-500 transition-colors hover:text-neutral-950 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-neutral-950 md:mb-4"
        >
          {h.badge} <span className="font-semibold text-neutral-800">{h.badgeLink}</span>
        </a>

        <div className="relative w-full border border-neutral-200 bg-white px-6 py-12">
          <Corner className="-top-1 -left-1 border-t-4 border-l-4" />
          <Corner className="-top-1 -right-1 border-t-4 border-r-4" />
          <Corner className="-bottom-1 -left-1 border-b-4 border-l-4" />
          <Corner className="-right-1 -bottom-1 border-r-4 border-b-4" />

          <h1 className="font-display text-[56px] leading-[0.95] font-normal tracking-[-0.02em] text-balance md:text-[112px]">
            {h.title} <span className="text-red-500 italic">{h.titleAccent}</span>
          </h1>

          <div className="mt-4 flex items-center justify-center gap-1.5">
            <span className="relative flex size-3 items-center justify-center">
              <span className="absolute inline-flex size-full animate-ping rounded-full bg-green-500 opacity-75 motion-reduce:animate-none" />
              <span className="relative inline-flex size-2 rounded-full bg-green-500" />
            </span>
            {/* green-700 : lisible sur blanc (le green-500 de la capture est trop pâle pour du petit texte) */}
            <p className="text-xs text-green-700">{h.status}</p>
          </div>
        </div>

        <p className="mt-8 text-2xl text-balance">
          {h.lead} <span className="font-bold text-red-500">{h.leadAccent}</span>.
        </p>

        <p className="py-4 text-pretty text-neutral-500">
          <span className="sr-only">{h.typedSr}</span>
          <span aria-hidden>
            {h.typedPrefix}{" "}
            <span className="font-semibold text-blue-600">
              <TypeWriter strings={h.typed} />
            </span>
            .
          </span>
        </p>

        <div className="flex flex-wrap items-center justify-center gap-2">
          <ShineBorder
            borderWidth={3}
            borderRadius={20}
            color={["#FF007F", "#39FF14", "#00FFFF"]}
            className="border bg-white/5 p-2 backdrop-blur-md"
          >
            <a {...ctaLink} className={cn(buttonVariants({ size: "lg" }), "h-10 rounded-xl px-4")}>
              {h.cta}
            </a>
          </ShineBorder>
          <a
            {...ctaLink}
            className={cn(buttonVariants({ variant: "outline", size: "lg" }), "h-10 rounded-xl px-4")}
          >
            {h.ctaSecondary}
          </a>
        </div>
      </div>
    </section>
  );
}
