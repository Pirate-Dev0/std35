import Link from "next/link";
import { ctaLink, site } from "@/config/site";

/** Année mise en cache : Next 16 (Cache Components) interdit `new Date()` brut au prérendu. */
async function CurrentYear() {
  "use cache";
  return new Date().getFullYear();
}

const linkClass =
  "rounded-md text-faint transition-colors hover:text-paper focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-paper";

export function Footer() {
  return (
    <footer className="flex flex-wrap items-center justify-between gap-4 border-t border-line pt-7 pb-9 text-sm text-faint">
      <span>
        © <CurrentYear /> {site.name}
      </span>
      <div className="flex gap-6">
        {site.links.instagram ? (
          <a href={site.links.instagram} target="_blank" rel="noopener noreferrer" className={linkClass}>
            Instagram
          </a>
        ) : null}
        <Link href="/mentions-legales" className={linkClass}>
          Mentions légales
        </Link>
        <a {...ctaLink} className={linkClass}>
          Contact
        </a>
      </div>
    </footer>
  );
}
