"use client";

import { useRef, useState } from "react";
import { AlertCircle, Paperclip, Send, X } from "lucide-react";
import { NEXT_QUOTA_RESET_LABEL } from "@/lib/dashboard/mock-data";
import { useDashboard } from "@/lib/dashboard/store";
import type { ModificationCategory } from "@/lib/dashboard/types";
import { cn } from "@/lib/utils";
import { MODIFICATION_CATEGORY_META } from "./status-meta";
import { buttonClass, FieldLabel, inputClass, Notice, textareaClass } from "./ui";

const STANDARD_CATEGORIES: ModificationCategory[] = ["menu", "horaires", "photos", "coordonnees"];

/** Formulaire « Nouvelle demande », affiché dans la modale ouverte depuis n'importe quelle page. */
export function ModificationForm({
  initialCategory,
  onSubmitted,
}: {
  initialCategory?: ModificationCategory;
  onSubmitted: () => void;
}) {
  const { state, quotaRemainingThisMonth, submitModification } = useDashboard();

  const isPreviewStage = state.client.siteStatus === "preview_ready";
  const previewRevisionsLeft = Math.max(
    0,
    state.client.previewRevisionsMax - state.client.previewRevisionsUsed
  );
  const availableCategories: ModificationCategory[] = isPreviewStage
    ? ["retouche_apercu", ...STANDARD_CATEGORIES]
    : STANDARD_CATEGORIES;

  const [category, setCategory] = useState<ModificationCategory>(
    initialCategory && availableCategories.includes(initialCategory)
      ? initialCategory
      : isPreviewStage && previewRevisionsLeft > 0
        ? "retouche_apercu"
        : "menu"
  );
  const [title, setTitle] = useState("");
  const [details, setDetails] = useState("");
  const [attachments, setAttachments] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const blocked =
    category === "retouche_apercu" ? previewRevisionsLeft <= 0 : quotaRemainingThisMonth <= 0;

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
      setError("Indiquez un objet court et le détail de la modification souhaitée.");
      return;
    }
    const res = submitModification({ category, title, details, attachments });
    if (!res.ok) {
      setError(res.error ?? "Impossible d'envoyer cette demande.");
      return;
    }
    onSubmitted();
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {blocked && (
        <Notice tone="accent">
          {category === "retouche_apercu"
            ? "Les retouches d'aperçu incluses ont toutes été utilisées."
            : `Votre modification du mois est déjà utilisée. Prochaine disponible le ${NEXT_QUOTA_RESET_LABEL}.`}
        </Notice>
      )}

      <div>
        <FieldLabel>Type de modification</FieldLabel>
        <div className="grid grid-cols-2 gap-2.5">
          {availableCategories.map((cat) => {
            const selected = category === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                aria-pressed={selected}
                className={cn(
                  "h-11 rounded-[12px] border px-3 text-left text-[13px] transition-all",
                  selected
                    ? "border-dash-accent bg-dash-card font-semibold text-dash-fg ring-[3px] ring-dash-accent/12"
                    : "border-dash-line bg-dash-card font-medium text-dash-fg-2 hover:border-dash-line-strong"
                )}
              >
                {MODIFICATION_CATEGORY_META[cat].label}
              </button>
            );
          })}
        </div>
        <p className="mt-2 text-[12px] text-dash-muted">{MODIFICATION_CATEGORY_META[category].helper}</p>
      </div>

      <div>
        <FieldLabel htmlFor="mod-title">Objet</FieldLabel>
        <input
          id="mod-title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Ex. Fermeture du 24 au 26 décembre"
          disabled={blocked}
          className={inputClass}
        />
      </div>

      <div>
        <FieldLabel htmlFor="mod-details">Détails</FieldLabel>
        <textarea
          id="mod-details"
          rows={4}
          value={details}
          onChange={(e) => setDetails(e.target.value)}
          placeholder="Indiquez les nouveaux prix, créneaux ou textes exacts à afficher…"
          disabled={blocked}
          className={textareaClass}
        />
      </div>

      <div>
        <div className="flex items-center justify-between">
          <span className="text-[12.5px] font-medium text-dash-muted">Fichiers joints (optionnel)</span>
          <button
            type="button"
            disabled={blocked}
            onClick={() => fileRef.current?.click()}
            className={buttonClass("ghost", "sm")}
          >
            <Paperclip className="size-3.5" />
            Joindre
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
          <div className="mt-2 flex flex-wrap gap-1.5">
            {attachments.map((name) => (
              <span
                key={name}
                className="inline-flex items-center gap-1 rounded-[8px] bg-dash-subtle px-2 py-1 text-[12px] text-dash-fg-2"
              >
                <Paperclip className="size-3 text-dash-faint" />
                {name}
                <button
                  type="button"
                  onClick={() => setAttachments((prev) => prev.filter((item) => item !== name))}
                  aria-label={`Retirer ${name}`}
                  className="ml-0.5 text-dash-faint hover:text-dash-fg"
                >
                  <X className="size-3" />
                </button>
              </span>
            ))}
          </div>
        )}
      </div>

      {error && (
        <Notice tone="danger">
          <AlertCircle className="mt-0.5 size-4 shrink-0" />
          <span>{error}</span>
        </Notice>
      )}

      <button type="submit" disabled={blocked} className={cn(buttonClass("primary"), "w-full")}>
        <Send className="size-4" />
        {blocked ? `Disponible le ${NEXT_QUOTA_RESET_LABEL}` : "Envoyer la demande"}
      </button>
    </form>
  );
}
