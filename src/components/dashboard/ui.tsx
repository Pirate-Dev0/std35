"use client";

/**
 * Briques visuelles de l'espace client STD35.
 * Mêmes règles que la landing (voir l'en-tête « Espace client » de globals.css) :
 * Archivo seule, 4 tailles (32 / 20 / 15 / 13), base neutre, bleu réservé à ce qu'on clique,
 * pas de dégradé ni d'ombre décorative, espaces en multiples de 8 px.
 */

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
        <h1 className="font-wide text-[32px] leading-[1.05] font-extrabold tracking-[-0.01em] text-dash-fg">
          {title}
        </h1>
        {subtitle && <div className="mt-2 text-[15px] text-dash-muted">{subtitle}</div>}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
    </header>
  );
}

/** Section de page : titre 20 px, contenu, séparée des autres par un filet. */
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
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <h2 className="font-wide text-[20px] leading-tight font-bold text-dash-fg">{title}</h2>
          {hint && <p className="mt-2 max-w-[560px] text-[15px] leading-relaxed text-dash-muted">{hint}</p>}
        </div>
        {aside}
      </div>
      {children && <div className="mt-6">{children}</div>}
    </section>
  );
}

/** Encadré simple (formulaires) : filet fin, pas d'ombre. */
export function Panel({ className, children }: { className?: string; children: React.ReactNode }) {
  return <div className={cn("rounded-[16px] border border-dash-line bg-dash-card p-6", className)}>{children}</div>;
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
    <label htmlFor={htmlFor} className={cn("mb-2 block text-[13px] font-semibold text-dash-fg", className)}>
      {children}
    </label>
  );
}

export const inputClass =
  "h-10 w-full rounded-[8px] border border-dash-line bg-dash-surface px-4 text-[15px] text-dash-fg placeholder:text-dash-faint outline-none transition-colors focus:border-dash-fg disabled:bg-dash-subtle disabled:text-dash-faint";

export const textareaClass =
  "w-full rounded-[8px] border border-dash-line bg-dash-surface px-4 py-2 text-[15px] leading-relaxed text-dash-fg placeholder:text-dash-faint outline-none transition-colors focus:border-dash-fg disabled:bg-dash-subtle";

/** Ligne « libellé ……… valeur » façon addition de restaurant. */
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
    <div className={cn("flex items-baseline gap-2 text-[15px]", strong ? "font-bold text-dash-fg" : "text-dash-fg-2")}>
      <span className="shrink-0">{label}</span>
      <span aria-hidden className="mb-1 flex-1 border-b border-dotted border-dash-line-strong" />
      <span className="min-w-0 truncate text-right tabular-nums">{value}</span>
    </div>
  );
}

/* ───────── Boutons et liens ───────── */

type ButtonVariant = "primary" | "secondary" | "ghost" | "danger";

const BUTTON_VARIANTS: Record<ButtonVariant, string> = {
  primary: "bg-dash-accent text-white hover:bg-dash-accent-hover",
  secondary: "border border-dash-line-strong bg-dash-surface text-dash-fg hover:border-dash-fg",
  ghost: "text-dash-fg underline decoration-2 underline-offset-4 hover:text-dash-accent",
  danger: "border border-dash-danger text-dash-danger-fg hover:bg-dash-danger-soft",
};

export function buttonClass(variant: ButtonVariant = "secondary", size: "sm" | "md" = "md") {
  return cn(
    "inline-flex items-center justify-center gap-2 font-semibold whitespace-nowrap transition-colors disabled:cursor-not-allowed disabled:opacity-40",
    variant === "ghost"
      ? "h-auto px-0 text-[15px]"
      : cn("rounded-full", size === "sm" ? "h-8 px-4 text-[13px]" : "h-10 px-4 text-[15px]"),
    BUTTON_VARIANTS[variant]
  );
}

/* ───────── Contrôles ───────── */

export function Segmented<T extends string>({
  value,
  onChange,
  options,
  className,
  itemClassName,
  ariaLabel,
}: {
  value: T;
  onChange: (value: T) => void;
  options: { value: T; label: React.ReactNode }[];
  className?: string;
  /** Classes en plus sur chaque pastille (ex. plus d'espace intérieur). */
  itemClassName?: string;
  ariaLabel?: string;
}) {
  return (
    <div role="radiogroup" aria-label={ariaLabel} className={cn("flex flex-wrap gap-2", className)}>
      {options.map((opt) => {
        const active = opt.value === value;
        return (
          <button
            key={opt.value}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(opt.value)}
            className={cn(
              "h-8 rounded-full border px-4 text-[13px] font-semibold whitespace-nowrap transition-colors",
              active
                ? "border-dash-accent bg-dash-accent text-white"
                : "border-dash-line text-dash-muted hover:border-dash-accent hover:text-dash-accent",
              itemClassName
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
          "inline-block size-4 rounded-full bg-dash-surface transition-transform",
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

/** État en texte simple précédé d'un point de couleur (pas de pastille). */
export function Status({ tone = "neutral", children, className }: { tone?: Tone; children: React.ReactNode; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2 text-[13px] font-semibold whitespace-nowrap", TONE_TEXT[tone], className)}>
      <span className={cn("size-2 rounded-full", TONE_DOT[tone])} />
      {children}
    </span>
  );
}

export function ProgressBar({ value, className }: { value: number; className?: string }) {
  return (
    <div className={cn("h-2 w-full overflow-hidden rounded-full bg-dash-accent/15", className)}>
      <div
        className="h-full rounded-full bg-dash-accent transition-all duration-300"
        style={{ width: `${Math.max(0, Math.min(100, value))}%` }}
      />
    </div>
  );
}

/** Message dans un formulaire (erreur, info). Les confirmations passent par les toasts. */
export function Notice({ tone = "ok", children }: { tone?: "ok" | "danger" | "accent"; children: React.ReactNode }) {
  return (
    <div
      className={cn(
        "flex items-start gap-2 rounded-[8px] px-4 py-2 text-[13px] font-semibold",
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
      <p className="text-[15px] font-semibold text-dash-fg">{title}</p>
      {text && <p className="mt-2 max-w-[440px] text-[15px] leading-relaxed text-dash-muted">{text}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

/** Pastille prix : même forme que le « 35 » du logo (pilule bleue inclinée, liseré blanc). */
export function PriceSticker({ amount, unit }: { amount: string; unit: string }) {
  return (
    <span className="inline-flex -rotate-6 items-baseline gap-2 rounded-full border-[3px] border-dash-surface bg-dash-accent px-4 py-2 whitespace-nowrap text-white">
      <b className="font-wide text-[32px] leading-none font-extrabold">{amount}</b>
      <small className="text-[13px] font-semibold">{unit}</small>
    </span>
  );
}
