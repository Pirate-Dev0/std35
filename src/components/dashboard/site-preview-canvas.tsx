"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ChevronLeft, ChevronRight, Lock, Maximize2, Monitor, Smartphone, Tablet, X } from "lucide-react";
import type { ClientProfile, SiteContent } from "@/lib/dashboard/types";
import { cn } from "@/lib/utils";
import { type PreviewTab, SiteMiniContent, SitePhonePreview } from "./site-phone-preview";

/**
 * Plan de travail de l'aperçu (inspiration « Droney App ») : le site du client au centre d'un fond
 * à pointillés, avec le choix de l'appareil. Figé (rien ne défile) dans la colonne de droite.
 * Le bouton d'agrandissement fait sortir l'appareil vers le haut, puis il redescend en plein écran
 * en zoomant vers nous, avec les deux flèches rondes de la landing pour changer d'appareil.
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

/** idle → leaving (l'appareil part vers le haut) → open (plein écran) → closing → idle */
type Phase = "idle" | "leaving" | "open" | "closing";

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
  const [phase, setPhase] = useState<Phase>("idle");
  const [returnKey, setReturnKey] = useState(0);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const [fit, setFit] = useState(1);

  // Échelle qui fait tenir l'appareil dans le plan.
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const size = DEVICE_SIZE[device];
    const update = () => {
      const pad = 24;
      const w = el.clientWidth - pad * 2;
      const h = el.clientHeight - pad * 2;
      if (w > 0 && h > 0) setFit(Math.min(1, w / size.w, h / size.h));
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, [device]);

  const open = () => {
    if (phase !== "idle") return;
    setPhase("leaving");
    setTimeout(() => setPhase("open"), 240);
  };

  const close = useCallback(() => {
    setPhase((p) => (p === "open" ? "closing" : p));
    setTimeout(() => {
      setPhase("idle");
      setReturnKey((k) => k + 1);
    }, 280);
  }, []);

  const size = DEVICE_SIZE[device];

  return (
    <>
      <div className={cn("flex flex-col overflow-hidden rounded-[16px] border border-dash-line bg-dash-subtle", className)}>
        {/* Barre d'outils du plan */}
        <div className="flex items-center justify-between gap-2 border-b border-dash-line bg-dash-surface px-2 py-2">
          <DevicePicker device={device} onChange={setDevice} />
          <button
            type="button"
            onClick={open}
            aria-label="Agrandir l'aperçu"
            title="Agrandir l'aperçu"
            className="flex size-8 items-center justify-center rounded-[8px] text-dash-muted transition-colors hover:bg-dash-hover hover:text-dash-fg"
          >
            <Maximize2 className="size-4" />
          </button>
        </div>

        {/* Le plan à pointillés, appareil au centre, rien ne défile */}
        <div
          ref={stageRef}
          className="relative flex min-h-0 flex-1 items-center justify-center overflow-hidden bg-[radial-gradient(var(--dash-line-strong)_1px,transparent_1px)] [background-size:16px_16px]"
        >
          <div
            key={returnKey}
            style={{ width: size.w * fit, height: size.h * fit }}
            className={cn(
              "shrink-0",
              phase === "leaving" && "animate-[dash-device-out_.24s_cubic-bezier(.55,0,.75,.2)_forwards]",
              (phase === "open" || phase === "closing") && "opacity-0",
              phase === "idle" && returnKey > 0 && "animate-[dash-device-back_.45s_cubic-bezier(.16,1,.3,1)]"
            )}
          >
            <div style={{ width: size.w, height: size.h, transform: `scale(${fit})`, transformOrigin: "top left" }}>
              <DeviceFrame
                device={device}
                client={client}
                content={content}
                url={url}
                initialTab={initialTab}
                scrollable={false}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Rendu à la racine du dashboard pour passer au-dessus de la barre latérale et de l'en-tête */}
      {(phase === "open" || phase === "closing") &&
        createPortal(
        <FullscreenPreview
          device={device}
          onDevice={setDevice}
          closing={phase === "closing"}
          onClose={close}
          client={client}
          content={content}
          url={url}
          initialTab={initialTab}
        />,
          document.getElementById("dash-root") ?? document.body
        )}
    </>
  );
}

function DevicePicker({ device, onChange }: { device: Device; onChange: (d: Device) => void }) {
  return (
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
            onClick={() => onChange(d.key)}
            className={cn(
              "flex size-8 items-center justify-center rounded-[8px] transition-colors",
              active ? "bg-dash-accent text-white" : "text-dash-muted hover:bg-dash-accent/10 hover:text-dash-accent"
            )}
          >
            <Icon className="size-4" />
          </button>
        );
      })}
    </div>
  );
}

/* ───────── Plein écran : voile flouté, appareil au centre, flèches rondes de la landing ───────── */

function FullscreenPreview({
  device,
  onDevice,
  closing,
  onClose,
  client,
  content,
  url,
  initialTab,
}: {
  device: Device;
  onDevice: (d: Device) => void;
  closing: boolean;
  onClose: () => void;
  client: ClientProfile;
  content: SiteContent;
  url: string;
  initialTab: PreviewTab;
}) {
  const [viewport, setViewport] = useState({ w: 1280, h: 800 });
  const [swap, setSwap] = useState<{ key: number; dir: 1 | -1 }>({ key: 0, dir: 1 });
  const index = DEVICES.findIndex((d) => d.key === device);

  useEffect(() => {
    const update = () => setViewport({ w: window.innerWidth, h: window.innerHeight });
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, []);

  const go = useCallback(
    (dir: 1 | -1) => {
      const next = DEVICES[(index + dir + DEVICES.length) % DEVICES.length].key;
      setSwap((s) => ({ key: s.key + 1, dir }));
      onDevice(next);
    },
    [index, onDevice]
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowRight") go(1);
      if (e.key === "ArrowLeft") go(-1);
    };
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [go, onClose]);

  const size = DEVICE_SIZE[device];
  const small = viewport.w < 640;
  const reserveW = small ? 32 : 2 * (56 + 48) + 48; // place des flèches de chaque côté
  const reserveH = small ? 200 : 160; // libellé, flèches (mobile) et bouton fermer
  const scale = Math.min(1.25, (viewport.w - reserveW) / size.w, (viewport.h - reserveH) / size.h);
  const enter = "animate-[dash-arrow-in_.45s_cubic-bezier(.2,.9,.3,1.3)_.35s_both]";
  const leave = "animate-[dash-fade-out_.2s_ease_forwards]";

  return (
    <div className="fixed inset-0 z-[75]" role="dialog" aria-modal="true" aria-label="Aperçu du site en grand">
      {/* Voile flouté : un clic dessus referme */}
      <div
        onClick={onClose}
        className={cn(
          "absolute inset-0 cursor-zoom-out bg-dash-surface/60 backdrop-blur-[10px]",
          closing ? "animate-[dash-fade-out_.28s_ease_forwards]" : "animate-[dash-fade-in_.4s_ease]"
        )}
      />

      <button
        type="button"
        onClick={onClose}
        aria-label="Fermer l'aperçu"
        className={cn(
          "absolute top-6 right-6 z-10 flex size-12 items-center justify-center rounded-full bg-white text-[#141414] shadow-[0_8px_24px_-8px_rgb(20_40_120/0.45)] transition-transform hover:scale-105",
          closing ? leave : enter
        )}
      >
        <X className="size-5" />
      </button>

      <div className="pointer-events-none relative flex h-full flex-col items-center justify-center gap-6">
        <div className="flex items-center gap-12">
          {!small && <ArrowButton side="left" onClick={() => go(-1)} className={closing ? leave : enter} />}

          {/* L'appareil arrive du haut en zoomant vers nous */}
          <div
            className={cn(
              "pointer-events-auto",
              closing
                ? "animate-[dash-hero-out_.28s_cubic-bezier(.55,0,.75,.2)_forwards]"
                : "animate-[dash-hero-in_.7s_cubic-bezier(.16,1,.3,1)]"
            )}
          >
            <div
              key={swap.key}
              style={{ width: size.w * scale, height: size.h * scale, ["--dx" as string]: `${swap.dir * 48}px` }}
              className={cn(swap.key > 0 && "animate-[dash-device-swap_.45s_cubic-bezier(.16,1,.3,1)]")}
            >
              <div style={{ width: size.w, height: size.h, transform: `scale(${scale})`, transformOrigin: "top left" }}>
                <DeviceFrame
                  device={device}
                  client={client}
                  content={content}
                  url={url}
                  initialTab={initialTab}
                  scrollable
                />
              </div>
            </div>
          </div>

          {!small && <ArrowButton side="right" onClick={() => go(1)} className={closing ? leave : enter} />}
        </div>

        {/* Appareil affiché (flèches sous l'appareil sur mobile) */}
        <div className={cn("pointer-events-auto flex items-center gap-4", closing ? leave : enter)}>
          {small && <ArrowButton side="left" onClick={() => go(-1)} small />}
          <div className="flex flex-col items-center gap-2">
            <span className="text-[15px] font-semibold text-dash-fg">{DEVICES[index].label}</span>
            <span className="flex gap-2">
              {DEVICES.map((d, i) => (
                <span
                  key={d.key}
                  className={cn("size-2 rounded-full", i === index ? "bg-dash-fg" : "bg-dash-line-strong")}
                />
              ))}
            </span>
          </div>
          {small && <ArrowButton side="right" onClick={() => go(1)} small />}
        </div>
      </div>
    </div>
  );
}

/** Flèche ronde blanche, comme celles du mode zoom de la landing. */
function ArrowButton({
  side,
  onClick,
  className,
  small = false,
}: {
  side: "left" | "right";
  onClick: () => void;
  className?: string;
  small?: boolean;
}) {
  const Icon = side === "left" ? ChevronLeft : ChevronRight;
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={side === "left" ? "Appareil précédent" : "Appareil suivant"}
      className={cn(
        "pointer-events-auto flex shrink-0 items-center justify-center rounded-full bg-white text-[#141414] shadow-[0_8px_24px_-8px_rgb(20_40_120/0.45)] transition-transform hover:scale-105",
        small ? "size-12" : "size-14",
        className
      )}
    >
      <Icon className="size-6" strokeWidth={2.8} />
    </button>
  );
}

/* ───────── Cadres ───────── */

function DeviceFrame({
  device,
  client,
  content,
  url,
  initialTab,
  scrollable,
}: {
  device: Device;
  client: ClientProfile;
  content: SiteContent;
  url: string;
  initialTab: PreviewTab;
  scrollable: boolean;
}) {
  if (device === "mobile") {
    return <SitePhonePreview client={client} content={content} initialTab={initialTab} scrollable={scrollable} />;
  }
  if (device === "tablet") {
    return (
      <div className="h-[700px] w-[520px] rounded-[36px] bg-[#1b1b1c] p-[14px] shadow-[0_0_0_1.5px_#3a3a3c_inset]">
        <div
          className={cn(
            "h-full rounded-[24px] bg-[#fafaf7] pt-6 pb-10 text-[#141413] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden",
            scrollable ? "overflow-y-auto" : "overflow-hidden"
          )}
        >
          <SiteMiniContent client={client} content={content} initialTab={initialTab} wide />
        </div>
      </div>
    );
  }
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
          {url ? url.replace(/^https?:\/\//, "") : "Adresse bientôt disponible"}
        </span>
        <span className="w-[52px]" />
      </div>
      <div
        className={cn(
          "min-h-0 flex-1 pt-8 pb-12 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden",
          scrollable ? "overflow-y-auto" : "overflow-hidden"
        )}
      >
        <SiteMiniContent client={client} content={content} initialTab={initialTab} wide />
      </div>
    </div>
  );
}
