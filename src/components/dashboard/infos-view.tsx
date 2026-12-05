"use client";

import { useRef, useState } from "react";
import { FileText, Image as ImageIcon, Send, Sparkles, Trash2 } from "lucide-react";
import { useDashboard } from "@/lib/dashboard/store";
import type { MediaAsset, SiteContent } from "@/lib/dashboard/types";
import { cn } from "@/lib/utils";
import { useOverlays } from "./overlays";
import {
  Badge,
  buttonClass,
  Card,
  CardHint,
  CardTitle,
  FieldLabel,
  inputClass,
  PageHeader,
  ProgressBar,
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

  function handleSave(submit: boolean) {
    // On ne reprend que les champs de cette page : la carte et les horaires ont leur propre page.
    updateContent(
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
    flash(submit ? "Contenu transmis à l'équipe STD35. Merci !" : "Modifications enregistrées.");
  }

  function pick(kind: MediaAsset["kind"]) {
    setUploadKind(kind);
    fileRef.current?.click();
  }

  function handleFiles(e: React.ChangeEvent<HTMLInputElement>) {
    const files = e.target.files;
    if (!files?.length) return;
    Array.from(files).forEach((file) => {
      const base = {
        kind: uploadKind,
        filename: file.name,
        sizeLabel: formatFileSize(file.size),
        caption:
          uploadKind === "logo" ? "Logo importé" : uploadKind === "menu_pdf" ? "Carte PDF" : "Photo réelle ajoutée",
        previewColor: uploadKind === "menu_pdf" ? "#16a34a" : "#1f5bff",
      };
      if (file.type.startsWith("image/") && file.size < 1_500_000) {
        const reader = new FileReader();
        reader.onload = () =>
          addMediaAsset({ ...base, dataUrl: typeof reader.result === "string" ? reader.result : undefined });
        reader.readAsDataURL(file);
      } else {
        addMediaAsset(base);
      }
    });
    e.target.value = "";
    flash("Fichier ajouté.");
  }

  return (
    <div className="space-y-8">
      <PageHeader
        title="Infos & photos"
        subtitle="Ce qui s'affiche en haut de votre site, vos coordonnées et vos vraies photos."
        actions={
          <>
            <button type="button" onClick={() => handleSave(false)} className={buttonClass("secondary")}>
              Enregistrer
            </button>
            <button type="button" onClick={() => handleSave(true)} className={buttonClass("primary")}>
              <Send className="size-4" />
              Transmettre à STD35
            </button>
          </>
        }
      />

      <Card>
        <div className="flex items-center justify-between gap-3">
          <CardTitle>Dossier complété</CardTitle>
          <Badge tone={contentCompleteness === 100 ? "ok" : "warn"}>{contentCompleteness} %</Badge>
        </div>
        <ProgressBar value={contentCompleteness} className="mt-3" />
      </Card>

      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-2">
        <div className="space-y-5">
          <Card>
            <CardTitle>Présentation</CardTitle>
            <div className="mt-4 space-y-4">
              <div>
                <FieldLabel htmlFor="tagline">Slogan</FieldLabel>
                <input
                  id="tagline"
                  value={draft.tagline}
                  onChange={(e) => set("tagline", e.target.value)}
                  placeholder="Cuisine de saison, fait maison"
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
          </Card>

          <Card>
            <CardTitle>Coordonnées</CardTitle>
            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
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
          </Card>

          <Card>
            <CardTitle>Remarques pour STD35</CardTitle>
            <textarea
              rows={3}
              value={draft.extraNotes}
              onChange={(e) => set("extraNotes", e.target.value)}
              placeholder="Ambiance souhaitée, lien Uber Eats, spécialités à mettre en avant…"
              className={cn(textareaClass, "mt-4")}
            />
          </Card>
        </div>

        <div className="space-y-5">
          <Card>
            <CardTitle>En-tête</CardTitle>

            <FieldLabel className="mt-4">Logo</FieldLabel>
            <div className="flex items-center gap-3">
              <MediaThumb asset={logo} size="lg" />
              <button type="button" onClick={() => pick("logo")} className={buttonClass("secondary")}>
                {logo ? "Remplacer" : "Ajouter"}
              </button>
              {logo && <span className="truncate text-[12.5px] text-dash-muted">{logo.filename}</span>}
            </div>

            <FieldLabel className="mt-5">Photos ({photos.length})</FieldLabel>
            <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-4">
              {photos.map((p) => (
                <div key={p.id} className="group relative">
                  <MediaThumb asset={p} size="fill" />
                  <button
                    type="button"
                    onClick={() => removeMediaAsset(p.id)}
                    aria-label={`Supprimer ${p.filename}`}
                    className="absolute top-1.5 right-1.5 flex size-6 items-center justify-center rounded-full bg-black/55 text-white opacity-0 transition-opacity group-hover:opacity-100 focus:opacity-100"
                  >
                    <Trash2 className="size-3" />
                  </button>
                  {p.retouched && (
                    <span className="absolute bottom-1.5 left-1.5 rounded-full bg-black/55 px-1.5 py-[1px] text-[9.5px] font-medium text-white">
                      Retouchée
                    </span>
                  )}
                </div>
              ))}
              <button
                type="button"
                onClick={() => pick("photo")}
                className="flex aspect-square flex-col items-center justify-center gap-1 rounded-[12px] border border-dashed border-dash-line-strong bg-dash-subtle text-[12px] font-medium text-dash-muted transition-colors hover:border-dash-accent hover:text-dash-accent-fg"
              >
                <ImageIcon className="size-4" />
                Ajouter
              </button>
            </div>
            <CardHint className="mt-3">
              Pas de faux plats générés par IA : envoyez vos photos prises au téléphone, on s&apos;occupe
              du détourage et de la retouche.
            </CardHint>
          </Card>

          <Card>
            <CardTitle
              aside={
                <button type="button" onClick={() => pick("menu_pdf")} className={buttonClass("secondary", "sm")}>
                  Ajouter
                </button>
              }
            >
              Documents
            </CardTitle>
            <CardHint>Votre carte papier en PDF ou en photo, si vous préférez qu&apos;on la recopie.</CardHint>
            <div className="mt-3 divide-y divide-dash-line">
              {docs.length === 0 && <p className="py-2 text-[12.5px] text-dash-faint">Aucun document.</p>}
              {docs.map((d) => (
                <div key={d.id} className="flex items-center gap-3 py-2.5">
                  <span className="flex size-9 items-center justify-center rounded-[10px] bg-dash-ok-soft text-dash-ok-fg">
                    <FileText className="size-4" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[13px] font-medium text-dash-fg">{d.filename}</p>
                    <p className="text-[11.5px] text-dash-muted">
                      {d.sizeLabel} · {d.uploadedAt}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => removeMediaAsset(d.id)}
                    aria-label={`Supprimer ${d.filename}`}
                    className="rounded-[8px] p-1.5 text-dash-faint hover:bg-dash-danger-soft hover:text-dash-danger-fg"
                  >
                    <Trash2 className="size-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </Card>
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

function MediaThumb({ asset, size }: { asset?: MediaAsset; size: "lg" | "fill" }) {
  const box = size === "lg" ? "size-14" : "aspect-square w-full";
  if (asset?.dataUrl) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={asset.dataUrl}
        alt={asset.caption || asset.filename}
        className={cn(box, "rounded-[12px] border border-dash-line object-cover")}
      />
    );
  }
  if (!asset) {
    return <span className={cn(box, "block rounded-[12px] bg-dash-accent-soft")} />;
  }
  return (
    <span
      className={cn(box, "flex items-center justify-center rounded-[12px] text-white/90")}
      style={{ backgroundColor: asset.previewColor }}
      title={asset.caption}
    >
      {asset.kind === "logo" ? <Sparkles className="size-5" /> : <ImageIcon className="size-5" />}
    </span>
  );
}
