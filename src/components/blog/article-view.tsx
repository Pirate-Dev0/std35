import Link from "next/link";
import { Fragment } from "react";
import { OfferBox } from "@/components/blog/offer-box";
import { site } from "@/config/site";
import { type Article, CIBLES, formatDate } from "@/lib/blog";
import type { TocItem } from "@/lib/blog/markdown";

const B = site.blog;

/** Ce qu'il faut pour afficher un article : publié (@/lib/blog) ou en attente dans une PR (aperçu de l'admin). */
export type ArticleShown = Pick<Article, "titre" | "description" | "date" | "maj" | "cible" | "minutes" | "image" | "imageAlt">;

/**
 * Corps d'une page d'article : en-tête, couverture, sommaire, texte coupé par les encadrés d'offre,
 * « À lire aussi ». Partagé par /blog/[slug] et l'aperçu des articles en attente (/blog/apercu/[numero]).
 */
export function ArticleView({
  article,
  parts,
  toc,
  source,
  cover,
  related = [],
}: {
  article: ArticleShown;
  parts: string[];
  toc: TocItem[];
  /** Page d'où vient une inscription à la liste d'attente (/blog/<adresse>). */
  source: string;
  /** Largeur et hauteur de la couverture, si connues. */
  cover?: [number, number];
  related?: Article[];
}) {
  return (
    <>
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
    </>
  );
}
