import type { Metadata } from "next";
import Link from "next/link";
import { site } from "@/config/site";
import { CIBLES, formatDate, getArticles, IMAGES } from "@/lib/blog";
import { blogJsonLd, jsonLdString } from "@/lib/seo/json-ld";

const B = site.blog;

export const metadata: Metadata = {
  title: B.seoTitle,
  description: B.seoDescription,
  alternates: { canonical: "/blog" },
  openGraph: {
    title: B.seoTitle,
    description: B.seoDescription,
    url: "/blog",
    siteName: site.name,
    locale: "fr_FR",
    type: "website",
    images: [{ url: "/og.jpg", width: 1200, height: 630, alt: `Le blog ${site.name}` }],
  },
};

/** /blog : tous les articles, le plus récent mis en avant. */
export default function BlogIndex() {
  const articles = getArticles();
  const [first, ...rest] = articles;

  return (
    <main className="bl-main">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdString(blogJsonLd(articles)) }} />
      <header className="bl-head">
        <h1>{B.title}</h1>
        <p>{B.sub}</p>
      </header>

      {first ? (
        <>
          <article className="bl-featured">
            {first.image ? (
              <Link href={`/blog/${first.slug}`} tabIndex={-1} aria-hidden="true" className="bl-cover">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={first.image} alt="" width={IMAGES[first.image]?.[0]} height={IMAGES[first.image]?.[1]} fetchPriority="high" />
              </Link>
            ) : null}
            <div>
              <p className="bl-meta">
                <span className="chip">{CIBLES[first.cible]}</span>
                <time dateTime={first.date}>{formatDate(first.date)}</time> · {first.minutes} {B.minutes}
              </p>
              <h2>
                <Link href={`/blog/${first.slug}`}>{first.titre}</Link>
              </h2>
              <p>{first.description}</p>
              <Link className="textlink" href={`/blog/${first.slug}`}>
                {B.readMore}
              </Link>
            </div>
          </article>

          {rest.length > 0 ? (
            <ul className="bl-list">
              {rest.map((a) => (
                <li key={a.slug}>
                  <p className="bl-meta">
                    <span className="chip">{CIBLES[a.cible]}</span>
                    <time dateTime={a.date}>{formatDate(a.date)}</time> · {a.minutes} {B.minutes}
                  </p>
                  <h2>
                    <Link href={`/blog/${a.slug}`}>{a.titre}</Link>
                  </h2>
                  <p>{a.description}</p>
                </li>
              ))}
            </ul>
          ) : null}
        </>
      ) : (
        <p className="bl-empty">{B.empty}</p>
      )}
    </main>
  );
}
