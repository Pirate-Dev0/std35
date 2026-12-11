"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowUpRight, FileText, Mail, Phone } from "lucide-react";
import { BUSINESS_LABELS } from "@/lib/dashboard/constants";
import type { BusinessType, MenuCategory, ModificationStatus, OpeningHour } from "@/lib/dashboard/types";
import type { AdminSiteStatus } from "@/lib/admin/server";
import { cn } from "@/lib/utils";
import { MODIFICATION_STATUS_META } from "@/components/dashboard/status-meta";
import { plural } from "@/components/dashboard/format";
import {
  Badge,
  buttonClass,
  DataList,
  EmptyState,
  FieldLabel,
  inputClass,
  Notice,
  PageHeader,
  Section,
  Switch,
  textareaClass,
} from "@/components/dashboard/ui";
import type { AdminBuildItem } from "@/lib/sites/admin";
import { ADMIN_STATUS_META, ADMIN_STATUS_ORDER } from "./status";
import { BuildCard, isActive, useBuildPolling } from "./build-card";

export interface AdminClientDetail {
  id: string;
  businessName: string;
  businessType: BusinessType;
  city: string;
  ownerName: string;
  email: string;
  emailVerified: boolean;
  createdAt: string;
  status: AdminSiteStatus;
  previewUrl: string;
  liveDomain: string;
  sslActive: boolean;
  previewRevisionsUsed: number;
  previewRevisionsMax: number;
  commitmentStartDate: string;
  nextBillingDate: string;
  paymentMethodLabel: string;
  plan: string;
  monthlyPrice: number;
}

export interface AdminContent {
  tagline: string;
  shortDescription: string;
  phone: string;
  address: string;
  googleMapsUrl: string;
  bookingUrl: string;
  instagramHandle: string;
  primaryCtaLabel: string;
  hours: OpeningHour[];
  menu: MenuCategory[];
  extraNotes: string;
  submittedAt: string;
  updatedAt: string;
}

export interface AdminModification {
  id: string;
  title: string;
  details: string;
  status: ModificationStatus;
  isPreviewRevision: boolean;
  attachments: string[];
  adminNote: string;
  createdAt: string;
  completedAt: string;
  turnaroundMinutes: number | null;
}

export interface AdminFile {
  id: string;
  kind: string;
  filename: string;
  size: string;
  createdAt: string;
}

export interface AdminActivity {
  id: string;
  title: string;
  description: string;
  createdAt: string;
}

const FILE_KINDS: Record<string, string> = {
  logo: "Logo",
  photo: "Photo",
  menu_pdf: "Carte PDF",
  modification_attachment: "Pièce jointe",
};

async function patch(url: string, body: unknown): Promise<string | null> {
  try {
    const response = await fetch(url, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const data = (await response.json().catch(() => null)) as { ok?: boolean; error?: string } | null;
    if (!response.ok || !data?.ok) return data?.error ?? "Enregistrement impossible. Réessayez.";
    return null;
  } catch {
    return "Pas de connexion internet. Réessayez.";
  }
}

export function ClientView({
  build,
  client,
  content,
  modifications,
  files,
  activity,
}: {
  build: AdminBuildItem | null;
  client: AdminClientDetail;
  content: AdminContent | null;
  modifications: AdminModification[];
  files: AdminFile[];
  activity: AdminActivity[];
}) {
  const siteUrl = client.status === "live" && client.liveDomain ? `https://${client.liveDomain}` : client.previewUrl;
  const open = modifications.filter((m) => m.status !== "done");
  const done = modifications.filter((m) => m.status === "done");
  useBuildPolling(Boolean(build && isActive(build.state, build.stuck)));

  return (
    <div className="space-y-8">
      <Link
        href="/admin/clients"
        className="inline-flex items-center gap-1.5 text-meta font-medium text-dash-muted hover:text-dash-fg"
      >
        <ArrowLeft className="size-3.5" />
        Tous les clients
      </Link>

      <PageHeader
        title={client.businessName}
        subtitle={
          <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <Badge tone={ADMIN_STATUS_META[client.status].tone} dot>
              {ADMIN_STATUS_META[client.status].label}
            </Badge>
            <span>
              {BUSINESS_LABELS[client.businessType]} · {client.city} · inscrit le {client.createdAt}
            </span>
          </span>
        }
        actions={
          <>
            <a href={`mailto:${client.email}`} className={buttonClass("secondary")}>
              <Mail className="size-4" />
              Écrire
            </a>
            {siteUrl && (
              <a href={siteUrl} target="_blank" rel="noopener noreferrer" className={buttonClass("secondary")}>
                Voir le site
                <ArrowUpRight className="size-4" />
              </a>
            )}
          </>
        }
      />

      <div className="grid grid-cols-1 gap-x-10 gap-y-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div className="min-w-0 space-y-10">
          {build && (
            <div id="creation" className="scroll-mt-24">
              <Section
                title="Création par Claude"
                hint={
                  <>
                    Tout le suivi est aussi dans{" "}
                    <Link href="/admin/creations" className="underline underline-offset-4">
                      Créations Claude
                    </Link>
                    .
                  </>
                }
              >
                <BuildCard build={build} />
              </Section>
            </div>
          )}

          <SiteForm client={client} />

          <div id="demandes" className="scroll-mt-24">
          <Section
            title="Demandes de modification"
            hint={
              open.length > 0
                ? `${open.length} ${plural(open.length, "demande")} à traiter. Le client voit l'état et votre note.`
                : "Rien à traiter."
            }
          >
            {modifications.length === 0 ? (
              <EmptyState title="Aucune demande pour l'instant." className="py-2" />
            ) : (
              <div className="space-y-3">
                {open.map((m) => (
                  <ModificationCard key={m.id} modification={m} />
                ))}
                {done.length > 0 && (
                  <details className="group">
                    <summary className="cursor-pointer py-2 text-ui font-semibold text-dash-muted hover:text-dash-fg">
                      {done.length} {plural(done.length, "demande faite", "demandes faites")}
                    </summary>
                    <div className="mt-2 space-y-3">
                      {done.map((m) => (
                        <ModificationCard key={m.id} modification={m} />
                      ))}
                    </div>
                  </details>
                )}
              </div>
            )}
          </Section>
          </div>
        </div>

        <div className="min-w-0 space-y-10">
          <Section title="Contact">
            <DataList
              items={[
                { label: "Gérant", value: client.ownerName },
                {
                  label: "E-mail",
                  value: (
                    <span>
                      <a href={`mailto:${client.email}`} className="underline underline-offset-4">
                        {client.email}
                      </a>
                      <span className="text-dash-muted"> · {client.emailVerified ? "confirmé" : "non confirmé"}</span>
                    </span>
                  ),
                },
                {
                  label: "Téléphone",
                  value: content?.phone ? (
                    <a href={`tel:${content.phone.replace(/\s/g, "")}`} className="inline-flex items-center gap-1.5">
                      <Phone className="size-3.5 text-dash-muted" />
                      {content.phone}
                    </a>
                  ) : (
                    "—"
                  ),
                },
                {
                  label: "Forfait",
                  value: `${client.plan === "fondateur" ? "Fondateur" : "Standard"} · ${client.monthlyPrice} € HT / mois`,
                },
              ]}
            />
          </Section>

          <ContentSection content={content} />

          <Section title="Fichiers" hint={files.length === 0 ? "Aucun fichier envoyé." : undefined}>
            {files.length > 0 && (
              <ul className="divide-y divide-dash-line">
                {files.map((f) => (
                  <li key={f.id} className="flex items-center gap-3 py-2.5">
                    <FileText className="size-4 shrink-0 text-dash-muted" />
                    <div className="min-w-0 flex-1">
                      <a
                        href={`/api/admin/media/${f.id}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="block truncate text-ui font-medium text-dash-fg underline-offset-4 hover:underline"
                      >
                        {f.filename}
                      </a>
                      <p className="text-meta text-dash-muted">
                        {FILE_KINDS[f.kind] ?? f.kind} · {f.size} · {f.createdAt}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Section>

          <Section title="Activité" hint="Ce que le client voit dans « Aujourd'hui » de sa vue d'ensemble.">
            {activity.length === 0 ? (
              <EmptyState title="Rien pour l'instant." className="py-2" />
            ) : (
              <ul className="space-y-3">
                {activity.map((a) => (
                  <li key={a.id}>
                    <p className="text-ui font-medium text-dash-fg">{a.title}</p>
                    <p className="text-meta text-dash-muted">
                      {a.createdAt} · {a.description}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </Section>
        </div>
      </div>
    </div>
  );
}

/* ───────── État du site et abonnement ───────── */

function SiteForm({ client }: { client: AdminClientDetail }) {
  const router = useRouter();
  const [status, setStatus] = useState<AdminSiteStatus>(client.status);
  const [previewUrl, setPreviewUrl] = useState(client.previewUrl);
  const [liveDomain, setLiveDomain] = useState(client.liveDomain);
  const [sslActive, setSslActive] = useState(client.sslActive);
  const [revisions, setRevisions] = useState(client.previewRevisionsUsed);
  const [commitmentStartDate, setCommitmentStartDate] = useState(client.commitmentStartDate);
  const [nextBillingDate, setNextBillingDate] = useState(client.nextBillingDate);
  const [paymentMethodLabel, setPaymentMethodLabel] = useState(client.paymentMethodLabel);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ tone: "ok" | "danger"; text: string } | null>(null);

  const statusChanged = status !== client.status;
  const notifies = statusChanged && (status === "preview_ready" || status === "live");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setMessage(null);
    const error = await patch(`/api/admin/clients/${client.id}`, {
      siteStatus: status,
      previewUrl,
      liveDomain,
      sslActive,
      previewRevisionsUsed: revisions,
      commitmentStartDate,
      nextBillingDate,
      paymentMethodLabel,
    });
    setSaving(false);
    if (error) {
      setMessage({ tone: "danger", text: error });
      return;
    }
    setMessage({
      tone: "ok",
      text: notifies ? "Enregistré. Le client est prévenu (activité + email)." : "Enregistré.",
    });
    router.refresh();
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-10">
      <Section title="État du site" hint="Le client voit le changement tout de suite dans son espace.">
        <div className="space-y-4">
          <div>
            <FieldLabel htmlFor="status">Étape</FieldLabel>
            <select
              id="status"
              value={status}
              onChange={(e) => setStatus(e.target.value as AdminSiteStatus)}
              className={inputClass}
            >
              {ADMIN_STATUS_ORDER.map((s) => (
                <option key={s} value={s}>
                  {ADMIN_STATUS_META[s].label}
                </option>
              ))}
            </select>
            {notifies && (
              <p className="mt-1.5 text-meta text-dash-muted">
                En enregistrant, le client reçoit un email et une ligne dans son activité.
              </p>
            )}
          </div>
          <div>
            <FieldLabel htmlFor="previewUrl">Adresse de l&apos;aperçu</FieldLabel>
            <input
              id="previewUrl"
              value={previewUrl}
              onChange={(e) => setPreviewUrl(e.target.value)}
              placeholder="https://smash-et-braise.std35.com"
              inputMode="url"
              className={inputClass}
            />
          </div>
          <div>
            <FieldLabel htmlFor="liveDomain">Nom de domaine</FieldLabel>
            <input
              id="liveDomain"
              value={liveDomain}
              onChange={(e) => setLiveDomain(e.target.value)}
              placeholder="smash-et-braise.fr"
              className={inputClass}
            />
          </div>
          <div className="flex flex-wrap items-center gap-x-8 gap-y-4">
            <label className="flex items-center gap-3 text-ui font-medium text-dash-fg">
              <Switch checked={sslActive} onChange={setSslActive} label="HTTPS actif" />
              HTTPS actif
            </label>
            <div className="flex items-center gap-3">
              <label htmlFor="revisions" className="text-ui font-medium text-dash-fg">
                Retouches d&apos;aperçu utilisées
              </label>
              <input
                id="revisions"
                type="number"
                min={0}
                max={client.previewRevisionsMax}
                value={revisions}
                onChange={(e) => setRevisions(Number(e.target.value))}
                className={cn(inputClass, "w-16 text-center")}
              />
              <span className="text-ui text-dash-muted">sur {client.previewRevisionsMax}</span>
            </div>
          </div>
        </div>
      </Section>

      <Section
        title="Abonnement"
        hint="Rempli automatiquement par Stripe au paiement puis à chaque prélèvement. À corriger à la main seulement en cas de besoin (le prochain événement Stripe réécrit ces champs). Vide = pas encore démarré."
      >
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <FieldLabel htmlFor="commitmentStartDate">Début de l&apos;abonnement</FieldLabel>
            <input
              id="commitmentStartDate"
              type="date"
              value={commitmentStartDate}
              onChange={(e) => setCommitmentStartDate(e.target.value)}
              className={inputClass}
            />
          </div>
          <div>
            <FieldLabel htmlFor="nextBillingDate">Prochain prélèvement</FieldLabel>
            <input
              id="nextBillingDate"
              type="date"
              value={nextBillingDate}
              onChange={(e) => setNextBillingDate(e.target.value)}
              className={inputClass}
            />
          </div>
          <div className="sm:col-span-2">
            <FieldLabel htmlFor="paymentMethodLabel">Moyen de paiement</FieldLabel>
            <input
              id="paymentMethodLabel"
              value={paymentMethodLabel}
              onChange={(e) => setPaymentMethodLabel(e.target.value)}
              placeholder="Prélèvement SEPA · FR76 •••• 4521"
              className={inputClass}
            />
          </div>
        </div>
      </Section>

      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" disabled={saving} className={buttonClass("primary")}>
          {saving ? "Enregistrement…" : "Enregistrer"}
        </button>
        {message && <Notice tone={message.tone}>{message.text}</Notice>}
      </div>
    </form>
  );
}

/* ───────── Une demande de modification ───────── */

function ModificationCard({ modification: m }: { modification: AdminModification }) {
  const router = useRouter();
  const [note, setNote] = useState(m.adminNote);
  const [saving, setSaving] = useState<ModificationStatus | null>(null);
  const [error, setError] = useState<string | null>(null);
  const meta = MODIFICATION_STATUS_META[m.status];

  async function move(status: ModificationStatus) {
    setSaving(status);
    setError(null);
    const err = await patch(`/api/admin/modifications/${m.id}`, { status, adminNote: note });
    setSaving(null);
    if (err) {
      setError(err);
      return;
    }
    router.refresh();
  }

  return (
    <article className="rounded-[12px] border border-dash-line bg-dash-card p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <h3 className="text-ui font-semibold text-dash-fg">{m.title}</h3>
          <p className="text-meta text-dash-muted">
            {m.createdAt}
            {m.isPreviewRevision && " · retouche d'aperçu"}
            {m.completedAt && ` · faite le ${m.completedAt}`}
            {m.turnaroundMinutes !== null && ` (${formatTurnaround(m.turnaroundMinutes)})`}
          </p>
        </div>
        <Badge tone={meta.tone} dot>
          {meta.label}
        </Badge>
      </div>
      <p className="mt-3 text-ui whitespace-pre-wrap text-dash-fg">{m.details}</p>
      {m.attachments.length > 0 && (
        <p className="mt-2 text-meta text-dash-muted">Pièces jointes citées : {m.attachments.join(", ")}</p>
      )}

      <div className="mt-4">
        <FieldLabel htmlFor={`note-${m.id}`}>Note pour le client (facultatif)</FieldLabel>
        <textarea
          id={`note-${m.id}`}
          rows={2}
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Ex. Photo du burger remplacée en haut de la page."
          className={textareaClass}
        />
      </div>

      {error && (
        <div className="mt-3">
          <Notice tone="danger">{error}</Notice>
        </div>
      )}

      <div className="mt-3 flex flex-wrap gap-2">
        {m.status === "pending" && (
          <button
            type="button"
            onClick={() => move("in_progress")}
            disabled={saving !== null}
            className={buttonClass("secondary", "sm")}
          >
            {saving === "in_progress" ? "…" : "Prendre en charge"}
          </button>
        )}
        {m.status !== "done" ? (
          <button
            type="button"
            onClick={() => move("done")}
            disabled={saving !== null}
            className={buttonClass("primary", "sm")}
          >
            {saving === "done" ? "…" : "Marquer comme fait"}
          </button>
        ) : (
          <>
            <button
              type="button"
              onClick={() => move("done")}
              disabled={saving !== null}
              className={buttonClass("secondary", "sm")}
            >
              Enregistrer la note
            </button>
            <button
              type="button"
              onClick={() => move("in_progress")}
              disabled={saving !== null}
              className={buttonClass("ghost", "sm")}
            >
              Rouvrir
            </button>
          </>
        )}
      </div>
    </article>
  );
}

function formatTurnaround(minutes: number) {
  if (minutes < 60) return `en ${minutes} min`;
  const hours = Math.round(minutes / 60);
  if (hours < 48) return `en ${hours} h`;
  return `en ${Math.round(hours / 24)} jours`;
}

/* ───────── Contenu envoyé par le client ───────── */

function ContentSection({ content }: { content: AdminContent | null }) {
  if (!content) {
    return <Section title="Contenu envoyé" hint="Rien d'enregistré pour l'instant." />;
  }
  const openHours = content.hours.filter((h) => !h.closed && (h.lunch || h.dinner));
  const dash = (value: string) => value.trim() || "—";

  return (
    <Section
      title="Contenu envoyé"
      hint={
        content.submittedAt
          ? `Transmis le ${content.submittedAt} · dernière modification le ${content.updatedAt}.`
          : `Pas encore transmis · dernière modification le ${content.updatedAt}.`
      }
    >
      <DataList
        items={[
          { label: "Accroche", value: dash(content.tagline) },
          {
            label: "Description",
            value: <span className="whitespace-pre-wrap">{dash(content.shortDescription)}</span>,
          },
          {
            label: "Adresse",
            value: content.googleMapsUrl ? (
              <a
                href={content.googleMapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="underline underline-offset-4"
              >
                {dash(content.address)}
              </a>
            ) : (
              dash(content.address)
            ),
          },
          { label: "Réservation", value: dash(content.bookingUrl) },
          { label: "Instagram", value: dash(content.instagramHandle) },
          { label: "Bouton principal", value: dash(content.primaryCtaLabel) },
          {
            label: "Horaires",
            value:
              openHours.length === 0 ? (
                "—"
              ) : (
                <ul className="space-y-0.5">
                  {content.hours.map((h) => (
                    <li key={h.day} className="flex gap-3">
                      <span className="w-20 shrink-0 text-dash-muted">{h.day}</span>
                      <span className="tabular-nums">
                        {h.closed ? "Fermé" : [h.lunch, h.dinner].filter(Boolean).join(" · ") || "—"}
                      </span>
                    </li>
                  ))}
                </ul>
              ),
          },
          { label: "À savoir", value: <span className="whitespace-pre-wrap">{dash(content.extraNotes)}</span> },
        ]}
      />

      <div className="mt-6">
        <p className="text-ui font-semibold text-dash-fg">Carte</p>
        {content.menu.every((cat) => cat.items.length === 0) ? (
          <p className="mt-1 text-ui text-dash-muted">Aucun plat pour l&apos;instant.</p>
        ) : (
          <div className="mt-2 space-y-4">
            {content.menu
              .filter((cat) => cat.items.length > 0)
              .map((cat) => (
                <div key={cat.id}>
                  <p className="text-meta font-semibold tracking-wide text-dash-muted uppercase">{cat.title}</p>
                  <ul className="mt-1 divide-y divide-dash-line">
                    {cat.items.map((item) => (
                      <li key={item.id} className="flex items-baseline justify-between gap-4 py-1.5 text-ui">
                        <span className="min-w-0">
                          <span className="font-medium text-dash-fg">{item.name}</span>
                          {item.description && (
                            <span className="block text-meta text-dash-muted">{item.description}</span>
                          )}
                        </span>
                        <span className="shrink-0 font-semibold text-dash-fg tabular-nums">{item.price}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
          </div>
        )}
      </div>
    </Section>
  );
}
