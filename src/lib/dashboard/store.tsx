"use client";

import { createContext, useCallback, useContext, useMemo, useRef, useState } from "react";
import { dashboardApi, type ApiResult } from "./api";
import { DAILY_MODIFICATION_LIMIT, todayKey } from "./constants";
import type { DashboardState, MediaAsset, SiteContent } from "./types";

/**
 * État de l'espace client. Chargé côté serveur depuis D1 (layout de /dashboard), puis mis à jour
 * par les routes /api/dashboard/* : chaque action renvoie l'état complet relu dans la base.
 */

export type ActionResult = { ok: true } | { ok: false; error: string };

interface DashboardContextValue {
  state: DashboardState;
  hydrated: boolean;
  /** Connexion Google configurée sur le serveur (sinon on masque les boutons Google). */
  googleEnabled: boolean;
  quotaUsedToday: number;
  quotaRemainingToday: number;
  contentCompleteness: number;
  /** Enregistre le contenu (affichage immédiat, puis confirmation du serveur). submit = transmettre à STD35. */
  updateContent: (updater: (prev: SiteContent) => SiteContent, submit?: boolean) => Promise<ActionResult>;
  addMediaAsset: (file: File, kind: MediaAsset["kind"]) => Promise<ActionResult>;
  removeMediaAsset: (id: string) => Promise<ActionResult>;
  submitModification: (input: { title: string; details: string; attachments: string[] }) => Promise<ActionResult>;
  validateSitePreview: () => Promise<ActionResult>;
  refresh: () => Promise<ActionResult>;
}

const DashboardContext = createContext<DashboardContextValue | null>(null);

export function computeContentCompleteness(content: SiteContent, media: MediaAsset[]): number {
  const checks = [
    content.tagline.trim().length > 5,
    content.shortDescription.trim().length > 15,
    content.phone.trim().length > 6,
    content.address.trim().length > 6,
    content.hours.some((h) => !h.closed && (h.lunch.trim() !== "" || h.dinner.trim() !== "")),
    content.menu.some((cat) => cat.items.length > 0),
    media.some((m) => m.kind === "logo"),
    media.filter((m) => m.kind === "photo").length >= 2,
  ];
  const passed = checks.filter(Boolean).length;
  return Math.round((passed / checks.length) * 100);
}

export function DashboardProvider({
  initialState,
  googleEnabled,
  children,
}: {
  initialState: DashboardState;
  googleEnabled: boolean;
  children: React.ReactNode;
}) {
  const [state, setState] = useState<DashboardState>(initialState);
  // État affiché le plus récent (pour calculer les mises à jour sans attendre le rendu).
  const latest = useRef<DashboardState>(initialState);
  // Dernier état confirmé par le serveur : on y revient si un enregistrement échoue.
  const confirmed = useRef<DashboardState>(initialState);

  const show = useCallback((next: DashboardState) => {
    latest.current = next;
    setState(next);
  }, []);

  const apply = useCallback(
    (result: ApiResult): ActionResult => {
      if (result.ok) {
        confirmed.current = result.state;
        show(result.state);
        return { ok: true };
      }
      show(confirmed.current);
      return { ok: false, error: result.error };
    },
    [show]
  );

  const quotaUsedToday = useMemo(() => {
    const today = todayKey();
    return state.modifications.filter((m) => m.countsTowardQuota && m.day === today).length;
  }, [state.modifications]);
  const quotaRemainingToday = Math.max(0, DAILY_MODIFICATION_LIMIT - quotaUsedToday);

  const contentCompleteness = useMemo(
    () => computeContentCompleteness(state.content, state.media),
    [state.content, state.media]
  );

  const updateContent = useCallback(
    async (updater: (prev: SiteContent) => SiteContent, submit = false) => {
      const content: SiteContent = { ...updater(latest.current.content), lastSavedAt: new Date().toISOString() };
      show({ ...latest.current, content });
      return apply(await dashboardApi.saveContent(content, submit));
    },
    [apply, show]
  );

  const addMediaAsset = useCallback(
    async (file: File, kind: MediaAsset["kind"]) => apply(await dashboardApi.uploadMedia(file, kind)),
    [apply]
  );

  const removeMediaAsset = useCallback(
    async (id: string) => {
      show({ ...latest.current, media: latest.current.media.filter((m) => m.id !== id) });
      return apply(await dashboardApi.removeMedia(id));
    },
    [apply, show]
  );

  const submitModification = useCallback(
    async (input: { title: string; details: string; attachments: string[] }) =>
      apply(await dashboardApi.createModification(input)),
    [apply]
  );

  const validateSitePreview = useCallback(async () => apply(await dashboardApi.validatePreview()), [apply]);

  const refresh = useCallback(async () => apply(await dashboardApi.fetchDashboard()), [apply]);

  const value = useMemo<DashboardContextValue>(
    () => ({
      state,
      hydrated: true,
      googleEnabled,
      quotaUsedToday,
      quotaRemainingToday,
      contentCompleteness,
      updateContent,
      addMediaAsset,
      removeMediaAsset,
      submitModification,
      validateSitePreview,
      refresh,
    }),
    [
      state,
      googleEnabled,
      quotaUsedToday,
      quotaRemainingToday,
      contentCompleteness,
      updateContent,
      addMediaAsset,
      removeMediaAsset,
      submitModification,
      validateSitePreview,
      refresh,
    ]
  );

  return <DashboardContext.Provider value={value}>{children}</DashboardContext.Provider>;
}

export function useDashboard() {
  const ctx = useContext(DashboardContext);
  if (!ctx) {
    throw new Error("useDashboard doit être utilisé dans un DashboardProvider.");
  }
  return ctx;
}
