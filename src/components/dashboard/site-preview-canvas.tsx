"use client";

import { useEffect, useRef, useState } from "react";
import { Lock, Minus, Monitor, Plus, Smartphone, Tablet } from "lucide-react";
import type { ClientProfile, SiteContent } from "@/lib/dashboard/types";
import { cn } from "@/lib/utils";
import { type PreviewTab, SiteMiniContent, SitePhonePreview } from "./site-phone-preview";

/**
 * Plan de travail de l'aperçu (inspiration : éditeur « Droney App ») : le site du client au centre
 * d'un fond à pointillés, avec le choix de l'appareil et un zoom, comme dans un outil de design.
 * L'appareil est dessiné à sa taille réelle puis mis à l'échelle pour tenir dans le plan.
 */

type Device = "mobile" | "tablet" | "desktop";

/** Taille réelle (px) de chaque cadre, avant mise à l'échelle. */
const DEVICE_SIZE: Record<Device, { w: number; h: number }> = {
  mobile: { w: 290, h: 608 },
  tablet: { w: 520, h: 700 },
  desktop: { w: 880, h: 560 },
};

const DEVICES: { key: Device; label: string; icon: typeof Smartphone }[] = [
  { key: "mobile", label: "Téléphone", icon: Smartphone },
  { key: "tablet", label: "Tablette", icon: Tablet },
  { key: "desktop", label: "Ordinateur", icon: Monitor },
];

const ZOOM_STEPS = [0.5, 0.75, 1, 1.25, 1.5];

export function SitePreviewCanvas({
  client,
  content,
  url,
  initialTab = "menu",
  className,
}: {
  client: ClientProfile;
  content: SiteContent;
  /** Adresse affichée dans la barre du navigateur (cadre ordinateur). */
  url: string;
  initialTab?: PreviewTab;
  className?: string;
}) {
  const [device, setDevice] = useState<Device>("mobile");
  const [zoomIndex, setZoomIndex] = useState(2); // 1 = « ajusté au plan »
  const stageRef = useRef<HTMLDivElement | null>(null);
  const [fit, setFit] = useState(1);

  // Échelle qui fait tenir l'appareil dans le plan, recalculée quand le plan change de taille.
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const size = DEVICE_SIZE[device];
    const update = () => {
      const pad = 32;
      const w = el.clientWidth - pad * 2;
      const h = el.clientHeight - pad * 2;
      if (w > 0 && h > 0) setFit(Math.min(1, w / size.w, h / size.h));
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, [device]);

  const scale = fit * ZOOM_STEPS[zoomIndex];
  const size = DEVICE_SIZE[device];

  return (
    <div className={cn("flex flex-col overflow-hidden rounded-[16px] border border-dash-line bg-dash-subtle", className)}>
      {/* Barre d'outils du plan */}
      <div className="flex items-center justify-between gap-2 border-b border-dash-line bg-dash-surface px-2 py-2">
        <div role="radiogroup" aria-label="Appareil" className="flex gap-1">
          {DEVICES.map((d) => {
            const Icon = d.icon;
            const active = device === d.key;
            return (
              <button
                key={d.key}
                type="button"
                role="radio"
                aria-checked={active}
                aria-label={d.label}
                title={d.label}
                onClick={() => {
                  setDevice(d.key);
                  setZoomIndex(2);
                }}
                className={cn(
                  "flex size-8 items-center justify-center rounded-[8px] transition-colors",
                  active ? "bg-dash-ink text-dash-ink-fg" : "text-dash-muted hover:bg-dash-hover hover:text-dash-fg"
                )}
              >
                <Icon className="size-4" />
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-1 text-[13px] text-dash-fg">
          <button
            type="button"
            aria-label="Dézoomer"
            disabled={zoomIndex === 0}
            onClick={() => setZoomIndex((i) => Math.max(0, i - 1))}
            className="flex size-8 items-center justify-center rounded-[8px] text-dash-muted hover:bg-dash-hover hover:text-dash-fg disabled:opacity-30"
          >
            <Minus className="size-4" />
          </button>
          <button
            type="button"
            title="Ajuster au plan"
            onClick={() => setZoomIndex(2)}
            className="w-12 text-center font-semibold tabular-nums"
          >
            {Math.round(scale * 100)} %
          </button>
          <button
            type="button"
            aria-label="Zoomer"
            disabled={zoomIndex === ZOOM_STEPS.length - 1}
            onClick={() => setZoomIndex((i) => Math.min(ZOOM_STEPS.length - 1, i + 1))}
            className="flex size-8 items-center justify-center rounded-[8px] text-dash-muted hover:bg-dash-hover hover:text-dash-fg disabled:opacity-30"
          >
            <Plus className="size-4" />
          </button>
        </div>
      </div>

      {/* Le plan à pointillés, appareil au centre */}
      <div
        ref={stageRef}
        className="relative min-h-0 flex-1 overflow-auto bg-[radial-gradient(var(--dash-line-strong)_1px,transparent_1px)] [background-size:16px_16px]"
      >
        {/* m-auto : centré quand l'appareil est plus petit que le plan, défilable quand on zoome */}
        <div className="flex min-h-full w-max min-w-full p-8">
          <div style={{ width: size.w * scale, height: size.h * scale }} className="m-auto shrink-0">
            <div style={{ width: size.w, height: size.h, transform: `scale(${scale})`, transformOrigin: "top left" }}>
              {device === "mobile" && <SitePhonePreview client={client} content={content} initialTab={initialTab} />}
              {device === "tablet" && <TabletFrame client={client} content={content} initialTab={initialTab} />}
              {device === "desktop" && (
                <BrowserFrame client={client} content={content} initialTab={initialTab} url={url} />
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function TabletFrame({
  client,
  content,
  initialTab,
}: {
  client: ClientProfile;
  content: SiteContent;
  initialTab: PreviewTab;
}) {
  return (
    <div className="h-[700px] w-[520px] rounded-[36px] bg-[#1b1b1c] p-[14px] shadow-[0_0_0_1.5px_#3a3a3c_inset]">
      <div className="h-full overflow-y-auto rounded-[24px] bg-[#fafaf7] pt-6 pb-10 text-[#141413] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        <SiteMiniContent client={client} content={content} initialTab={initialTab} wide />
      </div>
    </div>
  );
}

function BrowserFrame({
  client,
  content,
  initialTab,
  url,
}: {
  client: ClientProfile;
  content: SiteContent;
  initialTab: PreviewTab;
  url: string;
}) {
  return (
    <div className="flex h-[560px] w-[880px] flex-col overflow-hidden rounded-[12px] border border-[#d9d9d4] bg-[#fafaf7] text-[#141413]">
      <div className="flex h-10 shrink-0 items-center gap-4 border-b border-[#e5e5e0] bg-[#f0f0eb] px-4">
        <span className="flex gap-2">
          <span className="size-3 rounded-full bg-[#ff5f57]" />
          <span className="size-3 rounded-full bg-[#febc2e]" />
          <span className="size-3 rounded-full bg-[#28c840]" />
        </span>
        <span className="mx-auto flex h-6 w-[320px] items-center justify-center gap-2 rounded-[6px] bg-white text-[12px] text-[#6b6b66]">
          <Lock className="size-3" />
          {url.replace(/^https?:\/\//, "")}
        </span>
        <span className="w-[52px]" />
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto pt-8 pb-12 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        <SiteMiniContent client={client} content={content} initialTab={initialTab} wide />
      </div>
    </div>
  );
}
