"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { FileText, ImageIcon, Plus, Send, X } from "lucide-react";
import { contentChecklist, useDashboard } from "@/lib/dashboard/store";
import type { MediaAsset, SiteContent } from "@/lib/dashboard/types";
import { cn } from "@/lib/utils";
import { plural } from "./format";
import { useOverlays } from "./overlays";
import {
  buttonClass,
  FieldLabel,
  iconButtonClass,
  inputClass,
  PageHeader,
  isOnboarding,
  ProgressBar,
  SaveBar,
  Section,
  textareaClass,
  TransmitFooter,
} from "./ui";

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} o`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} Ko`;
  return `${(bytes / (1024 * 1024)).toFixed(1).replace(".", ",")} Mo`;
}

/** Les champs de cette page (la carte et les horaires ont la leur). */
const FIELDS = [
  "tagline",
  "shortDescription",
  "phone",
  "address",
  "googleMapsUrl",
  "instagramHandle",
  "primaryCtaLabel",
  "extraNotes",
] as const;

type Field = (typeof FIELDS)[number];

export function InfosView() {
  const { state, updateContent, addMediaAsset, removeMediaAsset, restoreMediaAsset } = useDashboard();
  const [draft, setDraft] = useState<SiteContent>(state.content);
  const { toast } = useOverlays();
  const [uploadKind, setUploadKind] = useState<MediaAsset["kind"]>("photo");
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const logo = state.media.find((m) => m.kind === "logo");
  const photos = state.media.filter((m) => m.kind === "photo");
  const docs = state.media.filter((m) => m.kind === "menu_pdf");

  // Pendant la création du site, le client « transmet » son dossier ; ensuite il enregistre, simplement.
  const onboarding = isOnboarding(state.client.siteStatus);
  const dirty = FIELDS.some((key) => draft[key] !== state.content[key]);

  // Ce qui manque, calculé sur le brouillon : la liste se met à jour pendant la saisie.
  const checks = contentChecklist({ ...state.content, ...pickFields(draft) }, state.media);
  const missing = checks.filter((c) => !c.done);
  const completeness = Math.round(((checks.length - missing.length) / checks.length) * 100);

  function set<K extends Field>(key: K, value: SiteContent[K]) {
    setDraft((prev) => ({ ...prev, [key]: value }));
  }

  async function handleSave(submit: boolean) {
    const res = await updateContent((prev) => ({ ...prev, ...pickFields(draft) }), submit);
    if (!res.ok) {
      toast(res.error, "error");
      return;
    }
    toast(submit ? "Contenu transmis à l'équipe STD35. Merci !" : "Modifications enregistrées.");
  }

  function pick(kind: MediaAsset["kind"]) {
    if (uploading) return;
    setUploadKind(kind);
    fileRef.current?.click();
  }

  // Envoi un par un vers R2 (10 Mo max par fichier) ; on s'arrête à la première erreur.
  async function handleFiles(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []);
    e.target.value = "";
    if (files.length === 0) return;
    const tooBig = files.find((file) => file.size > 10 * 1024 * 1024);
    if (tooBig) {
      toast(`« ${tooBig.name} » dépasse 10 Mo.`, "error");
      return;
    }
    setUploading(true);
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
    if (added > 0) {
      toast(added > 1 ? `${added} fichiers ajoutés.` : `Fichier ajouté (${formatFileSize(files[0].size)}).`);
    }
  }

  function removeAsset(asset: MediaAsset) {
    const index = state.media.findIndex((m) => m.id === asset.id);
    removeMediaAsset(asset.id);
    toast(`« ${asset.filename} » supprimé.`, "ok", {
      label: "Annuler",
      onClick: () => restoreMediaAsset(asset, index),
    });
  }

  return (
    <div className="space-y-8">
      <PageHeader
        title="Infos & photos"
        subtitle="Le haut de votre site, vos coordonnées et vos vraies photos."
        actions={
          onboarding ? (
            <button type="button" onClick={() => handleSave(true)} className={buttonClass("primary")}>
              <Send className="size-4" />
              Transmettre à STD35
            </button>
          ) : undefined
        }
      />

      {/* Ce qui manque au dossier (rien ne s'affiche quand tout est là) */}
      {missing.length > 0 && (
        <div className="max-w-[560px] rounded-[12px] border border-dash-line bg-dash-subtle p-4">
          <div className="flex items-baseline justify-between gap-4">
            <p className="text-ui font-semibold text-dash-fg">Dossier complété à {completeness} %</p>
            <p className="text-meta text-dash-muted">
              {missing.length} {plural(missing.length, "élément manquant", "éléments manquants")}
            </p>
          </div>
          <ProgressBar value={completeness} label="Dossier complété" className="mt-2" />
          <p className="mt-3 text-ui text-dash-muted">
            Il manque :{" "}
            {missing.map((m, i) => (
              <span key={m.key}>
                {i > 0 && ", "}
                {m.href === "/dashboard/infos" ? (
                  <span className="font-medium text-dash-fg">{m.label}</span>
                ) : (
                  <Link href={m.href} className="font-medium text-dash-fg underline underline-offset-4">
                    {m.label}
                  </Link>
                )}
              </span>
            ))}
            .
          </p>
        </div>
      )}

      <div className="grid grid-cols-1 gap-10 lg:grid-cols-2">
        <div className="space-y-10">
          <Section title="Présentation">
            <div className="space-y-5">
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
            <div className="grid grid-cols-1 gap-x-4 gap-y-5 sm:grid-cols-2">
              <div>
                <FieldLabel htmlFor="phone">Téléphone</FieldLabel>
                <input
                  id="phone"
                  type="tel"
                  autoComplete="tel"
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
                  autoComplete="street-address"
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
              aria-label="Un mot pour nous"
              rows={3}
              value={draft.extraNotes}
              onChange={(e) => set("extraNotes", e.target.value)}
              className={textareaClass}
            />
          </Section>
        </div>

        <div className="space-y-10">
          <Section title="Logo">
            <div className="flex items-center gap-4">
              <MediaThumb asset={logo} size="lg" />
              <div className="min-w-0 space-y-2">
                {logo && <p className="truncate text-ui text-dash-fg">{logo.filename}</p>}
                <button type="button" onClick={() => pick("logo")} className={buttonClass("secondary", "sm")}>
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
                  {/* Toujours visible au doigt, au survol à la souris */}
                  <button
                    type="button"
                    onClick={() => removeAsset(p)}
                    aria-label={`Supprimer ${p.filename}`}
                    title="Supprimer"
                    className="absolute top-1 right-1 flex size-8 items-center justify-center rounded-full bg-dash-ink/80 text-dash-ink-fg transition-opacity pointer-fine:opacity-0 pointer-fine:group-focus-within:opacity-100 pointer-fine:group-hover:opacity-100"
                  >
                    <X className="size-3.5" />
                  </button>
                </div>
              ))}
              <button
                type="button"
                onClick={() => pick("photo")}
                className="flex aspect-square flex-col items-center justify-center gap-1.5 rounded-[8px] border border-dashed border-dash-line-strong text-meta font-semibold text-dash-fg transition-colors hover:border-dash-fg hover:bg-dash-subtle"
              >
                <Plus className="size-4" />
                Ajouter
              </button>
            </div>
            {photos.length === 0 && (
              <p className="mt-3 text-ui text-dash-muted">
                Aucune photo pour l&apos;instant. 5 ou 6 suffisent : la salle, la devanture, vos plats phares.
              </p>
            )}
          </Section>

          <Section
            title="Documents"
            hint="Votre carte papier en PDF ou en photo, si vous préférez qu'on la recopie pour vous."
          >
            {docs.length > 0 && (
              <ul className="mb-3 divide-y divide-dash-line">
                {docs.map((d) => (
                  <li key={d.id} className="flex items-center gap-3 py-2">
                    <span className="flex size-9 shrink-0 items-center justify-center rounded-[8px] bg-dash-subtle text-dash-muted">
                      <FileText className="size-4" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-ui font-medium text-dash-fg">{d.filename}</p>
                      <p className="text-meta text-dash-muted">
                        {d.sizeLabel} · {d.uploadedAt}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeAsset(d)}
                      aria-label={`Supprimer ${d.filename}`}
                      title="Supprimer"
                      className={iconButtonClass("hover:bg-dash-danger-soft hover:text-dash-danger-fg")}
                    >
                      <X className="size-4" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
            <button type="button" onClick={() => pick("menu_pdf")} className={buttonClass("secondary", "sm")}>
              <Plus className="size-4" />
              Ajouter un document
            </button>
          </Section>
        </div>
      </div>

      {onboarding && <TransmitFooter onTransmit={() => handleSave(true)} />}

      <input
        ref={fileRef}
        type="file"
        multiple={uploadKind !== "logo"}
        accept={uploadKind === "menu_pdf" ? "image/*,.pdf" : "image/*,.svg"}
        onChange={handleFiles}
        className="hidden"
      />

      <SaveBar
        visible={dirty}
        onSave={() => handleSave(false)}
        onDiscard={() => setDraft((prev) => ({ ...prev, ...pickFields(state.content) }))}
        saveLabel={onboarding ? "Enregistrer le brouillon" : "Enregistrer"}
      />
    </div>
  );
}

function pickFields(content: SiteContent): Pick<SiteContent, Field> {
  return Object.fromEntries(FIELDS.map((key) => [key, content[key]])) as Pick<SiteContent, Field>;
}

/* Vignette : la vraie image si on l'a, sinon une icône et le nom du fichier (plus d'aplat bleuté anonyme). */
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
    return (
      <span
        className={cn(
          box,
          "flex items-center justify-center rounded-[8px] border border-dashed border-dash-line-strong text-dash-faint",
        )}
      >
        <ImageIcon className="size-5" />
      </span>
    );
  }
  return (
    <span
      className={cn(
        box,
        "flex flex-col items-center justify-center gap-1.5 overflow-hidden rounded-[8px] border border-dash-line bg-dash-subtle p-2",
      )}
      title={asset.caption || asset.filename}
    >
      <ImageIcon className="size-5 shrink-0 text-dash-faint" />
      {size === "fill" && (
        <span className="w-full truncate text-center text-meta text-dash-muted">{asset.filename}</span>
      )}
    </span>
  );
}
