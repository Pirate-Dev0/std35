"use client";

import { useState } from "react";
import { PencilLine, Plus, Trash2 } from "lucide-react";
import { useDashboard } from "@/lib/dashboard/store";
import type { MenuItem, SiteContent } from "@/lib/dashboard/types";
import { cn } from "@/lib/utils";
import { plural } from "./format";
import { useOverlays } from "./overlays";
import {
  buttonClass,
  EmptyState,
  FieldLabel,
  iconButtonClass,
  inputClass,
  PageHeader,
  Panel,
  Segmented,
  SectionTitle,
  textareaClass,
  isOnboarding,
  TransmitFooter,
} from "./ui";

/** La carte, présentée comme une vraie carte de restaurant (plat ……… prix). Chaque plat se modifie sur place. */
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
  const [editingId, setEditingId] = useState<string | null>(null);

  const totalItems = content.menu.reduce((sum, c) => sum + c.items.length, 0);

  // Affichage immédiat ; si l'enregistrement échoue, la carte revient à la dernière version enregistrée.
  function setMenu(updater: (menu: SiteContent["menu"]) => SiteContent["menu"]) {
    void updateContent((prev) => ({ ...prev, menu: updater(prev.menu) })).then((res) => {
      if (!res.ok) toast(res.error, "error");
    });
  }

  async function handleTransmit() {
    const res = await updateContent((prev) => prev, true);
    toast(res.ok ? "Contenu transmis à l'équipe STD35. Merci !" : res.error, res.ok ? "ok" : "error");
  }

  function handleAddItem(e: React.FormEvent) {
    e.preventDefault();
    const target = categoryId || content.menu[0]?.id;
    if (!name.trim() || !target) return;
    const item: MenuItem = {
      id: `item_${Date.now()}`,
      name: name.trim(),
      price: price.trim() || "—",
      description: description.trim(),
    };
    setMenu((menu) => menu.map((cat) => (cat.id === target ? { ...cat, items: [...cat.items, item] } : cat)));
    toast(`« ${item.name} » ajouté à la carte.`);
    setName("");
    setPrice("");
    setDescription("");
  }

  function handleAddCategory(e: React.FormEvent) {
    e.preventDefault();
    if (!categoryTitle.trim()) return;
    const id = `cat_${Date.now()}`;
    setMenu((menu) => [...menu, { id, title: categoryTitle.trim(), items: [] }]);
    toast(`Catégorie « ${categoryTitle.trim()} » créée.`);
    setCategoryId(id);
    setCategoryTitle("");
    setMode("plat");
  }

  function saveItem(catId: string, next: MenuItem) {
    setMenu((menu) =>
      menu.map((cat) =>
        cat.id === catId ? { ...cat, items: cat.items.map((i) => (i.id === next.id ? next : i)) } : cat,
      ),
    );
    setEditingId(null);
    toast(`« ${next.name} » mis à jour.`);
  }

  /* Suppressions sans fenêtre de confirmation, mais avec « Annuler » dans le toast. */
  function removeItem(catId: string, item: MenuItem) {
    const cat = content.menu.find((c) => c.id === catId);
    const index = cat ? cat.items.findIndex((i) => i.id === item.id) : -1;
    setMenu((menu) => menu.map((c) => (c.id === catId ? { ...c, items: c.items.filter((i) => i.id !== item.id) } : c)));
    toast(`« ${item.name} » retiré de la carte.`, "ok", {
      label: "Annuler",
      onClick: () =>
        setMenu((menu) =>
          menu.map((c) => {
            if (c.id !== catId || c.items.some((i) => i.id === item.id)) return c;
            const items = [...c.items];
            items.splice(Math.max(0, index), 0, item);
            return { ...c, items };
          }),
        ),
    });
  }

  function removeCategory(catId: string) {
    const index = content.menu.findIndex((c) => c.id === catId);
    const removed = content.menu[index];
    if (!removed) return;
    setMenu((menu) => menu.filter((c) => c.id !== catId));
    toast(`Catégorie « ${removed.title} » supprimée.`, "ok", {
      label: "Annuler",
      onClick: () =>
        setMenu((menu) => {
          if (menu.some((c) => c.id === catId)) return menu;
          const next = [...menu];
          next.splice(index, 0, removed);
          return next;
        }),
    });
  }

  return (
    <div className="space-y-8">
      <PageHeader
        title="Menu"
        subtitle={`${content.menu.length} ${plural(content.menu.length, "catégorie")}, ${totalItems} ${plural(totalItems, "plat")}. Vos changements partent sur votre site à la prochaine mise à jour.`}
        actions={
          <a href="#ajouter" className={cn(buttonClass("secondary", "sm"), "lg:hidden")}>
            <Plus className="size-4" />
            Ajouter
          </a>
        }
      />

      <div className="grid grid-cols-1 items-start gap-10 lg:grid-cols-[minmax(0,1fr)_320px]">
        {/* La carte */}
        <div className="space-y-10">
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
              <div className="flex min-h-9 items-center justify-between gap-4 border-b border-dash-line pb-2">
                <SectionTitle>{cat.title}</SectionTitle>
                {cat.items.length === 0 ? (
                  <button
                    type="button"
                    onClick={() => removeCategory(cat.id)}
                    className={cn(buttonClass("ghost"), "shrink-0 text-dash-muted")}
                  >
                    Supprimer la catégorie
                  </button>
                ) : (
                  <span className="shrink-0 text-meta whitespace-nowrap text-dash-muted tabular-nums">
                    {cat.items.length} {plural(cat.items.length, "plat")}
                  </span>
                )}
              </div>

              <ul className="divide-y divide-dash-line">
                {cat.items.map((item) =>
                  editingId === item.id ? (
                    <li key={item.id} className="py-3">
                      <ItemEditor
                        item={item}
                        onCancel={() => setEditingId(null)}
                        onSave={(next) => saveItem(cat.id, next)}
                      />
                    </li>
                  ) : (
                    <li key={item.id} className="group flex items-start gap-2 py-4">
                      <div className="min-w-0 flex-1">
                        <div className="flex items-baseline gap-2">
                          <p className="min-w-0 text-body font-semibold text-dash-fg">{item.name}</p>
                          <span
                            aria-hidden
                            className="mb-1 min-w-4 flex-1 border-b border-dotted border-dash-line-strong"
                          />
                          <p className="shrink-0 text-body font-semibold text-dash-fg tabular-nums">{item.price}</p>
                        </div>
                        {item.description && <p className="mt-0.5 text-ui text-dash-muted">{item.description}</p>}
                      </div>
                      {/* Actions : toujours visibles au doigt, au survol à la souris */}
                      <div className="-mt-1.5 flex shrink-0 items-center transition-opacity pointer-fine:opacity-0 pointer-fine:group-focus-within:opacity-100 pointer-fine:group-hover:opacity-100 sm:-mt-0.5">
                        <button
                          type="button"
                          onClick={() => setEditingId(item.id)}
                          aria-label={`Modifier ${item.name}`}
                          title="Modifier"
                          className={iconButtonClass()}
                        >
                          <PencilLine className="size-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => removeItem(cat.id, item)}
                          aria-label={`Retirer ${item.name}`}
                          title="Retirer de la carte"
                          className={iconButtonClass("hover:bg-dash-danger-soft hover:text-dash-danger-fg")}
                        >
                          <Trash2 className="size-4" />
                        </button>
                      </div>
                    </li>
                  ),
                )}
                {cat.items.length === 0 && (
                  <li className="py-4 text-ui text-dash-muted">Aucun plat dans cette catégorie.</li>
                )}
              </ul>
            </section>
          ))}
        </div>

        {/* Ajout */}
        <Panel id="ajouter" className="scroll-mt-20 lg:sticky lg:top-6">
          <SectionTitle>Ajouter</SectionTitle>
          <Segmented
            className="mt-3"
            ariaLabel="Type d'ajout"
            value={mode}
            onChange={setMode}
            options={[
              { value: "plat", label: "Un plat" },
              { value: "categorie", label: "Une catégorie" },
            ]}
          />

          {mode === "plat" ? (
            <form onSubmit={handleAddItem} className="mt-5 space-y-5">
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
              <div className="grid grid-cols-[minmax(0,1fr)_104px] gap-3">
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
                    inputMode="decimal"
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
            <form onSubmit={handleAddCategory} className="mt-5 space-y-5">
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

          <p className="mt-5 text-meta text-dash-muted">
            Nouvelle carte de saison complète ? Envoyez plutôt votre PDF dans une demande de modification.
          </p>
        </Panel>
      </div>

      {isOnboarding(state.client.siteStatus) && <TransmitFooter onTransmit={handleTransmit} />}
    </div>
  );
}

/** Modification d'un plat sur place : nom, prix, description. Échap annule. */
function ItemEditor({
  item,
  onSave,
  onCancel,
}: {
  item: MenuItem;
  onSave: (next: MenuItem) => void;
  onCancel: () => void;
}) {
  const [name, setName] = useState(item.name);
  const [price, setPrice] = useState(item.price);
  const [description, setDescription] = useState(item.description);
  const id = `edit-${item.id}`;

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    onSave({ ...item, name: name.trim(), price: price.trim() || "—", description: description.trim() });
  }

  return (
    <form
      onSubmit={handleSubmit}
      onKeyDown={(e) => e.key === "Escape" && onCancel()}
      className="space-y-5 rounded-[12px] border border-dash-line bg-dash-subtle p-4"
    >
      <div className="grid grid-cols-[minmax(0,1fr)_104px] gap-3">
        <div>
          <FieldLabel htmlFor={`${id}-name`}>Nom</FieldLabel>
          <input
            id={`${id}-name`}
            autoFocus
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            className={inputClass}
          />
        </div>
        <div>
          <FieldLabel htmlFor={`${id}-price`}>Prix</FieldLabel>
          <input
            id={`${id}-price`}
            inputMode="decimal"
            value={price}
            onChange={(e) => setPrice(e.target.value)}
            className={inputClass}
          />
        </div>
      </div>
      <div>
        <FieldLabel htmlFor={`${id}-desc`}>Description</FieldLabel>
        <textarea
          id={`${id}-desc`}
          rows={3}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          className={textareaClass}
        />
      </div>
      <div className="flex justify-end gap-2">
        <button type="button" onClick={onCancel} className={buttonClass("secondary", "sm")}>
          Annuler
        </button>
        <button type="submit" className={buttonClass("primary", "sm")}>
          Enregistrer
        </button>
      </div>
    </form>
  );
}
