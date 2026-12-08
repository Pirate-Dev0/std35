"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { AlertCircle, Paperclip, Send, X } from "lucide-react";
import { DAILY_MODIFICATION_LIMIT } from "@/lib/dashboard/constants";
import { useDashboard } from "@/lib/dashboard/store";
import { cn } from "@/lib/utils";
import { buttonClass, FieldLabel, inputClass, Notice, textareaClass } from "./ui";

/**
 * Formulaire « Demande de modification », affiché dans la modale ouverte depuis n'importe quelle page.
 * Il ne sert qu'aux changements de design ou de code du site : la carte, les horaires, les photos et les
 * coordonnées, le client les modifie lui-même dans son espace. Pas de choix de type, donc.
 */
export function ModificationForm({
  initialTitle,
  onSubmitted,
}: {
  initialTitle?: string;
  onSubmitted: () => void;
}) {
  const { state, quotaRemainingToday, submitModification } = useDashboard();

  const isPreviewStage = state.client.siteStatus === "preview_ready";
  const previewRevisionsLeft = Math.max(
    0,
    state.client.previewRevisionsMax - state.client.previewRevisionsUsed
  );
  // Pendant l'aperçu, la demande compte comme une retouche (hors quota) tant qu'il en reste.
  const category = isPreviewStage && previewRevisionsLeft > 0 ? "retouche_apercu" : "design";
  const [title, setTitle] = useState(initialTitle ?? "");
  const [details, setDetails] = useState("");
  const [attachments, setAttachments] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const blocked =
    category === "retouche_apercu" ? previewRevisionsLeft <= 0 : quotaRemainingToday <= 0;

  function handleAttach(e: React.ChangeEvent<HTMLInputElement>) {
    const files = e.target.files;
    if (!files) return;
    const names = Array.from(files).map((f) => f.name);
    setAttachments((prev) => Array.from(new Set([...prev, ...names])));
    e.target.value = "";
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (sending) return;
    if (!title.trim() || !details.trim()) {
      setError("Indiquez un objet court et le détail de la modification souhaitée.");
      return;
    }
    setSending(true);
    const res = await submitModification({ title, details, attachments });
    setSending(false);
    if (!res.ok) {
      setError(res.error ?? "Impossible d'envoyer cette demande.");
      return;
    }
    onSubmitted();
  }

  const inlineLink = "font-medium text-dash-fg underline decoration-dash-line-strong underline-offset-4 hover:decoration-current";

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {blocked && (
        <Notice tone="accent">
          {category === "retouche_apercu"
            ? "Les retouches d'aperçu incluses ont toutes été utilisées."
            : `Vos ${DAILY_MODIFICATION_LIMIT} demandes du jour sont envoyées. Le compteur repart à zéro à minuit.`}
        </Notice>
      )}

      <div className="space-y-2">
        <p className="text-ui text-dash-muted">
          Pour le design ou le code de votre site : mise en page, couleurs, police, une section à ajouter ou à
          retirer.{" "}
          {category === "retouche_apercu"
            ? `Pendant l'aperçu, c'est une retouche (${previewRevisionsLeft} restante${previewRevisionsLeft > 1 ? "s" : ""}).`
            : quotaRemainingToday > 0
              ? `Encore ${quotaRemainingToday} sur ${DAILY_MODIFICATION_LIMIT} aujourd'hui.`
              : `${DAILY_MODIFICATION_LIMIT} demandes comprises par jour.`}
        </p>
        <p className="text-meta text-dash-muted">
          Votre{" "}
          <Link href="/dashboard/menu" className={inlineLink}>
            carte
          </Link>
          , vos{" "}
          <Link href="/dashboard/horaires" className={inlineLink}>
            horaires
          </Link>{" "}
          et vos{" "}
          <Link href="/dashboard/infos" className={inlineLink}>
            photos et coordonnées
          </Link>{" "}
          se changent sans demande, sans limite. Hors forfait : refonte complète, création de logo.
        </p>
      </div>

      <div>
        <FieldLabel htmlFor="mod-title">Objet</FieldLabel>
        <input
          id="mod-title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Ex. Mettre les avis clients avant la carte"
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
          placeholder="Décrivez le changement : quelle partie du site, ce que vous voulez à la place. Une capture d'écran aide beaucoup."
          disabled={blocked}
          className={textareaClass}
        />
      </div>

      <div>
        <div className="flex items-center justify-between gap-4">
          <span className="text-ui font-semibold text-dash-fg">
            Fichiers joints <span className="font-normal text-dash-muted">(optionnel)</span>
          </span>
          <button
            type="button"
            disabled={blocked}
            onClick={() => fileRef.current?.click()}
            className={buttonClass("secondary", "sm")}
          >
            <Paperclip className="size-4" />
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
                className="inline-flex items-center gap-2 rounded-[8px] bg-dash-subtle px-2 py-1 text-meta text-dash-fg-2"
              >
                <Paperclip className="size-3 text-dash-muted" />
                {name}
                <button
                  type="button"
                  onClick={() => setAttachments((prev) => prev.filter((item) => item !== name))}
                  aria-label={`Retirer ${name}`}
                  className="text-dash-muted hover:text-dash-fg"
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
        {blocked ? "De nouveau possible demain" : "Envoyer la demande"}
      </button>
    </form>
  );
}
