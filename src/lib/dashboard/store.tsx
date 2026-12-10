"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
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
  /** Retire le fichier de l'écran tout de suite ; la suppression sur le serveur part quelques secondes après. */
  removeMediaAsset: (id: string) => void;
  /** Remet un fichier retiré à sa place (bouton « Annuler » du toast) et annule sa suppression. */
  restoreMediaAsset: (asset: MediaAsset, index: number) => void;
  submitModification: (input: { title: string; details: string; attachments: string[] }) => Promise<ActionResult>;
  /** Valide l'aperçu. redirecting = le navigateur part vers la page de paiement Stripe. */
  validateSitePreview: (acceptCgv: boolean) => Promise<ActionResult & { redirecting?: boolean }>;
  /** Résilie à la fin du mois payé (true) ou annule une résiliation programmée (false). */
  setCancellation: (cancel: boolean) => Promise<ActionResult>;
  /** Site suspendu : part vers le paiement Stripe pour reprendre l'abonnement. */
  resumeSubscription: (acceptCgv: boolean) => Promise<ActionResult & { redirecting?: boolean }>;
  refresh: () => Promise<ActionResult>;
}

const DashboardContext = createContext<DashboardContextValue | null>(null);

/** Ce qu'il faut pour que le dossier du site soit complet : sert au pourcentage et à la liste « Il manque… ». */
export interface ContentCheck {
  key: string;
  label: string;
  done: boolean;
  href: string;
}

export function contentChecklist(content: SiteContent, media: MediaAsset[]): ContentCheck[] {
  return [
    { key: "tagline", label: "phrase d'accroche", done: content.tagline.trim().length > 5, href: "/dashboard/infos" },
    {
      key: "description",
      label: "description",
      done: content.shortDescription.trim().length > 15,
      href: "/dashboard/infos",
    },
    { key: "phone", label: "téléphone", done: content.phone.trim().length > 6, href: "/dashboard/infos" },
    { key: "address", label: "adresse", done: content.address.trim().length > 6, href: "/dashboard/infos" },
    {
      key: "hours",
      label: "horaires",
      done: content.hours.some((h) => !h.closed && (h.lunch.trim() !== "" || h.dinner.trim() !== "")),
      href: "/dashboard/horaires",
    },
    {
      key: "menu",
      label: "au moins un plat",
      done: content.menu.some((cat) => cat.items.length > 0),
      href: "/dashboard/menu",
    },
    { key: "logo", label: "logo", done: media.some((m) => m.kind === "logo"), href: "/dashboard/infos" },
    {
      key: "photos",
      label: "2 photos",
      done: media.filter((m) => m.kind === "photo").length >= 2,
      href: "/dashboard/infos",
    },
  ];
}

export function computeContentCompleteness(content: SiteContent, media: MediaAsset[]): number {
  const checks = contentChecklist(content, media);
  const passed = checks.filter((c) => c.done).length;
  return Math.round((passed / checks.length) * 100);
}

/** Délai avant la suppression réelle d'un fichier : laisse le temps au bouton « Annuler » du toast. */
const MEDIA_DELETE_DELAY_MS = 6000;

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
  // Fichiers retirés de l'écran dont la suppression serveur attend encore (bouton « Annuler »).
  const pendingDeletes = useRef(new Map<string, ReturnType<typeof setTimeout>>());

  /** Affiche un état venu du serveur sans faire réapparaître les fichiers en cours de suppression. */
  const withoutPending = useCallback((next: DashboardState): DashboardState => {
    if (pendingDeletes.current.size === 0) return next;
    return { ...next, media: next.media.filter((m) => !pendingDeletes.current.has(m.id)) };
  }, []);

  const show = useCallback((next: DashboardState) => {
    latest.current = next;
    setState(next);
  }, []);

  const apply = useCallback(
    (result: ApiResult): ActionResult => {
      if (result.ok) {
        if (result.state) {
          confirmed.current = result.state;
          show(withoutPending(result.state));
        }
        return { ok: true };
      }
      show(withoutPending(confirmed.current));
      return { ok: false, error: result.error };
    },
    [show, withoutPending],
  );

  // Onglet fermé ou rechargé pendant le délai d'annulation : on envoie quand même les suppressions.
  useEffect(() => {
    const pending = pendingDeletes.current;
    const flush = () => {
      pending.forEach((timer, id) => {
        clearTimeout(timer);
        void fetch(`/api/dashboard/media/${encodeURIComponent(id)}`, { method: "DELETE", keepalive: true });
      });
      pending.clear();
    };
    window.addEventListener("pagehide", flush);
    return () => {
      window.removeEventListener("pagehide", flush);
      flush();
    };
  }, []);

  const quotaUsedToday = useMemo(() => {
    const today = todayKey();
    return state.modifications.filter((m) => m.countsTowardQuota && m.day === today).length;
  }, [state.modifications]);
  const quotaRemainingToday = Math.max(0, DAILY_MODIFICATION_LIMIT - quotaUsedToday);

  const contentCompleteness = useMemo(
    () => computeContentCompleteness(state.content, state.media),
    [state.content, state.media],
  );

  const updateContent = useCallback(
    async (updater: (prev: SiteContent) => SiteContent, submit = false) => {
      const content: SiteContent = { ...updater(latest.current.content), lastSavedAt: new Date().toISOString() };
      show({ ...latest.current, content });
      return apply(await dashboardApi.saveContent(content, submit));
    },
    [apply, show],
  );

  const addMediaAsset = useCallback(
    async (file: File, kind: MediaAsset["kind"]) => apply(await dashboardApi.uploadMedia(file, kind)),
    [apply],
  );

  const removeMediaAsset = useCallback(
    (id: string) => {
      show({ ...latest.current, media: latest.current.media.filter((m) => m.id !== id) });
      const timer = setTimeout(async () => {
        pendingDeletes.current.delete(id);
        const result = await dashboardApi.removeMedia(id);
        if (result.ok && result.state) {
          confirmed.current = result.state;
          show(withoutPending(result.state));
        }
      }, MEDIA_DELETE_DELAY_MS);
      pendingDeletes.current.set(id, timer);
    },
    [show, withoutPending],
  );

  const restoreMediaAsset = useCallback(
    (asset: MediaAsset, index: number) => {
      const timer = pendingDeletes.current.get(asset.id);
      if (timer) {
        clearTimeout(timer);
        pendingDeletes.current.delete(asset.id);
      }
      if (latest.current.media.some((item) => item.id === asset.id)) return;
      const media = [...latest.current.media];
      media.splice(Math.max(0, Math.min(index, media.length)), 0, asset);
      show({ ...latest.current, media });
    },
    [show],
  );

  const submitModification = useCallback(
    async (input: { title: string; details: string; attachments: string[] }) =>
      apply(await dashboardApi.createModification(input)),
    [apply],
  );

  const validateSitePreview = useCallback(async (acceptCgv: boolean) => {
    const result = await dashboardApi.validatePreview(acceptCgv);
    if (result.ok && result.checkoutUrl) {
      window.location.assign(result.checkoutUrl);
      return { ok: true as const, redirecting: true };
    }
    return apply(result);
  }, [apply]);

  const setCancellation = useCallback(
    async (cancel: boolean) => apply(await dashboardApi.setCancellation(cancel)),
    [apply],
  );

  const resumeSubscription = useCallback(async (acceptCgv: boolean) => {
    const result = await dashboardApi.resumeSubscription(acceptCgv);
    if (result.ok && result.checkoutUrl) {
      window.location.assign(result.checkoutUrl);
      return { ok: true as const, redirecting: true };
    }
    return apply(result);
  }, [apply]);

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
      restoreMediaAsset,
      submitModification,
      validateSitePreview,
      setCancellation,
      resumeSubscription,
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
      restoreMediaAsset,
      submitModification,
      validateSitePreview,
      setCancellation,
      resumeSubscription,
      refresh,
    ],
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
