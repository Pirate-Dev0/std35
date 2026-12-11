import { notFound } from "next/navigation";
import { ClientView } from "@/components/admin/client-view";
import { adminDate, adminDateTime, fileSize } from "@/lib/admin/format";
import { getClientDetail } from "@/lib/admin/server";
import { getEnv } from "@/lib/auth/server";
import { getBuild, toBuildItem } from "@/lib/sites/admin";
import type { BusinessType, MenuCategory, OpeningHour } from "@/lib/dashboard/types";

function parseJson<T>(value: string | null | undefined, fallback: T): T {
  try {
    return value ? (JSON.parse(value) as T) : fallback;
  } catch {
    return fallback;
  }
}

/** Admin : la fiche complète d'un client (le layout a déjà vérifié l'accès). */
export default async function AdminClientPage({ params }: PageProps<"/admin/clients/[id]">) {
  const { id } = await params;
  const env = await getEnv();
  const detail = await getClientDetail(env.DB, id);
  if (!detail) notFound();
  const { client, content, media, modifications, activity } = detail;
  const buildRow = await getBuild(env.DB, id);
  const build = buildRow ? await toBuildItem(env, buildRow) : null;

  return (
    <div className="rounded-[14px] border border-dash-line bg-dash-card p-4 sm:p-6 lg:p-8">
      <ClientView
        build={build}
        client={{
          id: client.id,
          businessName: client.business_name,
          businessType: client.business_type as BusinessType,
          city: client.city,
          ownerName: client.owner_name,
          email: client.email,
          emailVerified: client.email_verified === 1,
          createdAt: adminDate(client.created_at),
          status: client.site_status,
          previewUrl: client.preview_url ?? "",
          liveDomain: client.live_domain ?? "",
          sslActive: client.ssl_active === 1,
          previewRevisionsUsed: client.preview_revisions_used,
          previewRevisionsMax: client.preview_revisions_max,
          commitmentStartDate: client.commitment_start_date ?? "",
          nextBillingDate: client.next_billing_date ?? "",
          paymentMethodLabel: client.payment_method_label ?? "",
          plan: client.plan,
          monthlyPrice: client.monthly_price_ht_cents / 100,
        }}
        content={
          content && {
            tagline: content.tagline,
            shortDescription: content.short_description,
            phone: content.phone,
            address: content.address,
            googleMapsUrl: content.google_maps_url,
            bookingUrl: content.booking_url,
            instagramHandle: content.instagram_handle,
            primaryCtaLabel: content.primary_cta_label,
            hours: parseJson<OpeningHour[]>(content.hours_json, []),
            menu: parseJson<MenuCategory[]>(content.menu_json, []),
            extraNotes: content.extra_notes,
            submittedAt: adminDateTime(content.submitted_at),
            updatedAt: adminDateTime(content.updated_at),
          }
        }
        modifications={modifications.map((m) => ({
          id: m.id,
          title: m.title,
          details: m.details,
          status: m.status,
          isPreviewRevision: m.category === "retouche_apercu",
          attachments: parseJson<string[]>(m.attachment_names_json, []),
          adminNote: m.admin_note ?? "",
          createdAt: adminDateTime(m.created_at),
          completedAt: adminDateTime(m.completed_at),
          turnaroundMinutes: m.turnaround_minutes,
        }))}
        files={media.map((f) => ({
          id: f.id,
          kind: f.kind,
          filename: f.filename,
          size: fileSize(f.size_bytes),
          createdAt: adminDate(f.created_at),
        }))}
        activity={activity.map((a) => ({
          id: a.id,
          title: a.title,
          description: a.description,
          createdAt: adminDateTime(a.created_at),
        }))}
      />
    </div>
  );
}
