"use client";

import { useEffect, useState } from "react";
import { AtSign, BatteryFull, MapPin, Phone, Signal, Wifi } from "lucide-react";
import type { ClientProfile, OpeningHour, SiteContent } from "@/lib/dashboard/types";
import { cn } from "@/lib/utils";

/**
 * Aperçu du site vitrine dans un iPhone (comme l'aperçu du menu dans Revna).
 * Se met à jour en direct avec le contenu passé en props (brouillon compris).
 */

const DAYS_FR = ["Dimanche", "Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi"];

export function formatDayHours(row: OpeningHour): string {
  if (row.closed) return "Fermé";
  const slots = [row.lunch, row.dinner].map((s) => s.trim()).filter(Boolean);
  return slots.length ? slots.join(" · ") : "Fermé";
}

function useTodayName() {
  const [today, setToday] = useState<string | null>(null);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- jour calculé côté navigateur (export statique)
    setToday(DAYS_FR[new Date().getDay()]);
  }, []);
  return today;
}

export type PreviewTab = "menu" | "horaires" | "infos";

export function SitePhonePreview({
  client,
  content,
  initialTab = "menu",
  className,
}: {
  client: ClientProfile;
  content: SiteContent;
  initialTab?: PreviewTab;
  className?: string;
}) {
  const [tab, setTab] = useState<PreviewTab>(initialTab);
  const today = useTodayName();
  const todayRow = today ? content.hours.find((h) => h.day === today) : undefined;
  const openToday = todayRow ? formatDayHours(todayRow) !== "Fermé" : null;

  const tabs: { key: PreviewTab; label: string }[] = [
    { key: "menu", label: "La carte" },
    { key: "horaires", label: "Horaires" },
    { key: "infos", label: "Infos" },
  ];

  return (
    <div className={cn("mx-auto w-[290px] shrink-0", className)}>
      <div className="relative rounded-[50px] bg-[#1b1b1c] p-[9px] shadow-[0_30px_60px_-20px_rgb(0_0_0/0.35),0_0_0_1.5px_#3a3a3c_inset]">
        {/* Boutons latéraux */}
        <span className="absolute top-[120px] -left-[3px] h-[30px] w-[3px] rounded-l bg-[#2a2a2c]" />
        <span className="absolute top-[168px] -left-[3px] h-[52px] w-[3px] rounded-l bg-[#2a2a2c]" />
        <span className="absolute top-[150px] -right-[3px] h-[72px] w-[3px] rounded-r bg-[#2a2a2c]" />

        <div className="relative h-[590px] overflow-hidden rounded-[42px] bg-[#fafaf7] text-[#141413]">
          {/* Barre d'état */}
          <div className="relative z-10 flex h-[50px] items-center justify-between px-7 pt-1">
            <span className="text-[14px] font-semibold tracking-tight">9:41</span>
            <span className="absolute top-[11px] left-1/2 h-[28px] w-[92px] -translate-x-1/2 rounded-full bg-black" />
            <span className="flex items-center gap-1">
              <Signal className="size-3.5" strokeWidth={2.5} />
              <Wifi className="size-3.5" strokeWidth={2.5} />
              <BatteryFull className="size-[18px]" strokeWidth={2} />
            </span>
          </div>

          <div className="h-[540px] overflow-y-auto pb-10 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {/* En-tête du site */}
            <div className="px-5 pt-3">
              <p className="text-[21px] leading-tight font-bold tracking-[-0.02em]">
                {client.businessName}
              </p>
              <p className="mt-1 flex items-center gap-1.5 text-[11.5px] text-[#6b6b66]">
                {openToday !== null && (
                  <span
                    className={cn(
                      "size-1.5 rounded-full",
                      openToday ? "bg-[#22c55e]" : "bg-[#d4d4d0]"
                    )}
                  />
                )}
                {client.city}
                {openToday !== null && (openToday ? " · Ouvert aujourd'hui" : " · Fermé aujourd'hui")}
              </p>
              <p className="mt-3 text-[13px] leading-snug text-[#3a3a37]">{content.tagline}</p>
              <span className="mt-3.5 flex h-10 items-center justify-center gap-2 rounded-full bg-[#141413] text-[12.5px] font-semibold text-white">
                <Phone className="size-3.5" />
                {content.primaryCtaLabel || "Appeler"}
              </span>
            </div>

            {/* Onglets façon pastilles */}
            <div className="sticky top-0 z-10 mt-4 flex gap-1.5 border-b border-[#ebebe6] bg-[#fafaf7]/95 px-5 pt-1 pb-3 backdrop-blur">
              {tabs.map((t) => (
                <button
                  key={t.key}
                  type="button"
                  onClick={() => setTab(t.key)}
                  className={cn(
                    "rounded-full px-3 py-1.5 text-[11.5px] font-medium transition-colors",
                    tab === t.key ? "bg-[#141413] text-white" : "bg-[#efefea] text-[#3a3a37]"
                  )}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {tab === "menu" && (
              <div className="px-5">
                {content.menu.map((cat) => (
                  <div key={cat.id} className="pt-4">
                    <p className="text-[16px] font-bold tracking-[-0.01em]">{cat.title}</p>
                    <div className="mt-1 divide-y divide-[#ebebe6]">
                      {cat.items.map((item) => (
                        <div key={item.id} className="py-2.5">
                          <div className="flex items-baseline justify-between gap-3">
                            <p className="text-[12.5px] font-semibold">{item.name}</p>
                            <p className="shrink-0 text-[12px] font-semibold tabular-nums">
                              {item.price}
                            </p>
                          </div>
                          {item.description && (
                            <p className="mt-0.5 text-[11px] leading-snug text-[#6b6b66]">
                              {item.description}
                            </p>
                          )}
                        </div>
                      ))}
                      {cat.items.length === 0 && (
                        <p className="py-2.5 text-[11px] text-[#a3a39e]">Aucun plat pour l&apos;instant</p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {tab === "horaires" && (
              <div className="px-5 pt-4">
                <p className="text-[16px] font-bold tracking-[-0.01em]">Horaires d&apos;ouverture</p>
                <div className="mt-2 divide-y divide-[#ebebe6]">
                  {content.hours.map((row) => {
                    const label = formatDayHours(row);
                    const isToday = row.day === today;
                    return (
                      <div
                        key={row.day}
                        className="flex items-start justify-between gap-3 py-2.5 text-[12px]"
                      >
                        <span className={cn(isToday ? "font-bold" : "font-medium")}>
                          {row.day}
                          {isToday && (
                            <span className="ml-1.5 rounded-full bg-[#141413] px-1.5 py-[1px] text-[9px] font-semibold text-white">
                              Auj.
                            </span>
                          )}
                        </span>
                        <span
                          className={cn(
                            "flex flex-col items-end text-right tabular-nums",
                            label === "Fermé" ? "text-[#a3a39e]" : "text-[#3a3a37]",
                            isToday && label !== "Fermé" && "font-semibold text-[#141413]"
                          )}
                        >
                          {label.split(" · ").map((slot) => (
                            <span key={slot}>{slot}</span>
                          ))}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {tab === "infos" && (
              <div className="space-y-3 px-5 pt-4 text-[12px]">
                <p className="text-[16px] font-bold tracking-[-0.01em]">Nous trouver</p>
                <p className="leading-relaxed text-[#3a3a37]">{content.shortDescription}</p>
                <p className="flex items-start gap-2">
                  <MapPin className="mt-0.5 size-3.5 shrink-0 text-[#6b6b66]" />
                  {content.address}
                </p>
                <p className="flex items-center gap-2">
                  <Phone className="size-3.5 shrink-0 text-[#6b6b66]" />
                  {content.phone}
                </p>
                {content.instagramHandle && (
                  <p className="flex items-center gap-2">
                    <AtSign className="size-3.5 shrink-0 text-[#6b6b66]" />
                    {content.instagramHandle}
                  </p>
                )}
              </div>
            )}
          </div>

          {/* Barre d'accueil */}
          <span className="absolute bottom-2 left-1/2 h-[5px] w-[120px] -translate-x-1/2 rounded-full bg-[#141413]" />
        </div>
      </div>
    </div>
  );
}
