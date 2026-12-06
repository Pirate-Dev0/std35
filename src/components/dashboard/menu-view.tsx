"use client";

import { useState } from "react";
import { Plus, X } from "lucide-react";
import { useDashboard } from "@/lib/dashboard/store";
import type { SiteContent } from "@/lib/dashboard/types";
import { cn } from "@/lib/utils";
import { useOverlays } from "./overlays";
import {
  buttonClass,
  EmptyState,
  FieldLabel,
  inputClass,
  PageHeader,
  Panel,
  Segmented,
  textareaClass,
} from "./ui";

/** La carte, présentée comme une vraie carte de restaurant (plat ……… prix). */
export function MenuView() {
  const { state, updateContent } = useDashboard();
  const { content } = state;
  const { toast } = useOverlays();

  const [mode, setMode] = useState<"plat" | "categorie">("plat");
  const [categoryId, setCategoryId] = useState(content.menu[0]?.id ?? "");
  const [name, setName] = useState("");
  const [price, setPrice] = useState("");
  const [description, setDescription] = useState("");
  const [categoryTitle, setCategoryTitle] = useState("");

  const totalItems = content.menu.reduce((sum, c) => sum + c.items.length, 0);

  async function commit(next: SiteContent["menu"], message: string) {
    const res = await updateContent((prev) => ({ ...prev, menu: next }));
    toast(res.ok ? message : res.error, res.ok ? "ok" : "error");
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
                { id: `item_${Date.now()}`, name: name.trim(), price: price.trim() || "—", description: description.trim() },
              ],
            }
          : cat
      ),
      `« ${name.trim()} » ajouté à la carte.`
    );
    setName("");
    setPrice("");
    setDescription("");
  }

  function handleAddCategory(e: React.FormEvent) {
    e.preventDefault();
    if (!categoryTitle.trim()) return;
    const id = `cat_${Date.now()}`;
    commit([...content.menu, { id, title: categoryTitle.trim(), items: [] }], `Catégorie « ${categoryTitle.trim()} » créée.`);
    setCategoryId(id);
    setCategoryTitle("");
    setMode("plat");
  }

  function removeItem(catId: string, itemId: string, itemName: string) {
    commit(
      content.menu.map((cat) => (cat.id === catId ? { ...cat, items: cat.items.filter((i) => i.id !== itemId) } : cat)),
      `« ${itemName} » retiré de la carte.`
    );
  }

  function removeCategory(catId: string) {
    commit(
      content.menu.filter((cat) => cat.id !== catId),
      "Catégorie supprimée."
    );
  }

  return (
    <div className="space-y-12">
      <PageHeader
        title="Menu"
        subtitle={`${content.menu.length} catégories, ${totalItems} plats. Les changements partent sur votre site à la prochaine mise à jour.`}
      />

      <div className="grid grid-cols-1 items-start gap-12 lg:grid-cols-[minmax(0,1fr)_352px]">
        {/* La carte */}
        <div className="space-y-12">
          {content.menu.length === 0 && (
            <EmptyState
              title="Votre carte est vide."
              text="Commencez par une catégorie (Entrées, Burgers, Boissons…), puis ajoutez vos plats avec leur prix."
              action={
                <button type="button" onClick={() => setMode("categorie")} className={buttonClass("primary", "sm")}>
                  Créer une catégorie
                </button>
              }
            />
          )}

          {content.menu.map((cat) => (
            <section key={cat.id}>
              <div className="flex items-baseline justify-between gap-4 border-b-2 border-dash-fg pb-2">
                <h2 className="font-wide text-[20px] font-bold text-dash-fg">{cat.title}</h2>
                {cat.items.length === 0 ? (
                  <button type="button" onClick={() => removeCategory(cat.id)} className={buttonClass("ghost")}>
                    Supprimer
                  </button>
                ) : (
                  <span className="text-[13px] text-dash-muted tabular-nums">
                    {cat.items.length} plat{cat.items.length > 1 ? "s" : ""}
                  </span>
                )}
              </div>

              <ul className="divide-y divide-dash-line">
                {cat.items.map((item) => (
                  <li key={item.id} className="group flex items-start gap-4 py-4">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-baseline gap-2">
                        <p className="shrink-0 text-[15px] font-semibold text-dash-fg">{item.name}</p>
                        <span aria-hidden className="mb-1 flex-1 border-b border-dotted border-dash-line-strong" />
                        <p className="shrink-0 text-[15px] font-semibold text-dash-fg tabular-nums">{item.price}</p>
                      </div>
                      {item.description && (
                        <p className="mt-1 text-[15px] leading-relaxed text-dash-muted">{item.description}</p>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => removeItem(cat.id, item.id, item.name)}
                      title="Retirer ce plat"
                      aria-label={`Retirer ${item.name}`}
                      className="mt-1 rounded-full text-dash-faint transition-colors hover:text-dash-danger-fg"
                    >
                      <X className="size-4" />
                    </button>
                  </li>
                ))}
                {cat.items.length === 0 && (
                  <li className="py-4 text-[15px] text-dash-muted">Aucun plat dans cette catégorie.</li>
                )}
              </ul>
            </section>
          ))}
        </div>

        {/* Ajout */}
        <Panel className="lg:sticky lg:top-24">
          <h2 className="font-wide text-[20px] font-bold text-dash-fg">Ajouter</h2>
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
            <form onSubmit={handleAddItem} className="mt-6 space-y-4">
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
              <div className="grid grid-cols-[1fr_104px] gap-2">
                <div>
                  <FieldLabel htmlFor="item-name">Nom</FieldLabel>
                  <input
                    id="item-name"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Le Double Cheddar"
                    className={inputClass}
                  />
                </div>
                <div>
                  <FieldLabel htmlFor="item-price">Prix</FieldLabel>
                  <input
                    id="item-price"
                    value={price}
                    onChange={(e) => setPrice(e.target.value)}
                    placeholder="12,90 €"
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
                  placeholder="Deux steaks, cheddar affiné, oignons confits"
                  className={textareaClass}
                />
              </div>
              <button type="submit" className={cn(buttonClass("primary"), "w-full")}>
                <Plus className="size-4" />
                Ajouter à la carte
              </button>
            </form>
          ) : (
            <form onSubmit={handleAddCategory} className="mt-6 space-y-4">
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
              <button type="submit" className={cn(buttonClass("primary"), "w-full")}>
                <Plus className="size-4" />
                Créer la catégorie
              </button>
            </form>
          )}

          <p className="mt-6 text-[13px] leading-relaxed text-dash-muted">
            Nouvelle carte de saison complète ? Envoyez plutôt votre PDF dans une demande de modification.
          </p>
        </Panel>
      </div>
    </div>
  );
}
