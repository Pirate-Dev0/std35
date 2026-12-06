"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { cloudflareApi, isCloudflareApiEnabled } from "./api";
import { CURRENT_BILLING_MONTH, DAILY_MODIFICATION_LIMIT, INITIAL_DASHBOARD_STATE, todayKey } from "./mock-data";
import type {
  DashboardState,
  MediaAsset,
  ModificationCategory,
  ModificationRequest,
  SiteContent,
  SiteStatus,
} from "./types";

const STORAGE_KEY = "std35_client_dashboard_v1";

interface DashboardContextValue {
  state: DashboardState;
  hydrated: boolean;
  quotaUsedToday: number;
  quotaRemainingToday: number;
  contentCompleteness: number;
  setSiteStatus: (status: SiteStatus) => void;
  updateContent: (updater: (prev: SiteContent) => SiteContent, submit?: boolean) => void;
  addMediaAsset: (asset: Omit<MediaAsset, "id" | "uploadedAt" | "retouched">) => void;
  removeMediaAsset: (id: string) => void;
  /** Remet un fichier supprimé à sa place (bouton « Annuler » du toast). */
  restoreMediaAsset: (asset: MediaAsset, index: number) => void;
  submitModification: (input: {
    category: ModificationCategory;
    title: string;
    details: string;
    attachments: string[];
  }) => { ok: boolean; error?: string };
  validateSitePreview: () => void;
  resetDemoData: () => void;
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
    { key: "description", label: "description", done: content.shortDescription.trim().length > 15, href: "/dashboard/infos" },
    { key: "phone", label: "téléphone", done: content.phone.trim().length > 6, href: "/dashboard/infos" },
    { key: "address", label: "adresse", done: content.address.trim().length > 6, href: "/dashboard/infos" },
    {
      key: "hours",
      label: "horaires",
      done: content.hours.some((h) => !h.closed && (h.lunch.trim() !== "" || h.dinner.trim() !== "")),
      href: "/dashboard/horaires",
    },
    { key: "menu", label: "au moins un plat", done: content.menu.some((cat) => cat.items.length > 0), href: "/dashboard/menu" },
    { key: "logo", label: "logo", done: media.some((m) => m.kind === "logo"), href: "/dashboard/infos" },
    { key: "photos", label: "2 photos", done: media.filter((m) => m.kind === "photo").length >= 2, href: "/dashboard/infos" },
  ];
}

export function computeContentCompleteness(content: SiteContent, media: MediaAsset[]): number {
  const checks = contentChecklist(content, media);
  const passed = checks.filter((c) => c.done).length;
  return Math.round((passed / checks.length) * 100);
}

export function DashboardProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<DashboardState>(INITIAL_DASHBOARD_STATE);
  const [hydrated, setHydrated] = useState(false);

  // Hydratation : API Cloudflare si configurée, sinon localStorage local
  useEffect(() => {
    let active = true;

    async function load() {
      if (isCloudflareApiEnabled) {
        try {
          const remote = await cloudflareApi.fetchDashboard();
          if (active && remote) {
            setState(remote);
            setHydrated(true);
            return;
          }
        } catch {
          // Repli silencieux sur le stockage local en cas d'API non déployée
        }
      }

      try {
        const raw = window.localStorage.getItem(STORAGE_KEY);
        if (raw && active) {
          const parsed = JSON.parse(raw) as DashboardState;
          if (parsed?.client?.id && parsed?.content && Array.isArray(parsed?.modifications)) {
            setState(parsed);
          }
        }
      } catch {
        // Ignorer si localStorage indisponible
      } finally {
        if (active) setHydrated(true);
      }
    }

    load();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!hydrated || isCloudflareApiEnabled) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignorer si quota dépassé (ex: grosses images dataUrl)
    }
  }, [state, hydrated]);

  const quotaUsedToday = useMemo(() => {
    const today = todayKey();
    return state.modifications.filter((m) => m.countsTowardQuota && m.day === today).length;
  }, [state.modifications]);
  const quotaRemainingToday = Math.max(0, DAILY_MODIFICATION_LIMIT - quotaUsedToday);

  const contentCompleteness = useMemo(
    () => computeContentCompleteness(state.content, state.media),
    [state.content, state.media]
  );

  const setSiteStatus = useCallback((status: SiteStatus) => {
    setState((prev) => ({
      ...prev,
      client: {
        ...prev.client,
        siteStatus: status,
        sslActive: status === "live",
      },
    }));
  }, []);

  const updateContent = useCallback(
    (updater: (prev: SiteContent) => SiteContent, submit = false) => {
      setState((prev) => {
        const nowIso = new Date().toISOString();
        const nextContent: SiteContent = {
          ...updater(prev.content),
          lastSavedAt: nowIso,
          submittedAt: submit ? nowIso : prev.content.submittedAt,
        };

        void cloudflareApi.saveContent(nextContent);

        const nextStatus =
          submit && prev.client.siteStatus === "content_pending"
            ? "building"
            : prev.client.siteStatus;

        return {
          ...prev,
          client: {
            ...prev.client,
            siteStatus: nextStatus,
            lastUpdatedAt: nowIso,
          },
          content: nextContent,
          activity: submit
            ? [
                {
                  id: `act_${Date.now()}`,
                  kind: "content",
                  title: "Contenu transmis à l'équipe STD35",
                  description:
                    "Vos informations, horaires et carte ont bien été enregistrés.",
                  timestamp: "À l'instant",
                },
                ...prev.activity,
              ]
            : prev.activity,
        };
      });
    },
    []
  );

  const addMediaAsset = useCallback(
    (asset: Omit<MediaAsset, "id" | "uploadedAt" | "retouched">) => {
      const nextAsset: MediaAsset = {
        ...asset,
        id: `med_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        uploadedAt: "Aujourd'hui",
        retouched: false,
      };
      setState((prev) => ({
        ...prev,
        media: [nextAsset, ...prev.media],
      }));
    },
    []
  );

  const removeMediaAsset = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      media: prev.media.filter((item) => item.id !== id),
    }));
  }, []);

  const restoreMediaAsset = useCallback((asset: MediaAsset, index: number) => {
    setState((prev) => {
      if (prev.media.some((item) => item.id === asset.id)) return prev;
      const media = [...prev.media];
      media.splice(Math.max(0, Math.min(index, media.length)), 0, asset);
      return { ...prev, media };
    });
  }, []);

  const submitModification = useCallback(
    (input: {
      category: ModificationCategory;
      title: string;
      details: string;
      attachments: string[];
    }) => {
      const isPreviewRevision = input.category === "retouche_apercu";

      if (!isPreviewRevision && quotaRemainingToday <= 0) {
        return {
          ok: false,
          error: `Vos ${DAILY_MODIFICATION_LIMIT} demandes du jour sont envoyées. Le compteur repart à zéro à minuit.`,
        };
      }

      if (
        isPreviewRevision &&
        state.client.previewRevisionsUsed >= state.client.previewRevisionsMax
      ) {
        return {
          ok: false,
          error: "Les 2 séries de retouches d'aperçu incluses ont déjà été utilisées.",
        };
      }

      const newReq: ModificationRequest = {
        id: `mod_${Date.now()}`,
        billingMonth: CURRENT_BILLING_MONTH,
        day: todayKey(),
        category: input.category,
        title: input.title.trim(),
        details: input.details.trim(),
        status: "pending",
        countsTowardQuota: !isPreviewRevision,
        turnaroundMinutes: null,
        attachments: input.attachments,
        adminNote: null,
        createdAt: "À l'instant",
        completedAt: null,
      };

      void cloudflareApi.createModification(input);

      setState((prev) => ({
        ...prev,
        client: isPreviewRevision
          ? {
              ...prev.client,
              previewRevisionsUsed: prev.client.previewRevisionsUsed + 1,
            }
          : prev.client,
        modifications: [newReq, ...prev.modifications],
        activity: [
          {
            id: `act_${Date.now()}`,
            kind: "modification",
            title: `Demande envoyée : ${newReq.title}`,
            description:
              "Prise en charge prévue sous 24 h ouvrées (moyenne STD35 : 15 min).",
            timestamp: "À l'instant",
          },
          ...prev.activity,
        ],
      }));

      return { ok: true };
    },
    [
      quotaRemainingToday,
      state.client.previewRevisionsMax,
      state.client.previewRevisionsUsed,
    ]
  );

  const validateSitePreview = useCallback(() => {
    void cloudflareApi.validatePreview();
    setState((prev) => ({
      ...prev,
      client: {
        ...prev.client,
        siteStatus: "live",
        sslActive: true,
        lastUpdatedAt: new Date().toISOString(),
      },
      activity: [
        {
          id: `act_${Date.now()}`,
          kind: "site",
          title: "Aperçu validé — mise en ligne déclenchée",
          description: `Connexion DNS sur ${prev.client.liveDomain} et activation HTTPS confirmées.`,
          timestamp: "À l'instant",
        },
        ...prev.activity,
      ],
    }));
  }, []);

  const resetDemoData = useCallback(() => {
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
    setState(INITIAL_DASHBOARD_STATE);
  }, []);

  const value = useMemo<DashboardContextValue>(
    () => ({
      state,
      hydrated,
      quotaUsedToday,
      quotaRemainingToday,
      contentCompleteness,
      setSiteStatus,
      updateContent,
      addMediaAsset,
      removeMediaAsset,
      restoreMediaAsset,
      submitModification,
      validateSitePreview,
      resetDemoData,
    }),
    [
      state,
      hydrated,
      quotaUsedToday,
      quotaRemainingToday,
      contentCompleteness,
      setSiteStatus,
      updateContent,
      addMediaAsset,
      removeMediaAsset,
      restoreMediaAsset,
      submitModification,
      validateSitePreview,
      resetDemoData,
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
