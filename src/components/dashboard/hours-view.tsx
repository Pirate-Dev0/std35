"use client";

import { useEffect, useState } from "react";
import { ArrowRight, Check, Copy, Plus, X } from "lucide-react";
import { useDashboard } from "@/lib/dashboard/store";
import type { OpeningHour } from "@/lib/dashboard/types";
import { cn } from "@/lib/utils";
import { useOverlays } from "./overlays";
import { formatDayHours, SitePhonePreview } from "./site-phone-preview";
import { buttonClass, PageHeader, Section, Switch } from "./ui";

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

export function HoursView() {
  const { state, updateContent } = useDashboard();
  const { client, content } = state;
  const [draft, setDraft] = useState<OpeningHour[]>(content.hours);
  const { toast, openModificationModal } = useOverlays();
  const [todayName, setTodayName] = useState<string | null>(null);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- jour lu côté navigateur (évite un écart serveur / navigateur)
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
        i === sourceIndex || row.closed ? row : { ...row, lunch: source.lunch, dinner: source.dinner }
      )
    );
    flash(`Horaires du ${source.day.toLowerCase()} copiés sur les autres jours ouverts.`);
  }

  function flash(message: string) {
    toast(message);
  }

  async function handleSave() {
    const res = await updateContent((prev) => ({ ...prev, hours: draft }));
    toast(res.ok ? "Horaires enregistrés." : res.error, res.ok ? "ok" : "error");
  }

  const firstOpenIndex = draft.findIndex((d) => !d.closed);
  // Champs heure sans bordure, posés dans la pastille bleu clair ; un clic ouvre le sélecteur du navigateur.
  const timeInput =
    "h-8 w-full min-w-0 cursor-pointer bg-transparent text-center text-[15px] font-semibold text-dash-fg tabular-nums outline-none [&::-webkit-calendar-picker-indicator]:hidden";

  return (
    <div className="space-y-12">
      <PageHeader
        title="Horaires"
        subtitle={`Ouvert ${openDays} jour${openDays > 1 ? "s" : ""} sur 7. Affichés sur votre site et dans le bloc contact.`}
        actions={
          <>
            {dirty && (
              <button type="button" onClick={() => setDraft(content.hours)} className={buttonClass("secondary")}>
                Annuler
              </button>
            )}
            <button type="button" onClick={handleSave} disabled={!dirty} className={buttonClass("primary")}>
              <Check className="size-4" />
              Enregistrer
            </button>
          </>
        }
      />

      <div className="grid grid-cols-1 items-start gap-12 lg:grid-cols-[minmax(0,1fr)_288px]">
        <div className="space-y-12">
          {/* Semaine type : carte blanche, ombre bleutée, chaque service dans une pastille bleu clair */}
          <section className="overflow-hidden rounded-[20px] border border-dash-line bg-dash-card shadow-[0_12px_32px_-16px_rgb(31_91_255/0.35)]">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-dash-line px-6 py-4">
              <div className="flex items-center gap-4">
                <h2 className="font-wide text-[20px] font-bold text-dash-fg">Semaine type</h2>
                <span className="rounded-full bg-dash-accent/10 px-2 py-1 text-[13px] font-semibold text-dash-accent tabular-nums">
                  Ouvert {openDays} j / 7
                </span>
              </div>
              {firstOpenIndex >= 0 && (
                <button
                  type="button"
                  onClick={() => copyToOpenDays(firstOpenIndex)}
                  className="inline-flex items-center gap-2 rounded-full px-2 py-1 text-[13px] font-semibold text-dash-accent transition-colors hover:bg-dash-accent/10"
                >
                  <Copy className="size-4" />
                  Copier le {draft[firstOpenIndex].day.toLowerCase()} partout
                </button>
              )}
            </div>

            <ul>
              {draft.map((row, index) => {
                const isToday = row.day === todayName;
                return (
                  <li
                    key={row.day}
                    className={cn(
                      "grid grid-cols-1 gap-4 border-b border-dash-line px-6 py-4 last:border-b-0 md:grid-cols-[160px_1fr] md:items-center",
                      isToday && "bg-dash-accent/[0.04]"
                    )}
                  >
                    <div className="flex items-center justify-between gap-4 md:justify-start">
                      <div className="w-24">
                        <p className={cn("text-[15px] font-semibold", row.closed ? "text-dash-faint" : "text-dash-fg")}>
                          {row.day}
                        </p>
                        {isToday && <p className="text-[13px] font-semibold text-dash-accent">Aujourd&apos;hui</p>}
                      </div>
                      <Switch
                        checked={!row.closed}
                        onChange={(open) => patchDay(index, { closed: !open })}
                        label={`${row.day} ouvert`}
                      />
                    </div>

                    {row.closed ? (
                      <div>
                        <span className="inline-flex h-10 items-center rounded-[12px] bg-dash-subtle px-4 text-[15px] text-dash-faint">
                          Fermé toute la journée
                        </span>
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                        {(["lunch", "dinner"] as Service[]).map((service) => {
                          const [from, to] = slotParts(row[service]);
                          const label = service === "lunch" ? "Midi" : "Soir";
                          if (!from && !to) {
                            return (
                              <button
                                key={service}
                                type="button"
                                onClick={() => patchDay(index, { [service]: DEFAULT_SLOTS[service] })}
                                className="inline-flex h-12 items-center justify-center gap-2 rounded-[12px] border border-dashed border-dash-accent/40 text-[13px] font-semibold text-dash-accent transition-colors hover:bg-dash-accent/[0.06]"
                              >
                                <Plus className="size-4" />
                                Ajouter le service du {label.toLowerCase()}
                              </button>
                            );
                          }
                          return (
                            <div
                              key={service}
                              className="group flex h-12 items-center gap-2 rounded-[12px] bg-dash-accent/[0.08] pr-2 pl-4 focus-within:ring-2 focus-within:ring-dash-accent/40"
                            >
                              <span className="w-8 shrink-0 text-[13px] font-semibold text-dash-accent">{label}</span>
                              <input
                                type="time"
                                aria-label={`${row.day} ${label.toLowerCase()}, ouverture`}
                                value={from}
                                onChange={(e) => setSlot(index, service, 0, e.target.value)}
                                onClick={openPicker}
                                className={timeInput}
                              />
                              <ArrowRight className="size-4 shrink-0 text-dash-accent/60" />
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
                                className="flex size-8 shrink-0 items-center justify-center rounded-full text-dash-accent/50 transition-colors hover:bg-dash-accent/10 hover:text-dash-accent"
                              >
                                <X className="size-4" />
                              </button>
                            </div>
                          );
                        })}
                      </div>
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
            <button type="button" onClick={() => openModificationModal("Bandeau de fermeture exceptionnelle")} className={buttonClass("secondary")}>
              Prévenir STD35
            </button>
          </Section>
        </div>

        <aside className="lg:sticky lg:top-24">
          <SitePhonePreview client={client} content={{ ...content, hours: draft }} initialTab="horaires" />
          <p className="mt-4 text-center text-[13px] text-dash-muted">
            {dirty ? "Vos changements, pas encore enregistrés" : "Ce que voient vos clients"}
          </p>
        </aside>
      </div>
    </div>
  );
}
