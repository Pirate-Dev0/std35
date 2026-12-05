"use client";

/**
 * Briques visuelles de l'espace client STD35, calquées sur le dashboard Revna :
 * cartes blanches arrondies, libellés discrets, contrôles segmentés bleutés, interrupteurs verts.
 * Toutes les couleurs passent par les jetons dash-* (clair / sombre) définis dans globals.css.
 */

import { cn } from "@/lib/utils";

/* ───────── Mise en page ───────── */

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
    <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
      <div className="min-w-0">
        <h1 className="text-[28px] leading-[1.1] font-semibold tracking-[-0.035em] text-dash-fg sm:text-[34px]">
          {title}
        </h1>
        {subtitle && (
          <p className="mt-2 text-[14px] text-dash-muted">{subtitle}</p>
        )}
      </div>
      {actions && (
        <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>
      )}
    </div>
  );
}

export function Card({
  className,
  children,
  as: Tag = "section",
  flush = false,
}: {
  className?: string;
  children: React.ReactNode;
  as?: "section" | "div" | "article";
  /** Sans marge intérieure (tableaux, listes bord à bord). */
  flush?: boolean;
}) {
  return (
    <Tag
      className={cn(
        "rounded-[18px] border border-dash-line bg-dash-card shadow-dash",
        !flush && "p-5",
        className
      )}
    >
      {children}
    </Tag>
  );
}

export function CardTitle({
  children,
  aside,
  className,
}: {
  children: React.ReactNode;
  aside?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex items-center justify-between gap-3", className)}>
      <h2 className="text-[14.5px] font-semibold tracking-[-0.01em] text-dash-fg">
        {children}
      </h2>
      {aside}
    </div>
  );
}

export function CardHint({ children, className }: { children: React.ReactNode; className?: string }) {
  return <p className={cn("mt-1 text-[12.5px] leading-relaxed text-dash-muted", className)}>{children}</p>;
}

/** Petit libellé de champ (« Fond », « Logo », « Slogan »…). */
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
    <label
      htmlFor={htmlFor}
      className={cn("mb-1.5 block text-[12.5px] font-medium text-dash-muted", className)}
    >
      {children}
    </label>
  );
}

export const inputClass =
  "h-10 w-full rounded-[10px] border border-dash-line bg-dash-surface px-3 text-[13.5px] text-dash-fg placeholder:text-dash-faint outline-none transition-colors focus:border-dash-accent focus:ring-[3px] focus:ring-dash-accent/15 disabled:bg-dash-subtle disabled:text-dash-faint";

export const textareaClass =
  "w-full rounded-[10px] border border-dash-line bg-dash-surface px-3 py-2.5 text-[13.5px] leading-relaxed text-dash-fg placeholder:text-dash-faint outline-none transition-colors focus:border-dash-accent focus:ring-[3px] focus:ring-dash-accent/15 disabled:bg-dash-subtle";

/* ───────── Boutons ───────── */

type ButtonVariant = "primary" | "secondary" | "ink" | "ghost" | "danger";

const BUTTON_VARIANTS: Record<ButtonVariant, string> = {
  primary:
    "bg-dash-accent text-white shadow-[0_1px_2px_rgb(31_91_255/0.25)] hover:bg-dash-accent-hover",
  secondary:
    "border border-dash-line bg-dash-surface text-dash-fg shadow-dash hover:bg-dash-hover",
  ink: "bg-dash-ink text-dash-ink-fg hover:opacity-90",
  ghost: "text-dash-muted hover:bg-dash-hover hover:text-dash-fg",
  danger:
    "border border-dash-danger/25 bg-dash-danger-soft text-dash-danger-fg hover:border-dash-danger/40",
};

export function buttonClass(variant: ButtonVariant = "secondary", size: "sm" | "md" = "md") {
  return cn(
    "inline-flex items-center justify-center gap-1.5 rounded-[10px] font-medium whitespace-nowrap transition-colors disabled:cursor-not-allowed disabled:opacity-50",
    size === "sm" ? "h-8 px-3 text-[12.5px]" : "h-10 px-4 text-[13.5px]",
    BUTTON_VARIANTS[variant]
  );
}

/* ───────── Contrôles ───────── */

/** Contrôle segmenté (« Gauche / Centré », « Liste / Cartes / Grille »). */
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
  return (
    <div
      role="radiogroup"
      aria-label={ariaLabel}
      className={cn("flex rounded-[12px] bg-dash-seg p-[3px]", className)}
    >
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
              "inline-flex h-8 flex-1 items-center justify-center gap-1.5 rounded-[9px] px-3 text-[13px] whitespace-nowrap transition-all",
              active
                ? "bg-dash-card font-semibold text-dash-fg shadow-[0_1px_3px_rgb(16_24_40/0.08)]"
                : "font-medium text-dash-muted hover:text-dash-fg"
            )}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}

/** Interrupteur vert façon iOS (« Mode sombre automatique »). */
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
        "relative inline-flex h-[26px] w-[46px] shrink-0 items-center rounded-full transition-colors disabled:opacity-50",
        checked ? "bg-dash-switch" : "bg-dash-line-strong"
      )}
    >
      <span
        className={cn(
          "inline-block size-[22px] rounded-full bg-white shadow-[0_1px_3px_rgb(0_0_0/0.2)] transition-transform",
          checked ? "translate-x-[22px]" : "translate-x-[2px]"
        )}
      />
    </button>
  );
}

/** Ligne libellé + interrupteur (bas des cartes Revna). */
export function SwitchRow({
  label,
  hint,
  checked,
  onChange,
}: {
  label: string;
  hint?: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-4">
      <div className="min-w-0">
        <p className="text-[13.5px] text-dash-fg-2">{label}</p>
        {hint && <p className="mt-0.5 text-[12px] text-dash-muted">{hint}</p>}
      </div>
      <Switch checked={checked} onChange={onChange} label={label} />
    </div>
  );
}

/* ───────── Pastilles d'état ───────── */

export type Tone = "neutral" | "accent" | "ok" | "warn" | "danger";

const TONE_BADGE: Record<Tone, string> = {
  neutral: "bg-dash-subtle text-dash-muted",
  accent: "bg-dash-accent-soft text-dash-accent-fg",
  ok: "bg-dash-ok-soft text-dash-ok-fg",
  warn: "bg-dash-warn-soft text-dash-warn-fg",
  danger: "bg-dash-danger-soft text-dash-danger-fg",
};

export const TONE_DOT: Record<Tone, string> = {
  neutral: "bg-dash-faint",
  accent: "bg-dash-accent",
  ok: "bg-dash-ok",
  warn: "bg-dash-warn",
  danger: "bg-dash-danger",
};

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
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-[3px] text-[11.5px] font-medium whitespace-nowrap",
        TONE_BADGE[tone],
        className
      )}
    >
      {dot && <span className={cn("size-1.5 rounded-full", TONE_DOT[tone])} />}
      {children}
    </span>
  );
}

/** Petite étiquette grise façon « Lait », « Œufs », « Indisponible ». */
export function Tag({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-md bg-dash-subtle px-1.5 py-0.5 text-[11px] font-medium text-dash-muted",
        className
      )}
    >
      {children}
    </span>
  );
}

export function ProgressBar({ value, className }: { value: number; className?: string }) {
  return (
    <div className={cn("h-1.5 w-full overflow-hidden rounded-full bg-dash-subtle", className)}>
      <div
        className="h-full rounded-full bg-dash-accent transition-all duration-300"
        style={{ width: `${Math.max(0, Math.min(100, value))}%` }}
      />
    </div>
  );
}

/** Message éphémère (enregistré, envoyé…). */
export function Notice({
  tone = "ok",
  children,
}: {
  tone?: "ok" | "danger" | "accent";
  children: React.ReactNode;
}) {
  return (
    <div
      className={cn(
        "flex items-start gap-2 rounded-[12px] px-3.5 py-2.5 text-[12.5px] font-medium",
        tone === "ok" && "bg-dash-ok-soft text-dash-ok-fg",
        tone === "danger" && "bg-dash-danger-soft text-dash-danger-fg",
        tone === "accent" && "bg-dash-accent-soft text-dash-accent-fg"
      )}
    >
      {children}
    </div>
  );
}

/** État vide : icône, titre, explication et action éventuelle. */
export function EmptyState({
  icon: Icon,
  title,
  text,
  action,
  className,
}: {
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
  title: string;
  text?: string;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-col items-center px-6 py-10 text-center", className)}>
      <span className="flex size-11 items-center justify-center rounded-[14px] border border-dash-line bg-dash-subtle text-dash-muted">
        <Icon className="size-5" strokeWidth={1.75} />
      </span>
      <p className="mt-3 text-[14px] font-semibold text-dash-fg">{title}</p>
      {text && <p className="mt-1 max-w-[340px] text-[12.5px] leading-relaxed text-dash-muted">{text}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
