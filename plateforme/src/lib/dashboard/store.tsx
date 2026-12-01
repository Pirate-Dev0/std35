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
import { CURRENT_BILLING_MONTH, INITIAL_DASHBOARD_STATE } from "./mock-data";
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
  quotaUsedThisMonth: number;
  quotaRemainingThisMonth: number;
  contentCompleteness: number;
  setSiteStatus: (status: SiteStatus) => void;
  updateContent: (updater: (prev: SiteContent) => SiteContent, submit?: boolean) => void;
  addMediaAsset: (asset: Omit<MediaAsset, "id" | "uploadedAt" | "retouched">) => void;
  removeMediaAsset: (id: string) => void;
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

  const quotaUsedThisMonth = useMemo(
    () =>
      state.modifications.filter(
        (m) => m.countsTowardQuota && m.billingMonth === CURRENT_BILLING_MONTH
      ).length,
    [state.modifications]
  );

  const quotaRemainingThisMonth = Math.max(0, 1 - quotaUsedThisMonth);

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

  const submitModification = useCallback(
    (input: {
      category: ModificationCategory;
      title: string;
      details: string;
      attachments: string[];
    }) => {
      const isPreviewRevision = input.category === "retouche_apercu";

      if (!isPreviewRevision && quotaRemainingThisMonth <= 0) {
        return {
          ok: false,
          error:
            "Votre modification incluse pour ce mois-ci a déjà été utilisée. Le compteur se réinitialise le 1er du mois prochain.",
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
      quotaRemainingThisMonth,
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
      quotaUsedThisMonth,
      quotaRemainingThisMonth,
      contentCompleteness,
      setSiteStatus,
      updateContent,
      addMediaAsset,
      removeMediaAsset,
      submitModification,
      validateSitePreview,
      resetDemoData,
    }),
    [
      state,
      hydrated,
      quotaUsedThisMonth,
      quotaRemainingThisMonth,
      contentCompleteness,
      setSiteStatus,
      updateContent,
      addMediaAsset,
      removeMediaAsset,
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
