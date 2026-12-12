import type { Metadata } from "next";
import { BlogView } from "@/components/admin/blog-view";
import { getEnv } from "@/lib/auth/server";
import { adminAgo, adminDateTime } from "@/lib/admin/format";
import { blogConfigured, listArticleRuns, listPendingArticles, listWaitlist } from "@/lib/blog/admin";

export const metadata: Metadata = { title: "Blog — Admin STD35" };

/** Admin : articles écrits par Claude en attente de validation, lancements, liste d'attente (le layout a vérifié l'accès). */
export default async function AdminBlogPage() {
  const env = await getEnv();
  const configured = blogConfigured(env);
  const [pending, runs, waitlist] = await Promise.all([
    configured ? listPendingArticles(env) : Promise.resolve({ prs: [], error: null }),
    configured ? listArticleRuns(env) : Promise.resolve([]),
    listWaitlist(env.DB),
  ]);

  return (
    <BlogView
      configured={configured}
      error={pending.error}
      articles={pending.prs.map((pr) => ({
        number: pr.number,
        slug: pr.slug,
        url: pr.url,
        ago: adminAgo(pr.createdAt),
        updatedAgo: pr.updatedAt !== pr.createdAt ? adminAgo(pr.updatedAt) : "",
        titre: pr.article?.titre ?? pr.title.replace(/^Article : /, ""),
        description: pr.article?.description ?? "",
        cible: pr.article?.cible ?? null,
        motCle: pr.article?.motCle ?? "",
        mots: pr.article?.mots ?? 0,
        image: pr.article?.image ?? null,
        imageAlt: pr.article?.imageAlt ?? "",
        error: pr.articleError,
      }))}
      runs={runs.map((r) => ({
        id: r.id,
        status: r.status,
        conclusion: r.conclusion,
        event: r.event,
        title: r.title,
        url: r.url,
        when: adminDateTime(r.createdAt),
      }))}
      waitlist={waitlist.map((w) => ({ ...w, when: adminDateTime(w.createdAt) }))}
    />
  );
}
