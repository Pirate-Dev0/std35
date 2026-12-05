"use client";

import { useState } from "react";
import { ArrowRight, CalendarOff, Check, CopyCheck, RotateCcw } from "lucide-react";
import { useDashboard } from "@/lib/dashboard/store";
import type { OpeningHour } from "@/lib/dashboard/types";
import { cn } from "@/lib/utils";
import { useOverlays } from "./overlays";
import { formatDayHours, SitePhonePreview } from "./site-phone-preview";
import { buttonClass, Card, CardHint, CardTitle, PageHeader, Switch } from "./ui";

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

export function HoursView() {
  const { state, updateContent } = useDashboard();
  const { client, content } = state;
  const [draft, setDraft] = useState<OpeningHour[]>(content.hours);
  const { toast, openModificationModal } = useOverlays();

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

  function handleSave() {
    updateContent((prev) => ({ ...prev, hours: draft }));
    flash("Horaires enregistrés.");
  }

  const firstOpenIndex = draft.findIndex((d) => !d.closed);

  return (
    <div className="space-y-8">
      <PageHeader
        title="Horaires"
        subtitle={`Ouvert ${openDays} jour${openDays > 1 ? "s" : ""} sur 7 · affichés sur votre site et dans le bloc contact`}
        actions={
          <>
            {dirty && (
              <button type="button" onClick={() => setDraft(content.hours)} className={buttonClass("ghost")}>
                <RotateCcw className="size-4" />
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

      <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-[minmax(0,1fr)_300px]">
        <div className="space-y-5">
          <Card flush>
            <div className="flex flex-wrap items-center justify-between gap-3 px-5 pt-5 pb-4">
              <div>
                <CardTitle>Semaine type</CardTitle>
                <CardHint className="mt-0.5">Laissez un service vide si vous n&apos;ouvrez que le midi ou le soir.</CardHint>
              </div>
              {firstOpenIndex >= 0 && (
                <button type="button" onClick={() => copyToOpenDays(firstOpenIndex)} className={buttonClass("secondary", "sm")}>
                  <CopyCheck className="size-3.5 text-dash-faint" />
                  Copier le {draft[firstOpenIndex].day.toLowerCase()} partout
                </button>
              )}
            </div>

            {/* En-têtes de colonnes (ordinateur) */}
            <div className="hidden grid-cols-[150px_1fr_1fr] gap-4 border-y border-dash-line bg-dash-subtle/60 px-5 py-2 text-[11px] font-medium tracking-[0.12em] text-dash-faint uppercase md:grid">
              <span>Jour</span>
              <span>Midi</span>
              <span>Soir</span>
            </div>

            <div className="divide-y divide-dash-line border-t border-dash-line md:border-t-0">
              {draft.map((row, index) => (
                <div
                  key={row.day}
                  className="grid grid-cols-1 gap-3 px-5 py-3.5 md:grid-cols-[150px_1fr_1fr] md:items-center md:gap-4"
                >
                  <div className="flex items-center justify-between gap-3 md:justify-start">
                    <span className={cn("w-[76px] text-[14px] font-medium", row.closed ? "text-dash-faint" : "text-dash-fg")}>
                      {row.day}
                    </span>
                    <Switch
                      checked={!row.closed}
                      onChange={(open) => patchDay(index, { closed: !open })}
                      label={`${row.day} ouvert`}
                    />
                  </div>

                  {row.closed ? (
                    <p className="text-[13px] text-dash-faint md:col-span-2">Fermé toute la journée</p>
                  ) : (
                    (["lunch", "dinner"] as Service[]).map((service) => {
                      const [rawFrom, rawTo] = slotParts(row[service]);
                      return (
                        <div key={service} className="flex items-center gap-2">
                          <span className="w-10 text-[12px] text-dash-muted md:hidden">
                            {service === "lunch" ? "Midi" : "Soir"}
                          </span>
                          <input
                            type="time"
                            aria-label={`${row.day} ${service === "lunch" ? "midi" : "soir"} ouverture`}
                            value={rawFrom}
                            onChange={(e) => setSlot(index, service, 0, e.target.value)}
                            className="h-9 w-full min-w-0 rounded-[10px] border border-dash-line bg-dash-surface px-2.5 text-[13px] text-dash-fg tabular-nums outline-none focus:border-dash-accent focus:ring-[3px] focus:ring-dash-accent/15"
                          />
                          <span className="text-dash-faint">–</span>
                          <input
                            type="time"
                            aria-label={`${row.day} ${service === "lunch" ? "midi" : "soir"} fermeture`}
                            value={rawTo}
                            onChange={(e) => setSlot(index, service, 1, e.target.value)}
                            className="h-9 w-full min-w-0 rounded-[10px] border border-dash-line bg-dash-surface px-2.5 text-[13px] text-dash-fg tabular-nums outline-none focus:border-dash-accent focus:ring-[3px] focus:ring-dash-accent/15"
                          />
                        </div>
                      );
                    })
                  )}
                </div>
              ))}
            </div>
          </Card>

          <Card>
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <div className="flex items-start gap-3">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-[10px] bg-dash-warn-soft text-dash-warn-fg">
                  <CalendarOff className="size-[18px]" />
                </span>
                <div>
                  <CardTitle>Fermeture exceptionnelle ou congés</CardTitle>
                  <CardHint className="mt-0.5">
                    Jours fériés, vacances, travaux : on ajoute un bandeau d&apos;info sur votre site.
                  </CardHint>
                </div>
              </div>
              <button
                type="button"
                onClick={() => openModificationModal("horaires")}
                className={buttonClass("secondary", "sm")}
              >
                Prévenir STD35
                <ArrowRight className="size-3.5 text-dash-faint" />
              </button>
            </div>
          </Card>
        </div>

        <div className="xl:sticky xl:top-24">
          <SitePhonePreview client={client} content={{ ...content, hours: draft }} initialTab="horaires" />
          <p className="mt-4 text-center text-[12px] text-dash-muted">
            {dirty ? "Aperçu de vos changements, pas encore enregistrés" : "Aperçu en direct"}
          </p>
        </div>
      </div>
    </div>
  );
}
