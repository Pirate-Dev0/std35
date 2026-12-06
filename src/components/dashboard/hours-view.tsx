"use client";

import { useState } from "react";
import { Check } from "lucide-react";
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
  const timeInput =
    "h-10 w-full min-w-0 rounded-[8px] border border-dash-line bg-dash-surface px-2 text-[15px] text-dash-fg tabular-nums outline-none focus:border-dash-fg";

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
          <section>
            <div className="flex flex-wrap items-baseline justify-between gap-4 border-b-2 border-dash-fg pb-2">
              <h2 className="font-wide text-[20px] font-bold text-dash-fg">Semaine type</h2>
              {firstOpenIndex >= 0 && (
                <button type="button" onClick={() => copyToOpenDays(firstOpenIndex)} className={buttonClass("ghost")}>
                  Copier le {draft[firstOpenIndex].day.toLowerCase()} sur tous les jours ouverts
                </button>
              )}
            </div>

            <div className="hidden grid-cols-[160px_1fr_1fr] gap-6 py-2 text-[13px] font-semibold text-dash-muted md:grid">
              <span>Jour</span>
              <span>Midi</span>
              <span>Soir</span>
            </div>

            <div className="divide-y divide-dash-line border-t border-dash-line md:border-t-0">
              {draft.map((row, index) => (
                <div
                  key={row.day}
                  className="grid grid-cols-1 gap-4 py-4 md:grid-cols-[160px_1fr_1fr] md:items-center md:gap-6"
                >
                  <div className="flex items-center justify-between gap-4 md:justify-start">
                    <span className={cn("w-24 text-[15px] font-semibold", row.closed ? "text-dash-faint" : "text-dash-fg")}>
                      {row.day}
                    </span>
                    <Switch
                      checked={!row.closed}
                      onChange={(open) => patchDay(index, { closed: !open })}
                      label={`${row.day} ouvert`}
                    />
                  </div>

                  {row.closed ? (
                    <p className="text-[15px] text-dash-faint md:col-span-2">Fermé</p>
                  ) : (
                    (["lunch", "dinner"] as Service[]).map((service) => {
                      const [rawFrom, rawTo] = slotParts(row[service]);
                      const label = service === "lunch" ? "midi" : "soir";
                      return (
                        <div key={service} className="flex items-center gap-2">
                          <span className="w-12 text-[13px] text-dash-muted md:hidden">
                            {service === "lunch" ? "Midi" : "Soir"}
                          </span>
                          <input
                            type="time"
                            aria-label={`${row.day} ${label}, ouverture`}
                            value={rawFrom}
                            onChange={(e) => setSlot(index, service, 0, e.target.value)}
                            className={timeInput}
                          />
                          <span className="text-dash-faint">à</span>
                          <input
                            type="time"
                            aria-label={`${row.day} ${label}, fermeture`}
                            value={rawTo}
                            onChange={(e) => setSlot(index, service, 1, e.target.value)}
                            className={timeInput}
                          />
                        </div>
                      );
                    })
                  )}
                </div>
              ))}
            </div>
            <p className="mt-4 text-[13px] text-dash-muted">
              Laissez un service vide si vous n&apos;ouvrez que le midi ou que le soir.
            </p>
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
