import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Dashboard, type RouteKey, ROUTES } from "@/components/espace/dashboard/dashboard";
import { site } from "@/config/site";
import { createClient } from "@/lib/supabase/server";
import { EMPTY_CONTENT, type Business, type ChangeRequest, type Site, type SiteContent, type Subscription } from "@/lib/espace";

export const metadata: Metadata = { title: `Mon espace — ${site.name}` };

export default async function DashboardPage({ searchParams }: PageProps<"/dashboard">) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/connexion?next=/dashboard");

  const { data: business } = await supabase
    .from("businesses")
    .select("id, name, activity, city, address, phone, current_website")
    .maybeSingle<Business>();
  if (!business) redirect("/bienvenue");

  const [siteRes, contentRes, requestsRes, subRes] = await Promise.all([
    supabase
      .from("sites")
      .select("status, style, preview_url, live_url, domain, founder, admin_note, content_submitted_at, validated_at, launched_at")
      .eq("business_id", business.id)
      .maybeSingle<Site>(),
    supabase
      .from("site_content")
      .select("description, hours, menu, links, style_wish, colors, notes, logo_path, photo_paths, menu_paths, updated_at")
      .eq("business_id", business.id)
      .maybeSingle<SiteContent>(),
    supabase
      .from("change_requests")
      .select("id, kind, message, status, created_at, done_at")
      .eq("business_id", business.id)
      .order("created_at", { ascending: false })
      .returns<ChangeRequest[]>(),
    supabase.from("subscriptions").select("status, current_period_end, commitment_end").eq("business_id", business.id).maybeSingle<Subscription>(),
  ]);

  const params = await searchParams;
  const route = (ROUTES as readonly string[]).includes(String(params.route)) ? (params.route as RouteKey) : "overview";

  return (
    <Dashboard
      user={{ id: user.id, email: user.email ?? "", fullName: String(user.user_metadata?.full_name ?? "") }}
      business={business}
      site={siteRes.data ?? fallbackSite}
      content={contentRes.data ?? null}
      emptyContent={EMPTY_CONTENT}
      requests={requestsRes.data ?? []}
      subscription={subRes.data ?? null}
      initialRoute={route}
      welcome={params.welcome === "1"}
    />
  );
}

/** Si la ligne de suivi manque (ne devrait pas arriver, créée par trigger). */
const fallbackSite: Site = {
  status: "attente_contenu",
  style: null,
  preview_url: null,
  live_url: null,
  domain: null,
  founder: false,
  admin_note: null,
  content_submitted_at: null,
  validated_at: null,
  launched_at: null,
};
