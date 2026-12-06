"use client";

import { useRef, useState } from "react";
import { FileText, Plus, Send, X } from "lucide-react";
import { useDashboard } from "@/lib/dashboard/store";
import type { MediaAsset, SiteContent } from "@/lib/dashboard/types";
import { cn } from "@/lib/utils";
import { useOverlays } from "./overlays";
import {
  buttonClass,
  FieldLabel,
  inputClass,
  PageHeader,
  ProgressBar,
  Section,
  textareaClass,
} from "./ui";

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} o`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} Ko`;
  return `${(bytes / (1024 * 1024)).toFixed(1).replace(".", ",")} Mo`;
}

export function InfosView() {
  const { state, contentCompleteness, updateContent, addMediaAsset, removeMediaAsset } =
    useDashboard();
  const [draft, setDraft] = useState<SiteContent>(state.content);
  const { toast } = useOverlays();
  const [uploadKind, setUploadKind] = useState<MediaAsset["kind"]>("photo");
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const logo = state.media.find((m) => m.kind === "logo");
  const photos = state.media.filter((m) => m.kind === "photo");
  const docs = state.media.filter((m) => m.kind === "menu_pdf");

  function set<K extends keyof SiteContent>(key: K, value: SiteContent[K]) {
    setDraft((prev) => ({ ...prev, [key]: value }));
  }

  function flash(message: string) {
    toast(message);
  }

  async function handleSave(submit: boolean) {
    // On ne reprend que les champs de cette page : la carte et les horaires ont leur propre page.
    const res = await updateContent(
      (prev) => ({
        ...prev,
        tagline: draft.tagline,
        shortDescription: draft.shortDescription,
        phone: draft.phone,
        address: draft.address,
        googleMapsUrl: draft.googleMapsUrl,
        instagramHandle: draft.instagramHandle,
        primaryCtaLabel: draft.primaryCtaLabel,
        extraNotes: draft.extraNotes,
      }),
      submit
    );
    if (!res.ok) {
      toast(res.error, "error");
      return;
    }
    flash(submit ? "Contenu transmis à l'équipe STD35. Merci !" : "Modifications enregistrées.");
  }

  function pick(kind: MediaAsset["kind"]) {
    if (uploading) return;
    setUploadKind(kind);
    fileRef.current?.click();
  }

  async function handleFiles(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []);
    e.target.value = "";
    if (files.length === 0) return;
    const tooBig = files.find((file) => file.size > 10 * 1024 * 1024);
    if (tooBig) {
      toast(`${tooBig.name} dépasse 10 Mo.`, "error");
      return;
    }
    setUploading(true);
    toast(files.length > 1 ? `Envoi de ${files.length} fichiers…` : "Envoi en cours…", "info");
    let added = 0;
    for (const file of files) {
      const res = await addMediaAsset(file, uploadKind);
      if (!res.ok) {
        toast(res.error, "error");
        break;
      }
      added += 1;
    }
    setUploading(false);
    if (added > 0) flash(added > 1 ? `${added} fichiers ajoutés.` : `Fichier ajouté (${formatFileSize(files[0].size)}).`);
  }

  async function handleRemove(id: string) {
    const res = await removeMediaAsset(id);
    if (!res.ok) toast(res.error, "error");
  }

  return (
    <div className="space-y-12">
      <PageHeader
        title="Infos & photos"
        subtitle="Le haut de votre site, vos coordonnées et vos vraies photos."
        actions={
          <>
            <button type="button" onClick={() => handleSave(false)} className={cn(buttonClass("secondary"), "h-12 sm:h-10")}>
              Enregistrer
            </button>
            <button type="button" onClick={() => handleSave(true)} className={cn(buttonClass("primary"), "h-12 flex-1 sm:h-10 sm:flex-none")}>
              <Send className="size-4" />
              Transmettre à STD35
            </button>
          </>
        }
      />

      <div className="max-w-[384px]">
        <div className="mb-2 flex items-baseline justify-between text-[13px]">
          <span className="text-dash-muted">Dossier complété</span>
          <span className="font-semibold text-dash-fg tabular-nums">{contentCompleteness} %</span>
        </div>
        <ProgressBar value={contentCompleteness} />
      </div>

      <div className="grid grid-cols-1 gap-12 lg:grid-cols-2">
        <div className="space-y-12">
          <Section title="Présentation">
            <div className="space-y-6">
              <div>
                <FieldLabel htmlFor="tagline">Phrase d&apos;accroche</FieldLabel>
                <input
                  id="tagline"
                  value={draft.tagline}
                  onChange={(e) => set("tagline", e.target.value)}
                  placeholder="Smash burgers cuits à la plancha, frites maison"
                  className={inputClass}
                />
              </div>
              <div>
                <FieldLabel htmlFor="desc">Description courte</FieldLabel>
                <textarea
                  id="desc"
                  rows={3}
                  value={draft.shortDescription}
                  onChange={(e) => set("shortDescription", e.target.value)}
                  className={textareaClass}
                />
              </div>
              <div>
                <FieldLabel htmlFor="cta">Texte du bouton principal</FieldLabel>
                <input
                  id="cta"
                  value={draft.primaryCtaLabel}
                  onChange={(e) => set("primaryCtaLabel", e.target.value)}
                  placeholder="Appeler pour réserver"
                  className={inputClass}
                />
              </div>
            </div>
          </Section>

          <Section title="Coordonnées">
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
              <div>
                <FieldLabel htmlFor="phone">Téléphone</FieldLabel>
                <input
                  id="phone"
                  type="tel"
                  value={draft.phone}
                  onChange={(e) => set("phone", e.target.value)}
                  className={inputClass}
                />
              </div>
              <div>
                <FieldLabel htmlFor="insta">Instagram</FieldLabel>
                <input
                  id="insta"
                  value={draft.instagramHandle}
                  onChange={(e) => set("instagramHandle", e.target.value)}
                  placeholder="@votrecompte"
                  className={inputClass}
                />
              </div>
              <div className="sm:col-span-2">
                <FieldLabel htmlFor="address">Adresse</FieldLabel>
                <input
                  id="address"
                  value={draft.address}
                  onChange={(e) => set("address", e.target.value)}
                  className={inputClass}
                />
              </div>
              <div className="sm:col-span-2">
                <FieldLabel htmlFor="maps">Lien Google Maps</FieldLabel>
                <input
                  id="maps"
                  type="url"
                  value={draft.googleMapsUrl}
                  onChange={(e) => set("googleMapsUrl", e.target.value)}
                  className={inputClass}
                />
              </div>
            </div>
          </Section>

          <Section title="Un mot pour nous" hint="Ambiance voulue, lien Uber Eats, plats à mettre en avant…">
            <textarea
              rows={3}
              value={draft.extraNotes}
              onChange={(e) => set("extraNotes", e.target.value)}
              className={textareaClass}
            />
          </Section>
        </div>

        <div className="space-y-12">
          <Section title="Logo">
            <div className="flex items-center gap-4">
              <MediaThumb asset={logo} size="lg" />
              <div className="min-w-0">
                {logo && <p className="truncate text-[15px] text-dash-fg">{logo.filename}</p>}
                <button type="button" onClick={() => pick("logo")} className={cn(buttonClass("ghost"), logo && "mt-1")}>
                  {logo ? "Remplacer" : "Ajouter votre logo"}
                </button>
              </div>
            </div>
          </Section>

          <Section
            title="Photos"
            hint="Prises au téléphone, c'est parfait : on s'occupe du cadrage et de la retouche. Pas de faux plats générés par IA."
          >
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
              {photos.map((p) => (
                <div key={p.id} className="group relative">
                  <MediaThumb asset={p} size="fill" />
                  <button
                    type="button"
                    onClick={() => handleRemove(p.id)}
                    aria-label={`Supprimer ${p.filename}`}
                    className="absolute top-2 right-2 flex size-6 items-center justify-center rounded-full bg-dash-ink text-dash-ink-fg opacity-0 transition-opacity group-hover:opacity-100 focus:opacity-100"
                  >
                    <X className="size-3" />
                  </button>
                </div>
              ))}
              <button
                type="button"
                onClick={() => pick("photo")}
                className="flex aspect-square flex-col items-center justify-center gap-2 rounded-[8px] border border-dashed border-dash-line-strong text-[13px] font-semibold text-dash-fg transition-colors hover:border-dash-fg"
              >
                <Plus className="size-4" />
                Ajouter
              </button>
            </div>
            {photos.length === 0 && (
              <p className="mt-4 text-[15px] text-dash-muted">
                Aucune photo pour l&apos;instant. 5 ou 6 suffisent : la salle, la devanture, vos plats phares.
              </p>
            )}
          </Section>

          <Section
            title="Documents"
            hint="Votre carte papier en PDF ou en photo, si vous préférez qu'on la recopie pour vous."
            aside={
              <button type="button" onClick={() => pick("menu_pdf")} className={buttonClass("secondary", "sm")}>
                Ajouter
              </button>
            }
          >
            {docs.length === 0 ? (
              <p className="text-[15px] text-dash-muted">Aucun document.</p>
            ) : (
              <ul className="divide-y divide-dash-line">
                {docs.map((d) => (
                  <li key={d.id} className="flex items-center gap-4 py-2">
                    <FileText className="size-4 shrink-0 text-dash-muted" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[15px] text-dash-fg">{d.filename}</p>
                      <p className="text-[13px] text-dash-muted">
                        {d.sizeLabel} · {d.uploadedAt}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleRemove(d.id)}
                      aria-label={`Supprimer ${d.filename}`}
                      className="text-dash-faint hover:text-dash-danger-fg"
                    >
                      <X className="size-4" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </Section>
        </div>
      </div>

      <input
        ref={fileRef}
        type="file"
        multiple={uploadKind !== "logo"}
        accept={uploadKind === "menu_pdf" ? "image/*,.pdf" : "image/*,.svg"}
        onChange={handleFiles}
        className="hidden"
      />
    </div>
  );
}

/* Vignette : la vraie image si on l'a, sinon un aplat neutre avec le nom du fichier. */
function MediaThumb({ asset, size }: { asset?: MediaAsset; size: "lg" | "fill" }) {
  const box = size === "lg" ? "size-16" : "aspect-square w-full";
  if (asset?.dataUrl) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={asset.dataUrl}
        alt={asset.caption || asset.filename}
        className={cn(box, "rounded-[8px] border border-dash-line object-cover")}
      />
    );
  }
  if (!asset) {
    return <span className={cn(box, "block rounded-[8px] border border-dashed border-dash-line-strong")} />;
  }
  return (
    <span
      className={cn(box, "flex items-end overflow-hidden rounded-[8px] bg-dash-hover p-2")}
      title={asset.caption}
    >
      <span className="truncate text-[13px] text-dash-muted">{asset.filename}</span>
    </span>
  );
}
