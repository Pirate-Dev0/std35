"use client";

import { useEffect, useState } from "react";
import { Copy, Plus, X } from "lucide-react";
import { useDashboard } from "@/lib/dashboard/store";
import type { OpeningHour } from "@/lib/dashboard/types";
import { cn } from "@/lib/utils";
import { plural } from "./format";
import { useOverlays } from "./overlays";
import { formatDayHours, SitePhonePreview } from "./site-phone-preview";
import { buttonClass, isOnboarding, PageHeader, SaveBar, Section, SectionTitle, Switch, TransmitFooter } from "./ui";

/* Les créneaux sont stockés en texte (« 11:45 – 14:30 ») : on les découpe pour les champs heure. */
function slotParts(slot: string): [string, string] {
  const [a = "", b = ""] = slot.split(/\s*[–-]\s*/);
  const norm = (v: string) => {
    const m = v.trim().match(/^(\d{1,2})[:h](\d{2})$/);
    return m ? `${m[1].padStart(2, "0")}:${m[2]}` : "";
  };
  return [norm(a), norm(b)];
}

type Service = "lunch" | "dinner";

const SERVICE_LABEL: Record<Service, string> = { lunch: "Midi", dinner: "Soir" };

/** Créneaux proposés quand on rajoute un service. */
const DEFAULT_SLOTS: Record<Service, string> = { lunch: "12:00 – 14:30", dinner: "19:00 – 22:30" };

function openPicker(e: React.MouseEvent<HTMLInputElement>) {
  try {
    e.currentTarget.showPicker?.();
  } catch {
    // sélecteur indisponible (ancien navigateur, iframe) : la saisie au clavier reste possible
  }
}

const DAYS_FR = ["Dimanche", "Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi"];

/** Grille commune aux en-têtes et aux lignes (ordinateur) : jour + interrupteur, midi, soir. */
const ROW_GRID = "md:grid-cols-[152px_minmax(0,1fr)_minmax(0,1fr)]";

export function HoursView() {
  const { state, updateContent } = useDashboard();
  const { client, content } = state;
  const [draft, setDraft] = useState<OpeningHour[]>(content.hours);
  const { toast, openModificationModal } = useOverlays();
  const [todayName, setTodayName] = useState<string | null>(null);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- jour lu côté navigateur (export statique)
    setTodayName(DAYS_FR[new Date().getDay()]);
  }, []);

  const dirty = JSON.stringify(draft) !== JSON.stringify(content.hours);
  const openDays = draft.filter((d) => formatDayHours(d) !== "Fermé").length;

  function patchDay(index: number, patch: Partial<OpeningHour>) {
    setDraft((prev) => prev.map((row, i) => (i === index ? { ...row, ...patch } : row)));
  }

  function setSlot(index: number, service: Service, part: 0 | 1, value: string) {
    const [from, to] = slotParts(draft[index][service]);
    const [f, t] = part === 0 ? [value, to] : [from, value];
    // Un seul champ rempli : la saisie en cours reste lisible (« 11:45 – »).
    const text = f || t ? `${f} – ${t}`.trim() : "";
    patchDay(index, { [service]: text });
  }

  function copyToOpenDays(sourceIndex: number) {
    const source = draft[sourceIndex];
    setDraft((prev) =>
      prev.map((row, i) =>
        i === sourceIndex || row.closed ? row : { ...row, lunch: source.lunch, dinner: source.dinner },
      ),
    );
    toast(`Horaires du ${source.day.toLowerCase()} copiés sur les autres jours ouverts. Pensez à enregistrer.`, "info");
  }

  async function handleSave() {
    const res = await updateContent((prev) => ({ ...prev, hours: draft }));
    toast(res.ok ? "Horaires enregistrés." : res.error, res.ok ? "ok" : "error");
  }

  // Transmettre envoie aussi les horaires en cours de saisie.
  async function handleTransmit() {
    const res = await updateContent((prev) => ({ ...prev, hours: draft }), true);
    toast(res.ok ? "Contenu transmis à l'équipe STD35. Merci !" : res.error, res.ok ? "ok" : "error");
  }

  // Le jour modèle doit avoir au moins un créneau : copier un jour vide effacerait toute la semaine.
  const firstOpenIndex = draft.findIndex((d) => !d.closed && (d.lunch.trim() !== "" || d.dinner.trim() !== ""));
  // Champs heure sans bordure, posés dans le créneau ; un clic ouvre le sélecteur du navigateur.
  // Largeur naturelle (w-auto) : « 11:45 » en 24 h comme « 11:45 AM » en 12 h s'affichent en entier.
  const timeInput =
    "h-9 w-auto min-w-0 flex-none cursor-pointer bg-transparent px-1 text-base font-semibold text-dash-fg tabular-nums outline-none sm:text-ui [&::-webkit-calendar-picker-indicator]:hidden";

  return (
    <div className="space-y-8">
      <PageHeader
        title="Horaires"
        subtitle={`Ouvert ${openDays} ${plural(openDays, "jour")} sur 7. Affichés sur votre site et dans le bloc contact.`}
      />

      <div className="grid grid-cols-1 items-start gap-10 xl:grid-cols-[minmax(0,1fr)_300px]">
        <div className="space-y-10">
          <section className="overflow-hidden rounded-[12px] border border-dash-line bg-dash-card">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-dash-line px-4 py-3 sm:px-5">
              <SectionTitle>Semaine type</SectionTitle>
              {firstOpenIndex >= 0 && (
                <button
                  type="button"
                  onClick={() => copyToOpenDays(firstOpenIndex)}
                  className={buttonClass("secondary", "sm")}
                >
                  <Copy className="size-4" />
                  Copier le {draft[firstOpenIndex].day.toLowerCase()} partout
                </button>
              )}
            </div>

            {/* En-têtes de colonnes (à partir de la tablette) : « Midi » et « Soir » ne sont plus répétés 12 fois */}
            <div
              aria-hidden
              className={cn(
                "hidden gap-3 border-b border-dash-line bg-dash-subtle px-5 py-2 text-meta font-semibold text-dash-muted md:grid",
                ROW_GRID,
              )}
            >
              <span>Jour</span>
              <span>{SERVICE_LABEL.lunch}</span>
              <span>{SERVICE_LABEL.dinner}</span>
            </div>

            <ul className="divide-y divide-dash-line">
              {draft.map((row, index) => {
                const isToday = row.day === todayName;
                return (
                  <li
                    key={row.day}
                    className={cn("grid grid-cols-1 gap-3 px-4 py-3 sm:px-5 md:items-center", ROW_GRID)}
                  >
                    <div className="flex items-center justify-between gap-3 md:pr-3">
                      <div className="min-w-0">
                        <p className={cn("text-ui font-semibold", row.closed ? "text-dash-muted" : "text-dash-fg")}>
                          {row.day}
                        </p>
                        {isToday && <p className="text-meta text-dash-muted">Aujourd&apos;hui</p>}
                      </div>
                      <Switch
                        checked={!row.closed}
                        onChange={(open) => patchDay(index, { closed: !open })}
                        label={`${row.day} ouvert`}
                      />
                    </div>

                    {row.closed ? (
                      <p className="flex h-10 items-center text-ui text-dash-muted md:col-span-2">
                        Fermé toute la journée
                      </p>
                    ) : (
                      (["lunch", "dinner"] as Service[]).map((service) => {
                        const [from, to] = slotParts(row[service]);
                        const label = SERVICE_LABEL[service];
                        if (!from && !to) {
                          return (
                            <button
                              key={service}
                              type="button"
                              onClick={() => patchDay(index, { [service]: DEFAULT_SLOTS[service] })}
                              className="inline-flex h-11 items-center justify-center gap-2 rounded-[8px] border border-dashed border-dash-line-strong text-ui font-medium text-dash-muted transition-colors hover:border-dash-fg hover:text-dash-fg sm:h-10"
                            >
                              <Plus className="size-4" />
                              Ajouter le {label.toLowerCase()}
                            </button>
                          );
                        }
                        return (
                          <div
                            key={service}
                            className="flex h-11 items-center gap-1 rounded-[8px] border border-dash-line bg-dash-subtle pr-1 pl-3 transition-[border-color,box-shadow] focus-within:border-dash-accent focus-within:ring-4 focus-within:ring-dash-accent/15 sm:h-10"
                          >
                            <span className="w-10 shrink-0 text-meta font-semibold text-dash-muted md:hidden">
                              {label}
                            </span>
                            <input
                              type="time"
                              aria-label={`${row.day} ${label.toLowerCase()}, ouverture`}
                              value={from}
                              onChange={(e) => setSlot(index, service, 0, e.target.value)}
                              onClick={openPicker}
                              className={timeInput}
                            />
                            <span aria-hidden className="text-ui text-dash-faint">
                              –
                            </span>
                            <input
                              type="time"
                              aria-label={`${row.day} ${label.toLowerCase()}, fermeture`}
                              value={to}
                              onChange={(e) => setSlot(index, service, 1, e.target.value)}
                              onClick={openPicker}
                              className={timeInput}
                            />
                            <button
                              type="button"
                              onClick={() => patchDay(index, { [service]: "" })}
                              aria-label={`Retirer le service du ${label.toLowerCase()} du ${row.day.toLowerCase()}`}
                              className="ml-auto flex size-8 shrink-0 items-center justify-center rounded-full text-dash-muted transition-colors hover:bg-dash-hover hover:text-dash-fg"
                            >
                              <X className="size-4" />
                            </button>
                          </div>
                        );
                      })
                    )}
                  </li>
                );
              })}
            </ul>
          </section>

          <Section
            title="Fermeture exceptionnelle ou congés"
            hint="Jours fériés, vacances, travaux : prévenez-nous et on ajoute un bandeau d'information sur votre site."
          >
            <button
              type="button"
              onClick={() => openModificationModal("Bandeau de fermeture exceptionnelle")}
              className={cn(
                buttonClass("primary"),
                // Action importante : rouge plein, sur toute la largeur (#dc2626 garde un bon contraste en clair comme en sombre)
                "w-full bg-red-600 hover:bg-red-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600"
              )}
            >
              Prévenir STD35
            </button>
          </Section>
        </div>

        {/* Aperçu en direct, sur grand écran seulement (sur mobile, c'est un téléphone dans un téléphone) */}
        <aside className="hidden xl:sticky xl:top-6 xl:block">
          <SitePhonePreview client={client} content={{ ...content, hours: draft }} initialTab="horaires" />
          <p className="mt-3 text-center text-meta text-dash-muted">
            {dirty ? "Vos changements, pas encore enregistrés" : "Ce que voient vos clients"}
          </p>
        </aside>
      </div>

      {isOnboarding(client.siteStatus) && <TransmitFooter onTransmit={handleTransmit} />}

      <SaveBar visible={dirty} onSave={handleSave} onDiscard={() => setDraft(content.hours)} />
    </div>
  );
}
