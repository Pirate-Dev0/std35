"use client";

/**
 * Briques de l'admin (inspirées des tableaux de bord « fintech » : cartes blanches sur fond gris,
 * chiffres clés sur dégradés pastel flous, barres d'outils en pastilles). L'admin reste en thème clair.
 */

import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

/* ───────── Cartes de chiffres ───────── */

const PALETTES = {
  blue: "radial-gradient(70% 120% at 85% -20%, #5b86ff 0%, transparent 65%), radial-gradient(60% 110% at 45% -10%, #b9ccff 0%, transparent 65%), radial-gradient(45% 90% at 105% 60%, #ffb8d8 0%, transparent 70%), radial-gradient(40% 80% at 15% 10%, #e3ebff 0%, transparent 70%)",
  sunset:
    "radial-gradient(60% 120% at 35% -20%, #7fdccc 0%, transparent 65%), radial-gradient(55% 110% at 70% -10%, #ffd86b 0%, transparent 65%), radial-gradient(55% 110% at 105% 30%, #ff9a66 0%, transparent 70%)",
  aurora:
    "radial-gradient(60% 120% at 40% -20%, #ff9fc6 0%, transparent 65%), radial-gradient(55% 110% at 75% -10%, #ffbe7a 0%, transparent 65%), radial-gradient(55% 110% at 105% 45%, #b794ff 0%, transparent 70%)",
  mint: "radial-gradient(60% 120% at 45% -20%, #8be8b6 0%, transparent 65%), radial-gradient(55% 110% at 80% -10%, #84cbff 0%, transparent 65%), radial-gradient(45% 100% at 105% 55%, #d9ff8f 0%, transparent 70%)",
} as const;

export type StatPalette = keyof typeof PALETTES;

export function StatCard({
  icon: Icon,
  label,
  value,
  hint,
  palette = "blue",
  className,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: React.ReactNode;
  hint?: React.ReactNode;
  palette?: StatPalette;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "relative isolate flex min-h-[132px] flex-col justify-between overflow-hidden rounded-[14px] border border-dash-line bg-dash-card p-4",
        className,
      )}
    >
      <div aria-hidden className="absolute -inset-4 -z-10 blur-xl" style={{ backgroundImage: PALETTES[palette] }} />
      <div aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-t from-dash-card from-30% via-dash-card/55 via-55% to-transparent" />
      <span className="flex size-8 items-center justify-center rounded-full bg-white/80 text-dash-fg ring-1 ring-black/5 backdrop-blur">
        <Icon className="size-4" />
      </span>
      <div className="mt-4">
        <p className="font-wide text-stat font-bold tracking-[-0.01em] text-dash-fg tabular-nums">{value}</p>
        <p className="mt-0.5 text-meta text-dash-muted">
          {label}
          {hint && <span className="text-dash-fg-2"> · {hint}</span>}
        </p>
      </div>
    </div>
  );
}

/* ───────── Panneaux ───────── */

export function AdminPanel({
  title,
  subtitle,
  actions,
  children,
  className,
  bodyClassName,
}: {
  title?: React.ReactNode;
  subtitle?: React.ReactNode;
  actions?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  bodyClassName?: string;
}) {
  return (
    <section className={cn("rounded-[14px] border border-dash-line bg-dash-card", className)}>
      {(title || actions) && (
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-dash-line px-4 py-3 sm:px-5">
          <div className="min-w-0">
            {title && <h2 className="text-body font-semibold text-dash-fg">{title}</h2>}
            {subtitle && <p className="text-meta text-dash-muted">{subtitle}</p>}
          </div>
          {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
        </header>
      )}
      <div className={bodyClassName}>{children}</div>
    </section>
  );
}

/* ───────── Barre d'outils ───────── */

export const toolButtonClass =
  "inline-flex h-8 items-center gap-1.5 rounded-[8px] border border-dash-line bg-dash-card px-2.5 text-meta font-medium text-dash-fg-2 transition-colors hover:border-dash-line-strong hover:text-dash-fg disabled:cursor-not-allowed disabled:opacity-40";

/** Liste déroulante en pastille (« Étape ⌄ ») : un vrai <select>, donc clavier et mobile natifs. */
export function ToolSelect<T extends string>({
  label,
  value,
  onChange,
  options,
  className,
}: {
  label: string;
  value: T;
  onChange: (value: T) => void;
  options: { value: T; label: string }[];
  className?: string;
}) {
  return (
    <label className={cn("relative inline-flex", className)}>
      <span className="sr-only">{label}</span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value as T)}
        className={cn(toolButtonClass, "cursor-pointer appearance-none pr-7 max-sm:text-base")}
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
      <ChevronDown className="pointer-events-none absolute top-1/2 right-2 size-3.5 -translate-y-1/2 text-dash-muted" />
    </label>
  );
}

/** Onglets à compteur (« À traiter 4 · Faites 12 »). */
export function Tabs<T extends string>({
  value,
  onChange,
  items,
  label,
}: {
  value: T;
  onChange: (value: T) => void;
  items: { value: T; label: string; count?: number }[];
  label: string;
}) {
  return (
    <div role="tablist" aria-label={label} className="-mb-px flex gap-4 overflow-x-auto">
      {items.map((item) => {
        const active = item.value === value;
        return (
          <button
            key={item.value}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(item.value)}
            className={cn(
              "flex h-10 shrink-0 items-center gap-1.5 border-b-2 text-ui font-medium transition-colors",
              active ? "border-dash-accent text-dash-fg" : "border-transparent text-dash-muted hover:text-dash-fg",
            )}
          >
            {item.label}
            {item.count !== undefined && (
              <span
                className={cn(
                  "rounded-full px-1.5 text-meta font-semibold tabular-nums",
                  active ? "bg-dash-accent/10 text-dash-accent-fg" : "bg-dash-subtle text-dash-muted",
                )}
              >
                {item.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

/** Pied de tableau : « 1–10 sur 42 », lignes par page, précédent / suivant. */
export function Pagination({
  page,
  pageSize,
  total,
  onPage,
  onPageSize,
}: {
  page: number;
  pageSize: number;
  total: number;
  onPage: (page: number) => void;
  onPageSize: (size: number) => void;
}) {
  const pages = Math.max(1, Math.ceil(total / pageSize));
  const from = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const to = Math.min(total, page * pageSize);
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-dash-line px-4 py-3 text-meta text-dash-muted sm:px-5">
      <p className="tabular-nums">
        {from}–{to} sur {total}
      </p>
      <div className="flex items-center gap-2">
        <span className="hidden sm:inline">Lignes par page</span>
        <ToolSelect
          label="Lignes par page"
          value={String(pageSize)}
          onChange={(v) => onPageSize(Number(v))}
          options={["10", "25", "50", "100"].map((v) => ({ value: v, label: v }))}
        />
        <button type="button" className={toolButtonClass} disabled={page <= 1} onClick={() => onPage(page - 1)}>
          ← Précédent
        </button>
        <button type="button" className={toolButtonClass} disabled={page >= pages} onClick={() => onPage(page + 1)}>
          Suivant →
        </button>
      </div>
    </div>
  );
}

/** Pastille ronde avec les initiales du commerce (couleur stable selon le nom). */
const AVATAR_COLORS = ["#e8eeff", "#fff1e0", "#e6f7ef", "#fde8f1", "#efe9ff", "#e5f4fb"];

export function BusinessAvatar({ name, className }: { name: string; className?: string }) {
  const letters =
    name
      .replace(/[^\p{L}\p{N}\s]/gu, " ")
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0]?.toUpperCase())
      .join("") || "?";
  let hash = 0;
  for (const ch of name) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
  return (
    <span
      aria-hidden
      className={cn(
        "flex size-8 shrink-0 items-center justify-center rounded-full text-meta font-semibold text-dash-fg ring-1 ring-black/5",
        className,
      )}
      style={{ backgroundColor: AVATAR_COLORS[hash % AVATAR_COLORS.length] }}
    >
      {letters}
    </span>
  );
}

/** Téléchargement d'un CSV (séparateur « ; » et BOM : s'ouvre proprement dans Excel en français). */
export function downloadCsv(filename: string, rows: (string | number)[][]) {
  const escape = (v: string | number) => {
    const s = String(v ?? "");
    return /[";\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const csv = "﻿" + rows.map((r) => r.map(escape).join(";")).join("\r\n");
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
