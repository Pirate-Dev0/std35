import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArticleView } from "@/components/blog/article-view";
import { getAdminSession } from "@/lib/auth/server";
import { IMAGES } from "@/lib/blog";
import { getPendingArticle } from "@/lib/blog/admin";
import { renderArticle } from "@/lib/blog/markdown";

export const metadata: Metadata = {
  title: "Aperçu d'article — STD35",
  robots: { index: false, follow: false },
};

/**
 * Aperçu d'un article en attente (PR « article/… »), rendu exactement comme la vraie page.
 * Réservé à l'admin : pour tout autre visiteur, l'adresse n'existe pas.
 */
export default async function ArticlePreviewPage({ params }: PageProps<"/blog/apercu/[numero]">) {
  const admin = await getAdminSession();
  if (!admin) notFound();
  const numero = Number((await params).numero);
  if (!Number.isInteger(numero) || numero <= 0) notFound();
  const pr = await getPendingArticle(admin.env, numero);
  if (!pr) notFound();

  const bar = (
    <p className="bl-preview">
      <b>Aperçu</b> · PR #{pr.number} · pas encore en ligne · <Link href="/admin/blog">Retour à l&apos;admin</Link>
    </p>
  );

  if (!pr.article) {
    return (
      <main className="bl-main">
        {bar}
        <p className="bl-empty">Article illisible : {pr.articleError}</p>
      </main>
    );
  }

  const { parts, toc } = renderArticle(pr.article.markdown, IMAGES);
  return (
    <main className="bl-main">
      {bar}
      <ArticleView article={pr.article} parts={parts} toc={toc} source={`/blog/${pr.slug}`} cover={pr.article.image ? [1200, 630] : undefined} />
    </main>
  );
}
