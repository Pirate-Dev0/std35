import type { Viewport } from "next";
import { archivo } from "@/components/landing-v2/fonts";
import { SiteFooter, SiteNav } from "@/components/landing-v2/site-chrome";
import { site } from "@/config/site";
import "@/components/blog/blog.css";

/** Barres du navigateur en blanc, comme sur la landing (voir src/app/page.tsx). */
export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#ffffff" },
  ],
  colorScheme: "light",
};

/** Liens de la nav : les sections de la landing (« /#tarif »), et « Blog » surligné. */
const NAV = site.landing.nav.map((n) => ({ ...n, href: n.href.startsWith("#") ? `/${n.href}` : n.href }));

/** Habillage du blog : même nav, même police et même pied de page que la landing. */
export default function BlogLayout({ children }: LayoutProps<"/blog">) {
  return (
    <div className={archivo.variable}>
      <div className="lp blog">
        <SiteNav nav={NAV} logoHref="/" current="/blog" />
        {children}
        <SiteFooter prefix="/" />
      </div>
    </div>
  );
}
