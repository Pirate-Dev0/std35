"use client";

import { useRef, useState } from "react";
import {
  Check,
  CheckCircle2,
  Clock,
  FileText,
  Image as ImageIcon,
  Info,
  Plus,
  Send,
  Sparkles,
  Trash2,
  Upload,
  UtensilsCrossed,
} from "lucide-react";
import { useDashboard } from "@/lib/dashboard/store";
import type { MediaAsset, SiteContent } from "@/lib/dashboard/types";
import { cn } from "@/lib/utils";

type TabKey = "infos" | "horaires" | "menu" | "medias";

const TABS: { key: TabKey; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { key: "infos", label: "Infos & liens", icon: Info },
  { key: "horaires", label: "Horaires", icon: Clock },
  { key: "menu", label: "Carte / Services", icon: UtensilsCrossed },
  { key: "medias", label: "Logo & photos", icon: ImageIcon },
];

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} o`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} Ko`;
  return `${(bytes / (1024 * 1024)).toFixed(1).replace(".", ",")} Mo`;
}

export function ContentView() {
  const {
    state,
    contentCompleteness,
    updateContent,
    addMediaAsset,
    removeMediaAsset,
  } = useDashboard();

  const [activeTab, setActiveTab] = useState<TabKey>("infos");
  const [draft, setDraft] = useState<SiteContent>(state.content);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [newItemCategory, setNewItemCategory] = useState<string>(
    state.content.menu[0]?.id ?? ""
  );
  const [newItemName, setNewItemName] = useState("");
  const [newItemPrice, setNewItemPrice] = useState("");
  const [newItemDesc, setNewItemDesc] = useState("");
  const [uploadKind, setUploadKind] = useState<MediaAsset["kind"]>("photo");
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  function flashNotice(message: string) {
    setSavedNotice(message);
    setTimeout(() => setSavedNotice(null), 3000);
  }

  function handleSave(submit = false) {
    updateContent(() => draft, submit);
    flashNotice(
      submit
        ? "Contenu transmis à l'équipe STD35. Merci !"
        : "Brouillon enregistré."
    );
  }

  function handleHourChange(
    dayIndex: number,
    field: "closed" | "lunch" | "dinner",
    value: string | boolean
  ) {
    setDraft((prev) => ({
      ...prev,
      hours: prev.hours.map((row, idx) =>
        idx === dayIndex ? { ...row, [field]: value } : row
      ),
    }));
  }

  function handleAddMenuItem(e: React.FormEvent) {
    e.preventDefault();
    if (!newItemName.trim()) return;
    const targetCategoryId = newItemCategory || draft.menu[0]?.id;
    if (!targetCategoryId) return;

    const item = {
      id: `item_${Date.now()}`,
      name: newItemName.trim(),
      price: newItemPrice.trim() || "—",
      description: newItemDesc.trim(),
    };

    const nextDraft: SiteContent = {
      ...draft,
      menu: draft.menu.map((cat) =>
        cat.id === targetCategoryId
          ? { ...cat, items: [...cat.items, item] }
          : cat
      ),
    };
    setDraft(nextDraft);
    updateContent(() => nextDraft, false);
    setNewItemName("");
    setNewItemPrice("");
    setNewItemDesc("");
    flashNotice("Article ajouté à votre carte.");
  }

  function handleRemoveMenuItem(categoryId: string, itemId: string) {
    const nextDraft: SiteContent = {
      ...draft,
      menu: draft.menu.map((cat) =>
        cat.id === categoryId
          ? { ...cat, items: cat.items.filter((item) => item.id !== itemId) }
          : cat
      ),
    };
    setDraft(nextDraft);
    updateContent(() => nextDraft, false);
  }

  function handleFileSelected(e: React.ChangeEvent<HTMLInputElement>) {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    Array.from(files).forEach((file) => {
      const isImage = file.type.startsWith("image/");
      if (isImage && file.size < 1_500_000) {
        const reader = new FileReader();
        reader.onload = () => {
          addMediaAsset({
            kind: uploadKind,
            filename: file.name,
            sizeLabel: formatFileSize(file.size),
            caption:
              uploadKind === "logo"
                ? "Logo importé"
                : uploadKind === "menu_pdf"
                  ? "Document carte"
                  : "Photo réelle ajoutée",
            previewColor: "#404040",
            dataUrl: typeof reader.result === "string" ? reader.result : undefined,
          });
        };
        reader.readAsDataURL(file);
      } else {
        addMediaAsset({
          kind: uploadKind,
          filename: file.name,
          sizeLabel: formatFileSize(file.size),
          caption:
            uploadKind === "menu_pdf"
              ? "Carte PDF"
              : uploadKind === "logo"
                ? "Logo importé"
                : "Photo prête pour détourage",
          previewColor: uploadKind === "menu_pdf" ? "#10b981" : "#6366f1",
        });
      }
    });

    e.target.value = "";
    flashNotice("Fichier ajouté à votre dossier médias.");
  }

  return (
    <div className="space-y-6">
      {/* Barre de complétude + actions de sauvegarde */}
      <section className="rounded-2xl border border-neutral-200/80 bg-white p-5 shadow-[0_1px_2px_rgba(16,24,40,0.03)]">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="space-y-1">
            <div className="flex items-center gap-2.5">
              <h2 className="text-[16px] font-semibold tracking-[-0.015em] text-neutral-950">
                Dossier de contenu de {state.client.businessName}
              </h2>
              <span
                className={cn(
                  "rounded-full px-2 py-0.5 text-[11.5px] font-semibold tabular-nums",
                  contentCompleteness === 100
                    ? "bg-emerald-50 text-emerald-700"
                    : "bg-amber-50 text-amber-800"
                )}
              >
                {contentCompleteness} % complet
              </span>
            </div>
            <p className="text-[13px] text-neutral-500">
              Regroupez ici tout ce dont nous avons besoin pour créer ou actualiser votre site vitrine.
            </p>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => handleSave(false)}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-neutral-200 bg-white px-3.5 text-[13px] font-medium text-neutral-800 transition-colors hover:bg-neutral-50"
            >
              Enregistrer
            </button>
            <button
              type="button"
              onClick={() => handleSave(true)}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-neutral-900 px-3.5 text-[13px] font-medium text-white transition-colors hover:bg-neutral-800"
            >
              <Send className="size-3.5" />
              Transmettre à STD35
            </button>
          </div>
        </div>

        <div className="mt-4 h-1.5 w-full overflow-hidden rounded-full bg-neutral-100">
          <div
            className="h-full rounded-full bg-neutral-900 transition-all duration-300"
            style={{ width: `${contentCompleteness}%` }}
          />
        </div>

        {savedNotice && (
          <div className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-emerald-50 px-3 py-1.5 text-[12.5px] font-medium text-emerald-700">
            <CheckCircle2 className="size-3.5" />
            {savedNotice}
          </div>
        )}
      </section>

      {/* Onglets de section */}
      <div className="flex flex-wrap items-center gap-1.5 border-b border-neutral-200/80 pb-3">
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveTab(tab.key)}
              className={cn(
                "inline-flex items-center gap-2 rounded-lg px-3 py-1.5 text-[13px] font-medium transition-colors",
                active
                  ? "bg-neutral-900 text-white"
                  : "text-neutral-600 hover:bg-white hover:text-neutral-950"
              )}
            >
              <Icon className="size-3.5" />
              {tab.label}
              {tab.key === "medias" && (
                <span
                  className={cn(
                    "rounded px-1.5 py-0.5 text-[11px] tabular-nums",
                    active ? "bg-white/15 text-white" : "bg-neutral-200/70 text-neutral-600"
                  )}
                >
                  {state.media.length}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* ONGLET 1 : Infos générales & liens */}
      {activeTab === "infos" && (
        <section className="rounded-2xl border border-neutral-200/80 bg-white p-6 shadow-[0_1px_2px_rgba(16,24,40,0.03)]">
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            <div className="space-y-1.5 md:col-span-2">
              <label className="text-[13px] font-medium text-neutral-700">
                Phrase d&apos;accroche (affichée en haut du site)
              </label>
              <input
                type="text"
                value={draft.tagline}
                onChange={(e) => setDraft({ ...draft, tagline: e.target.value })}
                className="h-10 w-full rounded-xl border border-neutral-200 bg-white px-3.5 text-[14px] text-neutral-950 outline-none focus:border-neutral-900 focus:ring-2 focus:ring-neutral-900/10"
              />
            </div>

            <div className="space-y-1.5 md:col-span-2">
              <label className="text-[13px] font-medium text-neutral-700">
                Présentation courte du commerce
              </label>
              <textarea
                rows={3}
                value={draft.shortDescription}
                onChange={(e) =>
                  setDraft({ ...draft, shortDescription: e.target.value })
                }
                className="w-full rounded-xl border border-neutral-200 bg-white p-3.5 text-[14px] leading-relaxed text-neutral-950 outline-none focus:border-neutral-900 focus:ring-2 focus:ring-neutral-900/10"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-[13px] font-medium text-neutral-700">
                Téléphone (bouton « Appeler »)
              </label>
              <input
                type="tel"
                value={draft.phone}
                onChange={(e) => setDraft({ ...draft, phone: e.target.value })}
                className="h-10 w-full rounded-xl border border-neutral-200 bg-white px-3.5 text-[14px] text-neutral-950 outline-none focus:border-neutral-900 focus:ring-2 focus:ring-neutral-900/10"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-[13px] font-medium text-neutral-700">
                Texte du bouton principal
              </label>
              <input
                type="text"
                value={draft.primaryCtaLabel}
                onChange={(e) =>
                  setDraft({ ...draft, primaryCtaLabel: e.target.value })
                }
                placeholder="Ex. Appeler pour commander / Réserver"
                className="h-10 w-full rounded-xl border border-neutral-200 bg-white px-3.5 text-[14px] text-neutral-950 outline-none focus:border-neutral-900 focus:ring-2 focus:ring-neutral-900/10"
              />
            </div>

            <div className="space-y-1.5 md:col-span-2">
              <label className="text-[13px] font-medium text-neutral-700">
                Adresse complète
              </label>
              <input
                type="text"
                value={draft.address}
                onChange={(e) => setDraft({ ...draft, address: e.target.value })}
                className="h-10 w-full rounded-xl border border-neutral-200 bg-white px-3.5 text-[14px] text-neutral-950 outline-none focus:border-neutral-900 focus:ring-2 focus:ring-neutral-900/10"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-[13px] font-medium text-neutral-700">
                Lien Google Maps / Fiche Google
              </label>
              <input
                type="url"
                value={draft.googleMapsUrl}
                onChange={(e) =>
                  setDraft({ ...draft, googleMapsUrl: e.target.value })
                }
                className="h-10 w-full rounded-xl border border-neutral-200 bg-white px-3.5 text-[14px] text-neutral-950 outline-none focus:border-neutral-900 focus:ring-2 focus:ring-neutral-900/10"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-[13px] font-medium text-neutral-700">
                Compte Instagram
              </label>
              <input
                type="text"
                value={draft.instagramHandle}
                onChange={(e) =>
                  setDraft({ ...draft, instagramHandle: e.target.value })
                }
                placeholder="@votrecompte"
                className="h-10 w-full rounded-xl border border-neutral-200 bg-white px-3.5 text-[14px] text-neutral-950 outline-none focus:border-neutral-900 focus:ring-2 focus:ring-neutral-900/10"
              />
            </div>

            <div className="space-y-1.5 md:col-span-2">
              <label className="text-[13px] font-medium text-neutral-700">
                Remarques pour l&apos;équipe STD35
              </label>
              <textarea
                rows={2}
                value={draft.extraNotes}
                onChange={(e) =>
                  setDraft({ ...draft, extraNotes: e.target.value })
                }
                placeholder="Ex. Ambiance souhaitée, lien Uber Eats / Deliveroo, spécialités à mettre en avant..."
                className="w-full rounded-xl border border-neutral-200 bg-white p-3.5 text-[14px] text-neutral-950 outline-none focus:border-neutral-900 focus:ring-2 focus:ring-neutral-900/10"
              />
            </div>
          </div>
        </section>
      )}

      {/* ONGLET 2 : Horaires d'ouverture */}
      {activeTab === "horaires" && (
        <section className="overflow-hidden rounded-2xl border border-neutral-200/80 bg-white shadow-[0_1px_2px_rgba(16,24,40,0.03)]">
          <div className="border-b border-neutral-200/80 px-6 py-4">
            <h3 className="text-[14.5px] font-semibold text-neutral-950">
              Horaires d&apos;ouverture
            </h3>
            <p className="mt-0.5 text-[12.5px] text-neutral-500">
              Affichés dans votre pied de page et dans le bloc contact. Laissez un créneau vide si vous n&apos;ouvrez que le soir.
            </p>
          </div>

          <div className="divide-y divide-neutral-100">
            {draft.hours.map((row, idx) => (
              <div
                key={row.day}
                className="grid grid-cols-1 items-center gap-3 px-6 py-3 sm:grid-cols-12"
              >
                <div className="flex items-center justify-between sm:col-span-3">
                  <span className="text-[13.5px] font-medium text-neutral-900">
                    {row.day}
                  </span>
                  <label className="inline-flex cursor-pointer items-center gap-1.5 text-[12px] text-neutral-500 sm:hidden">
                    <input
                      type="checkbox"
                      checked={row.closed}
                      onChange={(e) =>
                        handleHourChange(idx, "closed", e.target.checked)
                      }
                      className="rounded border-neutral-300"
                    />
                    Fermé
                  </label>
                </div>

                <div className="hidden sm:col-span-2 sm:flex sm:items-center">
                  <label className="inline-flex cursor-pointer items-center gap-2 text-[12.5px] text-neutral-600">
                    <input
                      type="checkbox"
                      checked={row.closed}
                      onChange={(e) =>
                        handleHourChange(idx, "closed", e.target.checked)
                      }
                      className="size-3.5 rounded border-neutral-300 accent-neutral-900"
                    />
                    Fermé
                  </label>
                </div>

                <div className="grid grid-cols-2 gap-2.5 sm:col-span-7">
                  <input
                    type="text"
                    disabled={row.closed}
                    value={row.closed ? "Fermé" : row.lunch}
                    onChange={(e) => handleHourChange(idx, "lunch", e.target.value)}
                    placeholder="Midi (ex. 11:45 – 14:30)"
                    className="h-9 rounded-lg border border-neutral-200 bg-white px-3 text-[13px] text-neutral-900 outline-none focus:border-neutral-900 disabled:bg-neutral-50 disabled:text-neutral-400"
                  />
                  <input
                    type="text"
                    disabled={row.closed}
                    value={row.closed ? "Fermé" : row.dinner}
                    onChange={(e) => handleHourChange(idx, "dinner", e.target.value)}
                    placeholder="Soir (ex. 18:30 – 22:30)"
                    className="h-9 rounded-lg border border-neutral-200 bg-white px-3 text-[13px] text-neutral-900 outline-none focus:border-neutral-900 disabled:bg-neutral-50 disabled:text-neutral-400"
                  />
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* ONGLET 3 : Carte / Services */}
      {activeTab === "menu" && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <div className="space-y-4 lg:col-span-2">
            {draft.menu.map((category) => (
              <section
                key={category.id}
                className="overflow-hidden rounded-2xl border border-neutral-200/80 bg-white shadow-[0_1px_2px_rgba(16,24,40,0.03)]"
              >
                <div className="flex items-center justify-between border-b border-neutral-100 px-5 py-3.5">
                  <h3 className="text-[14.5px] font-semibold text-neutral-950">
                    {category.title}
                  </h3>
                  <span className="text-[12px] text-neutral-400 tabular-nums">
                    {category.items.length} article{category.items.length > 1 ? "s" : ""}
                  </span>
                </div>
                <div className="divide-y divide-neutral-100">
                  {category.items.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-start justify-between gap-4 px-5 py-3.5"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2.5">
                          <p className="text-[13.5px] font-semibold text-neutral-900">
                            {item.name}
                          </p>
                          <span className="rounded-md bg-neutral-100 px-2 py-0.5 text-[12px] font-semibold text-neutral-800 tabular-nums">
                            {item.price}
                          </span>
                        </div>
                        {item.description && (
                          <p className="mt-1 text-[12.5px] leading-relaxed text-neutral-500">
                            {item.description}
                          </p>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => handleRemoveMenuItem(category.id, item.id)}
                        className="rounded-lg p-1.5 text-neutral-400 transition-colors hover:bg-rose-50 hover:text-rose-600"
                        title="Retirer cet article"
                      >
                        <Trash2 className="size-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </section>
            ))}
          </div>

          {/* Ajout rapide d'un plat ou service */}
          <section className="h-fit rounded-2xl border border-neutral-200/80 bg-white p-5 shadow-[0_1px_2px_rgba(16,24,40,0.03)]">
            <h3 className="text-[14.5px] font-semibold text-neutral-950">
              Ajouter un plat ou service
            </h3>
            <p className="mt-0.5 text-[12.5px] text-neutral-500">
              Complétez votre carte ou importez un PDF dans l&apos;onglet Logo &amp; photos.
            </p>

            <form onSubmit={handleAddMenuItem} className="mt-4 space-y-3.5">
              <div className="space-y-1">
                <label className="text-[12.5px] font-medium text-neutral-700">
                  Catégorie
                </label>
                <select
                  value={newItemCategory}
                  onChange={(e) => setNewItemCategory(e.target.value)}
                  className="h-9 w-full rounded-lg border border-neutral-200 bg-white px-3 text-[13px] text-neutral-900 outline-none focus:border-neutral-900"
                >
                  {draft.menu.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.title}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-[12.5px] font-medium text-neutral-700">
                  Nom
                </label>
                <input
                  type="text"
                  required
                  value={newItemName}
                  onChange={(e) => setNewItemName(e.target.value)}
                  placeholder="Ex. Le Bacon Fumée"
                  className="h-9 w-full rounded-lg border border-neutral-200 bg-white px-3 text-[13px] text-neutral-900 outline-none focus:border-neutral-900"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[12.5px] font-medium text-neutral-700">
                  Prix TTC
                </label>
                <input
                  type="text"
                  value={newItemPrice}
                  onChange={(e) => setNewItemPrice(e.target.value)}
                  placeholder="Ex. 12,90 €"
                  className="h-9 w-full rounded-lg border border-neutral-200 bg-white px-3 text-[13px] text-neutral-900 outline-none focus:border-neutral-900"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[12.5px] font-medium text-neutral-700">
                  Description courte
                </label>
                <textarea
                  rows={2}
                  value={newItemDesc}
                  onChange={(e) => setNewItemDesc(e.target.value)}
                  placeholder="Ingrédients principaux..."
                  className="w-full rounded-lg border border-neutral-200 bg-white p-2.5 text-[13px] text-neutral-900 outline-none focus:border-neutral-900"
                />
              </div>

              <button
                type="submit"
                className="inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-lg bg-neutral-900 text-[13px] font-medium text-white transition-colors hover:bg-neutral-800"
              >
                <Plus className="size-4" />
                Ajouter à la carte
              </button>
            </form>
          </section>
        </div>
      )}

      {/* ONGLET 4 : Logo & Photos (prêt pour Cloudflare R2) */}
      {activeTab === "medias" && (
        <div className="space-y-5">
          {/* Zone d'upload */}
          <section className="rounded-2xl border border-neutral-200/80 bg-white p-5 shadow-[0_1px_2px_rgba(16,24,40,0.03)]">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <div>
                <h3 className="text-[15px] font-semibold text-neutral-950">
                  Vos vraies photos &amp; fichiers
                </h3>
                <p className="mt-0.5 text-[13px] text-neutral-500">
                  Jamais de faux plats générés par IA : envoyez vos photos au téléphone, nous nous occupons du détourage et de la retouche homogène.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <select
                  aria-label="Type de fichier à importer"
                  value={uploadKind}
                  onChange={(e) =>
                    setUploadKind(e.target.value as MediaAsset["kind"])
                  }
                  className="h-9 rounded-lg border border-neutral-200 bg-[#fafafa] px-2.5 text-[12.5px] font-medium text-neutral-700 outline-none"
                >
                  <option value="photo">Photo plat / lieu</option>
                  <option value="logo">Logo</option>
                  <option value="menu_pdf">Carte PDF</option>
                </select>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-neutral-900 px-3.5 text-[13px] font-medium text-white transition-colors hover:bg-neutral-800"
                >
                  <Upload className="size-3.5" />
                  Importer
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  multiple
                  accept="image/*,.pdf,.svg"
                  onChange={handleFileSelected}
                  className="hidden"
                />
              </div>
            </div>

            <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {state.media.map((asset) => (
                <div
                  key={asset.id}
                  className="group flex flex-col justify-between rounded-xl border border-neutral-200/80 bg-[#fafafa] p-3.5 transition-colors hover:border-neutral-300"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-3">
                      {asset.dataUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={asset.dataUrl}
                          alt={asset.filename}
                          className="size-11 shrink-0 rounded-lg border border-neutral-200 object-cover"
                        />
                      ) : (
                        <div
                          className="flex size-11 shrink-0 items-center justify-center rounded-lg text-white"
                          style={{ backgroundColor: asset.previewColor }}
                        >
                          {asset.kind === "menu_pdf" ? (
                            <FileText className="size-5" />
                          ) : asset.kind === "logo" ? (
                            <Sparkles className="size-5" />
                          ) : (
                            <ImageIcon className="size-5" />
                          )}
                        </div>
                      )}
                      <div className="min-w-0">
                        <p className="truncate text-[13px] font-medium text-neutral-900">
                          {asset.filename}
                        </p>
                        <p className="text-[11.5px] text-neutral-500">
                          {asset.sizeLabel} · {asset.uploadedAt}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeMediaAsset(asset.id)}
                      className="rounded-md p-1 text-neutral-400 opacity-0 transition-opacity group-hover:opacity-100 hover:bg-rose-50 hover:text-rose-600"
                      title="Supprimer"
                    >
                      <Trash2 className="size-3.5" />
                    </button>
                  </div>

                  <div className="mt-3 flex items-center justify-between border-t border-neutral-200/70 pt-2.5">
                    <span className="truncate text-[11.5px] text-neutral-500">
                      {asset.caption}
                    </span>
                    {asset.retouched ? (
                      <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10.5px] font-medium text-emerald-700">
                        <Check className="size-2.5" />
                        Retouché
                      </span>
                    ) : (
                      <span className="shrink-0 rounded-full bg-neutral-200/70 px-2 py-0.5 text-[10.5px] font-medium text-neutral-600">
                        Reçu
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
