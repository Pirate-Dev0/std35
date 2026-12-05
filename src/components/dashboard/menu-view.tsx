"use client";

import { useState } from "react";
import { NotebookText, Plus, Trash2 } from "lucide-react";
import { useDashboard } from "@/lib/dashboard/store";
import type { SiteContent } from "@/lib/dashboard/types";
import { useOverlays } from "./overlays";
import { SitePhonePreview } from "./site-phone-preview";
import {
  buttonClass,
  Card,
  CardHint,
  CardTitle,
  EmptyState,
  FieldLabel,
  inputClass,
  PageHeader,
  Segmented,
  textareaClass,
} from "./ui";

export function MenuView() {
  const { state, updateContent } = useDashboard();
  const { client, content } = state;
  const { toast } = useOverlays();

  const [mode, setMode] = useState<"plat" | "categorie">("plat");
  const [categoryId, setCategoryId] = useState(content.menu[0]?.id ?? "");
  const [name, setName] = useState("");
  const [price, setPrice] = useState("");
  const [description, setDescription] = useState("");
  const [categoryTitle, setCategoryTitle] = useState("");

  const totalItems = content.menu.reduce((sum, c) => sum + c.items.length, 0);

  function commit(next: SiteContent["menu"], message: string) {
    updateContent((prev) => ({ ...prev, menu: next }));
    toast(message);
  }

  function handleAddItem(e: React.FormEvent) {
    e.preventDefault();
    const target = categoryId || content.menu[0]?.id;
    if (!name.trim() || !target) return;
    commit(
      content.menu.map((cat) =>
        cat.id === target
          ? {
              ...cat,
              items: [
                ...cat.items,
                {
                  id: `item_${Date.now()}`,
                  name: name.trim(),
                  price: price.trim() || "—",
                  description: description.trim(),
                },
              ],
            }
          : cat
      ),
      "Plat ajouté à votre carte."
    );
    setName("");
    setPrice("");
    setDescription("");
  }

  function handleAddCategory(e: React.FormEvent) {
    e.preventDefault();
    if (!categoryTitle.trim()) return;
    const id = `cat_${Date.now()}`;
    commit(
      [...content.menu, { id, title: categoryTitle.trim(), items: [] }],
      "Catégorie créée."
    );
    setCategoryId(id);
    setCategoryTitle("");
    setMode("plat");
  }

  function removeItem(catId: string, itemId: string) {
    commit(
      content.menu.map((cat) =>
        cat.id === catId ? { ...cat, items: cat.items.filter((i) => i.id !== itemId) } : cat
      ),
      "Plat retiré."
    );
  }

  function removeCategory(catId: string) {
    commit(
      content.menu.filter((cat) => cat.id !== catId),
      "Catégorie supprimée."
    );
  }

  return (
    <div className="space-y-8">
      <PageHeader
        title="Menu"
        subtitle={`${content.menu.length} catégories · ${totalItems} plats affichés sur votre site`}
      />

      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-2 xl:grid-cols-[minmax(0,1fr)_300px_minmax(0,1fr)]">
        {/* Carte actuelle */}
        <div className="order-1 space-y-5">
          {content.menu.length === 0 && (
            <Card flush>
              <EmptyState
                icon={NotebookText}
                title="Votre carte est vide"
                text="Créez une première catégorie (Entrées, Burgers, Boissons…) puis ajoutez vos plats avec leur prix."
                action={
                  <button type="button" onClick={() => setMode("categorie")} className={buttonClass("primary", "sm")}>
                    <Plus className="size-3.5" />
                    Créer une catégorie
                  </button>
                }
              />
            </Card>
          )}
          {content.menu.map((cat) => (
            <Card key={cat.id} flush>
              <div className="flex items-center justify-between gap-3 px-5 pt-5 pb-3">
                <div className="min-w-0">
                  <h2 className="truncate text-[14.5px] font-semibold text-dash-fg">{cat.title}</h2>
                  <p className="text-[12px] text-dash-muted tabular-nums">
                    {cat.items.length} plat{cat.items.length > 1 ? "s" : ""}
                  </p>
                </div>
                {cat.items.length === 0 && (
                  <button
                    type="button"
                    onClick={() => removeCategory(cat.id)}
                    className={buttonClass("ghost", "sm")}
                  >
                    <Trash2 className="size-3.5" />
                    Supprimer
                  </button>
                )}
              </div>
              <div className="divide-y divide-dash-line border-t border-dash-line">
                {cat.items.map((item) => (
                  <div key={item.id} className="group flex items-start gap-3 px-5 py-3.5">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-baseline justify-between gap-3">
                        <p className="text-[13.5px] font-semibold text-dash-fg">{item.name}</p>
                        <p className="shrink-0 text-[13px] font-semibold text-dash-fg tabular-nums">
                          {item.price}
                        </p>
                      </div>
                      {item.description && (
                        <p className="mt-0.5 text-[12.5px] leading-relaxed text-dash-muted">
                          {item.description}
                        </p>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => removeItem(cat.id, item.id)}
                      title="Retirer ce plat"
                      aria-label={`Retirer ${item.name}`}
                      className="rounded-[8px] p-1.5 text-dash-faint transition-colors hover:bg-dash-danger-soft hover:text-dash-danger-fg"
                    >
                      <Trash2 className="size-3.5" />
                    </button>
                  </div>
                ))}
                {cat.items.length === 0 && (
                  <p className="px-5 py-4 text-[12.5px] text-dash-faint">
                    Aucun plat dans cette catégorie.
                  </p>
                )}
              </div>
            </Card>
          ))}
        </div>

        {/* Aperçu en direct */}
        <div className="order-2 lg:order-3 lg:col-span-2 xl:order-2 xl:col-span-1">
          <SitePhonePreview client={client} content={content} initialTab="menu" />
        </div>

        {/* Ajout */}
        <div className="order-3 space-y-5 lg:order-2 xl:order-3">
          <Card>
            <CardTitle>Ajouter</CardTitle>
            <Segmented
              className="mt-4"
              ariaLabel="Type d'ajout"
              value={mode}
              onChange={setMode}
              options={[
                { value: "plat", label: "Un plat" },
                { value: "categorie", label: "Une catégorie" },
              ]}
            />

            {mode === "plat" ? (
              <form onSubmit={handleAddItem} className="mt-4 space-y-4">
                <div>
                  <FieldLabel htmlFor="item-cat">Catégorie</FieldLabel>
                  <select
                    id="item-cat"
                    value={categoryId}
                    onChange={(e) => setCategoryId(e.target.value)}
                    className={inputClass}
                  >
                    {content.menu.map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {cat.title}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="grid grid-cols-[1fr_110px] gap-3">
                  <div>
                    <FieldLabel htmlFor="item-name">Nom</FieldLabel>
                    <input
                      id="item-name"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Burrata crémeuse"
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <FieldLabel htmlFor="item-price">Prix</FieldLabel>
                    <input
                      id="item-price"
                      value={price}
                      onChange={(e) => setPrice(e.target.value)}
                      placeholder="12,00 €"
                      className={inputClass}
                    />
                  </div>
                </div>
                <div>
                  <FieldLabel htmlFor="item-desc">Description</FieldLabel>
                  <textarea
                    id="item-desc"
                    rows={2}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Tomates anciennes, basilic, huile d'olive"
                    className={textareaClass}
                  />
                </div>
                <button type="submit" className={buttonClass("primary") + " w-full"}>
                  <Plus className="size-4" />
                  Ajouter à la carte
                </button>
              </form>
            ) : (
              <form onSubmit={handleAddCategory} className="mt-4 space-y-4">
                <div>
                  <FieldLabel htmlFor="cat-title">Nom de la catégorie</FieldLabel>
                  <input
                    id="cat-title"
                    required
                    value={categoryTitle}
                    onChange={(e) => setCategoryTitle(e.target.value)}
                    placeholder="Desserts"
                    className={inputClass}
                  />
                </div>
                <button type="submit" className={buttonClass("primary") + " w-full"}>
                  <Plus className="size-4" />
                  Créer la catégorie
                </button>
              </form>
            )}

          </Card>

          <Card>
            <CardTitle>Bon à savoir</CardTitle>
            <CardHint>
              Les changements de carte sont enregistrés tout de suite et repris sur votre site lors de la
              prochaine mise à jour. Pour une carte saisonnière complète, envoyez plutôt une demande de
              modification avec votre PDF.
            </CardHint>
          </Card>
        </div>
      </div>
    </div>
  );
}
