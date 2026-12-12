import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ArticleView } from "@/components/blog/article-view";
import { site } from "@/config/site";
import { getArticle, getArticles, IMAGES, relatedArticles, seoTitle } from "@/lib/blog";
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
      <ArticleView article={article} parts={parts} toc={toc} source={source} cover={cover} related={related} />
    </main>
  );
}
