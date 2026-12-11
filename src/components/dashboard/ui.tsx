"use client";

/**
 * Briques visuelles de l'espace client STD35.
 * Règles (voir l'en-tête « Espace client » de globals.css) : Archivo seule, 6 tailles en jetons
 * (text-title / text-stat / text-h2 / text-body / text-ui / text-meta), base neutre, bleu réservé à ce qu'on
 * clique, pas d'ombre décorative, espaces en base 4 px, rayons 8 / 12 px ou rond.
 * Les pages utilisent ces briques plutôt que leurs propres classes : c'est ce qui garde l'ensemble cohérent.
 */

import { useEffect, useState } from "react";
import { Send } from "lucide-react";
import { cn } from "@/lib/utils";

/* ───────── Titres et sections ───────── */

export function PageHeader({
  title,
  subtitle,
  actions,
}: {
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  actions?: React.ReactNode;
}) {
  return (
    <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
      <div className="min-w-0">
        <h1 className="font-wide text-title font-extrabold tracking-[-0.01em] text-dash-fg max-sm:text-stat">
          {title}
        </h1>
        {subtitle && <div className="mt-2 max-w-[640px] text-body text-dash-muted">{subtitle}</div>}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
    </header>
  );
}

/** Titre de section (18 px, largeur étendue). */
export function SectionTitle({ children, className }: { children: React.ReactNode; className?: string }) {
  return <h2 className={cn("font-wide text-h2 font-bold text-dash-fg", className)}>{children}</h2>;
}

/** Section de page : filet, titre 18 px, aide éventuelle, puis le contenu 16 px plus bas. */
export function Section({
  title,
  hint,
  aside,
  children,
  className,
}: {
  title: React.ReactNode;
  hint?: React.ReactNode;
  aside?: React.ReactNode;
  children?: React.ReactNode;
  className?: string;
}) {
  return (
    <section className={cn("border-t border-dash-line pt-6", className)}>
      <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
        <div className="min-w-0">
          <SectionTitle>{title}</SectionTitle>
          {hint && <p className="mt-1 max-w-[560px] text-ui text-dash-muted">{hint}</p>}
        </div>
        {aside}
      </div>
      {children && <div className="mt-4">{children}</div>}
    </section>
  );
}

/** Encadré simple (formulaires, résumés) : filet fin, rayon 12 px, pas d'ombre. */
export function Panel({ className, children, id }: { className?: string; children: React.ReactNode; id?: string }) {
  return (
    <div id={id} className={cn("rounded-[12px] border border-dash-line bg-dash-card p-5 sm:p-6", className)}>
      {children}
    </div>
  );
}

export function FieldLabel({
  children,
  htmlFor,
  className,
}: {
  children: React.ReactNode;
  htmlFor?: string;
  className?: string;
}) {
  return (
    <label htmlFor={htmlFor} className={cn("mb-1.5 block text-ui font-semibold text-dash-fg", className)}>
      {children}
    </label>
  );
}

/* Champs : 16 px sous 640 px (sinon Safari zoome à chaque saisie), 14 px au-delà. Anneau bleu au focus. */
const fieldBase =
  "w-full rounded-[8px] border border-dash-line-strong bg-dash-surface px-3 text-base text-dash-fg outline-none transition-[border-color,box-shadow] placeholder:text-dash-faint hover:border-dash-faint focus:border-dash-accent focus:ring-4 focus:ring-dash-accent/15 disabled:cursor-not-allowed disabled:bg-dash-subtle disabled:text-dash-faint sm:text-ui";

export const inputClass = cn(fieldBase, "h-11 sm:h-10");

/** La zone de texte grandit avec son contenu (navigateurs récents) ; ailleurs, l'attribut rows reste la hauteur. */
export const textareaClass = cn(fieldBase, "min-h-20 py-2.5 field-sizing-content");

/** Ligne « libellé ……… valeur » façon addition de restaurant : réservée au forfait (c'est l'image de la landing). */
export function ReceiptRow({
  label,
  value,
  strong = false,
}: {
  label: React.ReactNode;
  value: React.ReactNode;
  strong?: boolean;
}) {
  return (
    <div className={cn("flex items-baseline gap-2 text-body", strong ? "font-bold text-dash-fg" : "text-dash-fg-2")}>
      <span className="shrink-0">{label}</span>
      <span aria-hidden className="mb-1 min-w-4 flex-1 border-b border-dotted border-dash-line-strong" />
      <span className="min-w-0 truncate text-right tabular-nums">{value}</span>
    </div>
  );
}

/** Liste « libellé / valeur » pour les données (compte, paiement) : se lit d'un coup d'œil, sans pointillés. */
export function DataList({
  items,
  className,
}: {
  items: { label: React.ReactNode; value: React.ReactNode }[];
  className?: string;
}) {
  return (
    <dl className={cn("divide-y divide-dash-line", className)}>
      {items.map((item, index) => (
        <div
          key={index}
          className="grid grid-cols-1 gap-0.5 py-3 first:pt-0 last:pb-0 sm:grid-cols-[168px_minmax(0,1fr)] sm:gap-4"
        >
          <dt className="text-ui text-dash-muted">{item.label}</dt>
          <dd className="min-w-0 text-ui font-medium text-dash-fg [overflow-wrap:anywhere]">{item.value}</dd>
        </div>
      ))}
    </dl>
  );
}

/* ───────── Boutons et liens ───────── */

type ButtonVariant = "primary" | "secondary" | "ghost" | "danger";

const BUTTON_VARIANTS: Record<ButtonVariant, string> = {
  primary: "bg-dash-accent text-white hover:bg-dash-accent-hover",
  secondary: "border border-dash-line-strong bg-dash-surface text-dash-fg hover:bg-dash-subtle",
  ghost:
    "text-dash-fg underline decoration-dash-line-strong decoration-1 underline-offset-4 hover:decoration-current",
  danger: "border border-dash-danger/50 bg-dash-surface text-dash-danger-fg hover:bg-dash-danger-soft",
};

/**
 * Deux tailles : normale (44 px au doigt, 40 px à la souris) et petite (36 / 32 px). Texte 14 px.
 * ghost = lien d'action souligné finement, sans hauteur imposée.
 */
export function buttonClass(variant: ButtonVariant = "secondary", size: "sm" | "md" = "md") {
  return cn(
    "inline-flex items-center justify-center gap-2 text-ui font-semibold whitespace-nowrap transition-colors disabled:cursor-not-allowed disabled:opacity-40",
    variant === "ghost"
      ? "h-auto px-0"
      : cn("rounded-full", size === "sm" ? "h-9 px-3.5 sm:h-8" : "h-11 px-5 sm:h-10 sm:px-4"),
    BUTTON_VARIANTS[variant]
  );
}

/** Bouton icône seul : 40 px au doigt, 32 px à la souris (la zone cliquable, pas seulement le dessin). */
export function iconButtonClass(className?: string) {
  return cn(
    "inline-flex size-10 shrink-0 items-center justify-center rounded-full text-dash-muted transition-colors hover:bg-dash-hover hover:text-dash-fg disabled:cursor-not-allowed disabled:opacity-40 sm:size-8",
    className
  );
}

/* ───────── Contrôles ───────── */

/**
 * Choix segmenté : un rail gris, l'option choisie en blanc. Flèches du clavier pour passer d'une option à l'autre.
 * (Pas de bleu plein : il resterait en concurrence avec le bouton principal de la page.)
 */
export function Segmented<T extends string>({
  value,
  onChange,
  options,
  className,
  ariaLabel,
}: {
  value: T;
  onChange: (value: T) => void;
  options: { value: T; label: React.ReactNode }[];
  className?: string;
  ariaLabel?: string;
}) {
  function onKeyDown(e: React.KeyboardEvent<HTMLButtonElement>, index: number) {
    const step = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 0;
    if (!step) return;
    e.preventDefault();
    const next = options[(index + step + options.length) % options.length];
    onChange(next.value);
    const buttons = e.currentTarget.parentElement?.querySelectorAll<HTMLButtonElement>('[role="radio"]');
    buttons?.[(index + step + options.length) % options.length]?.focus();
  }

  return (
    <div
      role="radiogroup"
      aria-label={ariaLabel}
      className={cn(
        "inline-flex max-w-full gap-1 overflow-x-auto rounded-full bg-dash-seg p-1 ring-1 ring-dash-line ring-inset [scrollbar-width:none]",
        className
      )}
    >
      {options.map((opt, index) => {
        const active = opt.value === value;
        return (
          <button
            key={opt.value}
            type="button"
            role="radio"
            aria-checked={active}
            tabIndex={active ? 0 : -1}
            onClick={() => onChange(opt.value)}
            onKeyDown={(e) => onKeyDown(e, index)}
            className={cn(
              "h-8 shrink-0 rounded-full px-3.5 text-ui font-semibold whitespace-nowrap transition-colors",
              active
                ? "bg-dash-seg-on text-dash-fg ring-1 ring-dash-line"
                : "text-dash-muted hover:text-dash-fg"
            )}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}

export function Switch({
  checked,
  onChange,
  label,
  disabled,
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={cn(
        "relative inline-flex h-6 w-10 shrink-0 items-center rounded-full transition-colors disabled:opacity-40",
        checked ? "bg-dash-switch" : "bg-dash-line-strong"
      )}
    >
      <span
        className={cn(
          "inline-block size-4 rounded-full bg-white transition-transform",
          checked ? "translate-x-5" : "translate-x-1"
        )}
      />
    </button>
  );
}

/* ───────── États ───────── */

export type Tone = "neutral" | "accent" | "ok" | "warn" | "danger";

export const TONE_DOT: Record<Tone, string> = {
  neutral: "bg-dash-faint",
  accent: "bg-dash-fg",
  ok: "bg-dash-ok",
  warn: "bg-dash-warn",
  danger: "bg-dash-danger",
};

const TONE_TEXT: Record<Tone, string> = {
  neutral: "text-dash-muted",
  accent: "text-dash-fg",
  ok: "text-dash-ok-fg",
  warn: "text-dash-warn-fg",
  danger: "text-dash-danger-fg",
};

const TONE_BADGE: Record<Tone, string> = {
  neutral: "bg-dash-subtle text-dash-fg-2 ring-1 ring-dash-line ring-inset",
  accent: "bg-dash-hover text-dash-fg",
  ok: "bg-dash-ok-soft text-dash-ok-fg",
  warn: "bg-dash-warn-soft text-dash-warn-fg",
  danger: "bg-dash-danger-soft text-dash-danger-fg",
};

/** État en texte simple précédé d'un point de couleur, pour une ligne de texte. */
export function Status({ tone = "neutral", children, className }: { tone?: Tone; children: React.ReactNode; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2 text-meta font-semibold whitespace-nowrap", TONE_TEXT[tone], className)}>
      <span className={cn("size-2 shrink-0 rounded-full", TONE_DOT[tone])} />
      {children}
    </span>
  );
}

/** Pastille d'état (listes, tableaux, compteurs) : 13 px, fond doux. Les compteurs restent en neutre. */
export function Badge({
  tone = "neutral",
  dot = false,
  children,
  className,
}: {
  tone?: Tone;
  dot?: boolean;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex h-6 shrink-0 items-center gap-1.5 rounded-full px-2.5 text-meta font-semibold whitespace-nowrap tabular-nums",
        TONE_BADGE[tone],
        className
      )}
    >
      {dot && <span className={cn("size-1.5 rounded-full", TONE_DOT[tone])} />}
      {children}
    </span>
  );
}

export function ProgressBar({ value, className, label }: { value: number; className?: string; label?: string }) {
  const pct = Math.max(0, Math.min(100, value));
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(pct)}
      className={cn("h-1.5 w-full overflow-hidden rounded-full bg-dash-line", className)}
    >
      <div className="h-full rounded-full bg-dash-accent transition-[width] duration-300" style={{ width: `${pct}%` }} />
    </div>
  );
}

/** Message dans un formulaire (erreur, info). Les confirmations passent par les toasts. */
export function Notice({ tone = "ok", children }: { tone?: "ok" | "danger" | "accent"; children: React.ReactNode }) {
  return (
    <div
      className={cn(
        "flex items-start gap-2 rounded-[8px] px-3 py-2.5 text-ui font-medium",
        tone === "ok" && "bg-dash-ok-soft text-dash-ok-fg",
        tone === "danger" && "bg-dash-danger-soft text-dash-danger-fg",
        tone === "accent" && "bg-dash-subtle text-dash-fg-2"
      )}
    >
      {children}
    </div>
  );
}

/** État vide : une phrase qui dit quoi faire, et l'action. */
export function EmptyState({
  title,
  text,
  action,
  className,
}: {
  title: string;
  text?: string;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("py-8", className)}>
      <p className="text-body font-semibold text-dash-fg">{title}</p>
      {text && <p className="mt-1 max-w-[440px] text-ui text-dash-muted">{text}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

/** Pastille prix : même forme que le « 35 » du logo (pilule bleue inclinée, liseré blanc). */
export function PriceSticker({ amount, unit }: { amount: string; unit: string }) {
  return (
    <span className="inline-flex -rotate-6 items-baseline gap-2 rounded-full border-[3px] border-dash-surface bg-dash-accent px-4 py-2 whitespace-nowrap text-white">
      <b className="font-wide text-title font-extrabold">{amount}</b>
      <small className="text-meta font-semibold">{unit}</small>
    </span>
  );
}

/* ───────── Enregistrement ───────── */

/**
 * Barre « Modifications non enregistrées » : apparaît en bas de l'écran dès qu'un brouillon diffère de ce qui
 * est enregistré, pour que le bouton soit toujours à portée de main (même idée que la barre contextuelle de
 * Shopify). Laisse aussi un espace en bas de page pour ne rien masquer.
 */
export function SaveBar({
  visible,
  onSave,
  onDiscard,
  message = "Modifications non enregistrées",
  saveLabel = "Enregistrer",
}: {
  visible: boolean;
  onSave: () => void;
  onDiscard: () => void;
  message?: string;
  saveLabel?: string;
}) {
  useUnsavedGuard(visible);
  if (!visible) return null;
  return (
    <>
      <div aria-hidden className="h-20" />
      <div className="pointer-events-none fixed inset-x-0 bottom-0 z-40 flex justify-center px-3 pb-[max(12px,env(safe-area-inset-bottom))] sm:px-6 sm:pb-6 lg:pl-[calc(240px+24px)]">
        <div
          role="region"
          aria-label="Enregistrement"
          className="pointer-events-auto flex w-full max-w-[560px] animate-[dash-bar-in_.2s_ease-out] items-center gap-2 rounded-[12px] bg-dash-ink py-2 pr-2 pl-4 text-dash-ink-fg shadow-[0_12px_32px_-12px_rgb(0_0_0/0.45)] sm:rounded-full"
        >
          <span aria-hidden className="size-2 shrink-0 rounded-full bg-dash-warn" />
          <p className="min-w-0 flex-1 truncate text-ui font-medium">
            <span className="sm:hidden">Non enregistré</span>
            <span className="hidden sm:inline">{message}</span>
          </p>
          <button
            type="button"
            onClick={onDiscard}
            className="h-9 shrink-0 rounded-full px-3.5 text-ui font-semibold opacity-80 transition hover:bg-dash-ink-fg/10 hover:opacity-100"
          >
            Annuler
          </button>
          <button
            type="button"
            onClick={onSave}
            className="h-9 shrink-0 rounded-full bg-dash-accent px-4 text-ui font-semibold text-white transition-colors hover:bg-dash-accent-hover"
          >
            {saveLabel}
          </button>
        </div>
      </div>
    </>
  );
}

const LEAVE_MESSAGE = "Vos modifications ne sont pas enregistrées. Quitter la page quand même ?";

/**
 * Prévient avant de quitter une page avec un brouillon non enregistré : fermeture ou rechargement de l'onglet,
 * et clic sur un lien interne de l'espace client.
 */
export function useUnsavedGuard(dirty: boolean) {
  useEffect(() => {
    if (!dirty) return;
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const link = (e.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!link || link.target === "_blank" || link.origin !== window.location.origin) return;
      if (link.pathname === window.location.pathname) return;
      if (!window.confirm(LEAVE_MESSAGE)) {
        e.preventDefault();
        e.stopPropagation();
      }
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    document.addEventListener("click", onClick, true);
    return () => {
      window.removeEventListener("beforeunload", onBeforeUnload);
      document.removeEventListener("click", onClick, true);
    };
  }, [dirty]);
}

/* ───────── Transmettre le dossier ───────── */

/** Vrai pendant la création du site : le client « transmet » son dossier ; ensuite il enregistre, simplement. */
export function isOnboarding(siteStatus: string) {
  return siteStatus === "contract_signed" || siteStatus === "content_pending";
}

/** Bas de page des écrans de contenu (infos & photos, carte, horaires) : envoie le dossier à STD35. */
export function TransmitFooter({ onTransmit }: { onTransmit: () => Promise<void> }) {
  const [busy, setBusy] = useState(false);
  async function handleClick() {
    if (busy) return;
    setBusy(true);
    try {
      await onTransmit();
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="flex flex-col gap-3 border-t border-dash-line pt-6 sm:flex-row sm:items-center sm:justify-between">
      <p className="text-ui text-dash-muted">
        Tout est prêt ? Transmettez votre dossier pour lancer la création de votre site.
      </p>
      <button
        type="button"
        onClick={handleClick}
        disabled={busy}
        className={cn(buttonClass("primary"), "w-full sm:w-auto")}
      >
        <Send className="size-4" />
        {busy ? "Envoi…" : "Transmettre à STD35"}
      </button>
    </div>
  );
}
