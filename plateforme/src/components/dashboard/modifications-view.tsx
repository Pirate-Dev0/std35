"use client";

import { useRef, useState } from "react";
import {
  Check,
  CheckCircle2,
  Clock,
  Paperclip,
  Send,
  Sparkles,
  X,
} from "lucide-react";
import { NEXT_QUOTA_RESET_LABEL } from "@/lib/dashboard/mock-data";
import { useDashboard } from "@/lib/dashboard/store";
import type { ModificationCategory } from "@/lib/dashboard/types";
import { cn } from "@/lib/utils";
import {
  MODIFICATION_CATEGORY_META,
  MODIFICATION_STATUS_META,
} from "./status-meta";

const STANDARD_CATEGORIES: ModificationCategory[] = [
  "menu",
  "horaires",
  "photos",
  "coordonnees",
];

export function ModificationsView() {
  const {
    state,
    quotaUsedThisMonth,
    quotaRemainingThisMonth,
    submitModification,
  } = useDashboard();

  const isPreviewStage = state.client.siteStatus === "preview_ready";
  const previewRevisionsLeft = Math.max(
    0,
    state.client.previewRevisionsMax - state.client.previewRevisionsUsed
  );

  const [category, setCategory] = useState<ModificationCategory>(
    isPreviewStage && previewRevisionsLeft > 0 ? "retouche_apercu" : "menu"
  );
  const [title, setTitle] = useState("");
  const [details, setDetails] = useState("");
  const [attachments, setAttachments] = useState<string[]>([]);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const availableCategories: ModificationCategory[] = isPreviewStage
    ? ["retouche_apercu", ...STANDARD_CATEGORIES]
    : STANDARD_CATEGORIES;

  const isSelectedQuotaBlocked =
    category === "retouche_apercu"
      ? previewRevisionsLeft <= 0
      : quotaRemainingThisMonth <= 0;

  function handleAttach(e: React.ChangeEvent<HTMLInputElement>) {
    const files = e.target.files;
    if (!files) return;
    const names = Array.from(files).map((f) => f.name);
    setAttachments((prev) => Array.from(new Set([...prev, ...names])));
    e.target.value = "";
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim() || !details.trim()) {
      setFeedback({
        type: "error",
        message: "Merci d'indiquer un titre court et le détail de la modification souhaitée.",
      });
      return;
    }

    const res = submitModification({
      category,
      title,
      details,
      attachments,
    });

    if (!res.ok) {
      setFeedback({
        type: "error",
        message: res.error ?? "Impossible d'envoyer cette demande.",
      });
      return;
    }

    setTitle("");
    setDetails("");
    setAttachments([]);
    setFeedback({
      type: "success",
      message:
        "Demande envoyée ! Nous la traitons généralement en moins de 24 h ouvrées.",
    });
  }

  return (
    <div className="space-y-6">
      {/* Bandeau quota mensuel */}
      <section className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <div className="rounded-2xl border border-neutral-200/80 bg-white p-5 shadow-[0_1px_2px_rgba(16,24,40,0.03)] md:col-span-2">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="text-[12px] font-medium text-neutral-500">
                Compteur mensuel inclus dans votre forfait
              </p>
              <div className="mt-1.5 flex items-baseline gap-2.5">
                <span className="text-[28px] font-semibold tracking-[-0.03em] text-neutral-950 tabular-nums">
                  {quotaRemainingThisMonth} / 1
                </span>
                <span
                  className={cn(
                    "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[12px] font-medium",
                    quotaRemainingThisMonth > 0
                      ? "bg-emerald-50 text-emerald-700"
                      : "bg-neutral-100 text-neutral-600"
                  )}
                >
                  {quotaRemainingThisMonth > 0
                    ? "Modification disponible ce mois-ci"
                    : "Utilisée ce mois-ci"}
                </span>
              </div>
              <p className="mt-1.5 text-[13px] text-neutral-500">
                {quotaUsedThisMonth} utilisée ce mois-ci · Remise à zéro automatique le{" "}
                <span className="font-medium text-neutral-800">
                  {NEXT_QUOTA_RESET_LABEL}
                </span>
                .
              </p>
            </div>

            {isPreviewStage && (
              <div className="rounded-xl border border-indigo-200/80 bg-indigo-50/70 px-3.5 py-2.5 text-right">
                <p className="text-[11px] font-semibold text-indigo-700 uppercase">
                  Phase d&apos;aperçu
                </p>
                <p className="mt-0.5 text-[14px] font-semibold text-indigo-950 tabular-nums">
                  {previewRevisionsLeft} / {state.client.previewRevisionsMax} retouches
                </p>
                <p className="text-[11.5px] text-indigo-700/80">
                  Hors quota mensuel
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Rappel périmètre inclus */}
        <div className="rounded-2xl border border-neutral-200/80 bg-white p-5 shadow-[0_1px_2px_rgba(16,24,40,0.03)]">
          <p className="text-[13px] font-semibold text-neutral-950">
            Inclus chaque mois
          </p>
          <ul className="mt-2.5 space-y-1.5 text-[12.5px] text-neutral-600">
            <li className="flex items-center gap-2">
              <Check className="size-3.5 shrink-0 text-emerald-600" />
              Changement de menu, plats ou tarifs
            </li>
            <li className="flex items-center gap-2">
              <Check className="size-3.5 shrink-0 text-emerald-600" />
              Mise à jour d&apos;horaires ou fermetures
            </li>
            <li className="flex items-center gap-2">
              <Check className="size-3.5 shrink-0 text-emerald-600" />
              Ajout / remplacement de photos réelles
            </li>
          </ul>
          <p className="mt-3 border-t border-neutral-100 pt-2.5 text-[11.5px] text-neutral-400">
            Hors forfait : refonte complète, création de logo, rédaction longue.
          </p>
        </div>
      </section>

      {/* Formulaire + Historique */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Formulaire de nouvelle demande */}
        <section className="rounded-2xl border border-neutral-200/80 bg-white p-6 shadow-[0_1px_2px_rgba(16,24,40,0.03)] lg:col-span-5">
          <h2 className="text-[15.5px] font-semibold text-neutral-950">
            Nouvelle demande
          </h2>
          <p className="mt-0.5 text-[13px] text-neutral-500">
            Décrivez simplement ce que vous voulez changer, on s&apos;occupe de la mise en ligne.
          </p>

          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            <div className="space-y-2">
              <label className="text-[13px] font-medium text-neutral-700">
                Type de modification
              </label>
              <div className="grid grid-cols-2 gap-2">
                {availableCategories.map((cat) => {
                  const meta = MODIFICATION_CATEGORY_META[cat];
                  const selected = category === cat;
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setCategory(cat)}
                      className={cn(
                        "rounded-xl border px-3 py-2.5 text-left transition-colors",
                        selected
                          ? "border-neutral-900 bg-neutral-900 text-white"
                          : "border-neutral-200 bg-[#fafafa] text-neutral-800 hover:border-neutral-300 hover:bg-white"
                      )}
                    >
                      <p className="text-[12.5px] font-semibold">{meta.label}</p>
                    </button>
                  );
                })}
              </div>
              <p className="text-[12px] text-neutral-500">
                {MODIFICATION_CATEGORY_META[category].helper}
              </p>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="mod-title"
                className="text-[13px] font-medium text-neutral-700"
              >
                Objet court
              </label>
              <input
                id="mod-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Ex. Horaires des fêtes de fin d'année"
                disabled={isSelectedQuotaBlocked}
                className="h-10 w-full rounded-xl border border-neutral-200 bg-white px-3.5 text-[13.5px] text-neutral-950 placeholder:text-neutral-400 outline-none focus:border-neutral-900 focus:ring-2 focus:ring-neutral-900/10 disabled:bg-neutral-50"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="mod-details"
                className="text-[13px] font-medium text-neutral-700"
              >
                Détails précis
              </label>
              <textarea
                id="mod-details"
                rows={4}
                value={details}
                onChange={(e) => setDetails(e.target.value)}
                placeholder="Indiquez les nouveaux prix, créneaux ou textes exacts à afficher..."
                disabled={isSelectedQuotaBlocked}
                className="w-full rounded-xl border border-neutral-200 bg-white p-3.5 text-[13.5px] leading-relaxed text-neutral-950 placeholder:text-neutral-400 outline-none focus:border-neutral-900 focus:ring-2 focus:ring-neutral-900/10 disabled:bg-neutral-50"
              />
            </div>

            {/* Pièces jointes */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[12.5px] font-medium text-neutral-700">
                  Photos ou carte jointes (optionnel)
                </span>
                <button
                  type="button"
                  disabled={isSelectedQuotaBlocked}
                  onClick={() => fileRef.current?.click()}
                  className="inline-flex items-center gap-1 text-[12.5px] font-medium text-neutral-700 hover:text-neutral-950 disabled:opacity-40"
                >
                  <Paperclip className="size-3.5" />
                  Ajouter un fichier
                </button>
                <input
                  ref={fileRef}
                  type="file"
                  multiple
                  accept="image/*,.pdf"
                  onChange={handleAttach}
                  className="hidden"
                />
              </div>

              {attachments.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {attachments.map((name) => (
                    <span
                      key={name}
                      className="inline-flex items-center gap-1 rounded-md border border-neutral-200 bg-[#fafafa] px-2 py-1 text-[12px] text-neutral-700"
                    >
                      <Paperclip className="size-3 text-neutral-400" />
                      {name}
                      <button
                        type="button"
                        onClick={() =>
                          setAttachments((prev) => prev.filter((item) => item !== name))
                        }
                        className="ml-0.5 text-neutral-400 hover:text-neutral-800"
                      >
                        <X className="size-3" />
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>

            {feedback && (
              <div
                className={cn(
                  "flex items-start gap-2 rounded-xl border px-3.5 py-2.5 text-[12.5px]",
                  feedback.type === "success"
                    ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                    : "border-rose-200 bg-rose-50 text-rose-800"
                )}
              >
                {feedback.type === "success" && (
                  <CheckCircle2 className="mt-0.5 size-4 shrink-0" />
                )}
                <span>{feedback.message}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={isSelectedQuotaBlocked}
              className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-neutral-900 px-4 text-[13.5px] font-medium text-white shadow-xs transition-colors hover:bg-neutral-800 disabled:cursor-not-allowed disabled:bg-neutral-200 disabled:text-neutral-500"
            >
              <Send className="size-3.5" />
              {isSelectedQuotaBlocked
                ? `Quota utilisé — disponible le ${NEXT_QUOTA_RESET_LABEL}`
                : "Envoyer la modification"}
            </button>
          </form>
        </section>

        {/* Historique des demandes */}
        <section className="rounded-2xl border border-neutral-200/80 bg-white shadow-[0_1px_2px_rgba(16,24,40,0.03)] lg:col-span-7">
          <div className="flex items-center justify-between border-b border-neutral-200/80 px-6 py-4">
            <div>
              <h2 className="text-[15.5px] font-semibold text-neutral-950">
                Historique des demandes
              </h2>
              <p className="text-[12.5px] text-neutral-500">
                Suivez l&apos;avancement et le temps de mise en ligne de chaque demande.
              </p>
            </div>
            <span className="rounded-full bg-neutral-100 px-2.5 py-0.5 text-[12px] font-medium text-neutral-600 tabular-nums">
              {state.modifications.length} au total
            </span>
          </div>

          <div className="divide-y divide-neutral-100">
            {state.modifications.map((item) => {
              const catMeta = MODIFICATION_CATEGORY_META[item.category];
              const statusMeta = MODIFICATION_STATUS_META[item.status];
              return (
                <article key={item.id} className="space-y-2.5 px-6 py-4">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={cn(
                            "rounded-md border px-2 py-0.5 text-[11px] font-medium",
                            catMeta.badgeClass
                          )}
                        >
                          {catMeta.label}
                        </span>
                        {!item.countsTowardQuota && (
                          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-indigo-600">
                            <Sparkles className="size-3" />
                            Hors quota
                          </span>
                        )}
                      </div>
                      <h3 className="text-[14px] font-semibold text-neutral-950">
                        {item.title}
                      </h3>
                    </div>

                    <span
                      className={cn(
                        "inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11.5px] font-medium",
                        statusMeta.badgeClass
                      )}
                    >
                      <span
                        className={cn("size-1.5 rounded-full", statusMeta.dotClass)}
                      />
                      {statusMeta.label}
                    </span>
                  </div>

                  <p className="text-[13px] leading-relaxed text-neutral-600">
                    {item.details}
                  </p>

                  {item.attachments.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {item.attachments.map((file) => (
                        <span
                          key={file}
                          className="inline-flex items-center gap-1 rounded-md border border-neutral-200 bg-[#fafafa] px-2 py-0.5 text-[11.5px] text-neutral-600"
                        >
                          <Paperclip className="size-3 text-neutral-400" />
                          {file}
                        </span>
                      ))}
                    </div>
                  )}

                  {item.adminNote && (
                    <div className="rounded-xl border border-neutral-200/70 bg-[#fafafa] px-3.5 py-2 text-[12.5px] text-neutral-700">
                      <span className="font-medium text-neutral-900">
                        Retour STD35 :
                      </span>{" "}
                      {item.adminNote}
                    </div>
                  )}

                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11.5px] text-neutral-400">
                    <span>Envoyée : {item.createdAt}</span>
                    {item.turnaroundMinutes !== null && (
                      <span className="inline-flex items-center gap-1 font-medium text-emerald-700">
                        <Clock className="size-3" />
                        Mise en ligne en {item.turnaroundMinutes} min
                      </span>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}
