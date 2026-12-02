import Link from "next/link";
import { Logo } from "@/components/brand/logo";
import { ctaLink, site } from "@/config/site";
import { cn } from "@/lib/utils";

const tones = {
  /** Sur fond noir (mentions légales…) */
  dark: {
    logo: "text-paper",
    link: "text-dim hover:text-paper",
    cta: "border-[#3a3a3a] text-paper hover:border-faint",
    focus: "focus-visible:outline-paper",
  },
  /** Sur la carte blanche du hero */
  light: {
    logo: "text-neutral-950",
    link: "text-neutral-500 hover:text-neutral-950",
    cta: "border-neutral-300 bg-white text-neutral-950 hover:border-neutral-500",
    focus: "focus-visible:outline-neutral-950",
  },
};

export function Nav({ tone = "dark" }: { tone?: keyof typeof tones }) {
  const t = tones[tone];
  const focus = cn("focus-visible:outline-2 focus-visible:outline-offset-4", t.focus);

  return (
    <header>
      <nav
        aria-label="Navigation principale"
        className="flex items-center justify-between gap-4 py-7"
      >
        <Link
          href="/"
          aria-label={site.name}
          className={cn("rounded-md", t.logo, focus)}
        >
          <Logo tone={tone} className="block h-8 w-auto" />
        </Link>
        <div className="flex items-center gap-6">
          <a
            href="#" /* la FAQ a été supprimée : à rebrancher ou retirer */
            className={cn("hidden rounded-md text-[15px] transition-colors sm:inline", t.link, focus)}
          >
            Questions fréquentes
          </a>
          <a
            {...ctaLink}
            className={cn(
              "rounded-full border px-[18px] py-3 text-[15px] font-medium transition-colors",
              t.cta,
              focus,
            )}
          >
            {site.landing.hero.cta}
          </a>
        </div>
      </nav>
    </header>
  );
}
