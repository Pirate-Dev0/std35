import type { Metadata } from "next";
import Link from "next/link";
import { Fragment } from "react";
import { notFound } from "next/navigation";
import { OfferBox } from "@/components/blog/offer-box";
import { site } from "@/config/site";
import { CIBLES, formatDate, getArticle, getArticles, IMAGES, relatedArticles, seoTitle } from "@/lib/blog";
import { renderArticle } from "@/lib/blog/markdown";
import { articleJsonLd, jsonLdString } from "@/lib/seo/json-ld";

const B = site.blog;

/** Une page par article, générée au build. Une adresse inconnue : 404. */
export function generateStaticParams() {
  return getArticles().map((a) => ({ slug: a.slug }));
}
export const dynamicParams = false;

export async function generateMetadata({ params }: PageProps<"/blog/[slug]">): Promise<Metadata> {
  const article = getArticle((await params).slug);
  if (!article) return {};
  const title = seoTitle(article);
  const image = article.image ?? "/og.jpg";
  const size = IMAGES[image];
  return {
    title,
    description: article.description,
    alternates: { canonical: `/blog/${article.slug}` },
    // Brouillon (aperçu local avec BLOG_BROUILLONS=1) : jamais indexé.
    robots: article.brouillon ? { index: false, follow: false } : undefined,
    openGraph: {
      title,
      description: article.description,
      url: `/blog/${article.slug}`,
      siteName: site.name,
      locale: "fr_FR",
      type: "article",
      publishedTime: article.date,
      modifiedTime: article.maj ?? article.date,
      authors: [B.author],
      images: [{ url: image, width: size?.[0] ?? 1200, height: size?.[1] ?? 630, alt: article.imageAlt ?? article.titre }],
    },
    twitter: { card: "summary_large_image", title, description: article.description, images: [image] },
  };
}

export default async function ArticlePage({ params }: PageProps<"/blog/[slug]">) {
  const article = getArticle((await params).slug);
  if (!article) notFound();

  const { parts, toc } = renderArticle(article.markdown, IMAGES);
  const related = relatedArticles(article);
  const source = `/blog/${article.slug}`;
  const cover = article.image ? IMAGES[article.image] : undefined;

  return (
    <main className="bl-main">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdString(articleJsonLd(article)) }} />
      <article className="art">
        <nav className="crumbs" aria-label="Fil d'Ariane">
          <Link href="/">Accueil</Link> <span aria-hidden="true">/</span> <Link href="/blog">Blog</Link>
        </nav>
        <header className="art-head">
          <p className="bl-meta">
            <span className="chip">{CIBLES[article.cible]}</span>
            <time dateTime={article.date}>{formatDate(article.date)}</time> · {article.minutes} {B.minutes}
          </p>
          <h1>{article.titre}</h1>
          <p className="lede">{article.description}</p>
          <p className="byline">
            {B.author}
            {article.maj ? (
              <>
                {" "}· {B.updated} <time dateTime={article.maj}>{formatDate(article.maj)}</time>
              </>
            ) : null}
          </p>
        </header>

        {article.image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img className="art-cover" src={article.image} alt={article.imageAlt ?? ""} width={cover?.[0]} height={cover?.[1]} fetchPriority="high" />
        ) : null}

        {toc.length >= 3 ? (
          <nav className="toc" aria-label={B.toc}>
            <p>{B.toc}</p>
            <ol>
              {toc.map((t) => (
                <li key={t.id}>
                  <a href={`#${t.id}`}>{t.text}</a>
                </li>
              ))}
            </ol>
          </nav>
        ) : null}

        {/* Le texte, coupé aux endroits <!-- offre --> où s'insère l'encadré (hors .prose, pour garder son style). */}
        {parts.map((html, i) => (
          <Fragment key={i}>
            {i > 0 ? <OfferBox cible={article.cible} source={source} /> : null}
            <div className="prose" dangerouslySetInnerHTML={{ __html: html }} />
          </Fragment>
        ))}

        <OfferBox cible={article.cible} source={source} />
      </article>

      {related.length > 0 ? (
        <section className="related" aria-labelledby="a-lire-aussi">
          <h2 id="a-lire-aussi">{B.related}</h2>
          <ul>
            {related.map((a) => (
              <li key={a.slug}>
                <span className="chip">{CIBLES[a.cible]}</span>
                <Link href={`/blog/${a.slug}`}>{a.titre}</Link>
                <p>{a.description}</p>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </main>
  );
}
