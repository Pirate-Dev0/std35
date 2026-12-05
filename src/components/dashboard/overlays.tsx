"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { AlertCircle, CheckCircle2, Info, X } from "lucide-react";
import type { ModificationCategory } from "@/lib/dashboard/types";
import { cn } from "@/lib/utils";
import { ModificationForm } from "./modification-form";

/**
 * Couches au-dessus des pages : toasts (confirmations / erreurs) et modale « Nouvelle demande ».
 * Fournies par le shell, utilisables depuis n'importe quelle page.
 */

type ToastTone = "ok" | "error" | "info";
type ToastItem = { id: number; message: string; tone: ToastTone };

type OverlaysValue = {
  toast: (message: string, tone?: ToastTone) => void;
  openModificationModal: (category?: ModificationCategory) => void;
};

const OverlaysContext = createContext<OverlaysValue | null>(null);

export function OverlaysProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [modal, setModal] = useState<{ open: boolean; category?: ModificationCategory; key: number }>({
    open: false,
    key: 0,
  });
  const nextId = useRef(1);

  const toast = useCallback((message: string, tone: ToastTone = "ok") => {
    const id = nextId.current++;
    setToasts((prev) => [...prev.slice(-2), { id, message, tone }]);
    setTimeout(() => setToasts((prev) => prev.filter((t) => t.id !== id)), tone === "error" ? 6000 : 3500);
  }, []);

  const openModificationModal = useCallback((category?: ModificationCategory) => {
    setModal((prev) => ({ open: true, category, key: prev.key + 1 }));
  }, []);

  const closeModal = useCallback(() => setModal((prev) => ({ ...prev, open: false })), []);

  return (
    <OverlaysContext.Provider value={{ toast, openModificationModal }}>
      {children}

      {modal.open && (
        <Modal title="Nouvelle demande de modification" onClose={closeModal}>
          <ModificationForm
            key={modal.key}
            initialCategory={modal.category}
            onSubmitted={() => {
              closeModal();
              toast("Demande envoyée. Vous serez prévenu dès sa mise en ligne.");
            }}
          />
        </Modal>
      )}

      {/* Pile de toasts, en bas à droite (en bas au centre sur mobile) */}
      <div
        aria-live="polite"
        className="pointer-events-none fixed inset-x-0 bottom-4 z-[80] flex flex-col items-center gap-2 px-4 sm:inset-x-auto sm:right-6 sm:bottom-6 sm:items-end"
      >
        {toasts.map((t) => (
          <div
            key={t.id}
            role={t.tone === "error" ? "alert" : "status"}
            className="pointer-events-auto flex w-full max-w-[380px] animate-[dash-toast-in_.22s_ease-out] items-start gap-3 rounded-[14px] border border-dash-line bg-dash-card px-4 py-3 text-[13.5px] text-dash-fg shadow-[0_12px_32px_-8px_rgb(16_24_40/0.25)]"
          >
            {t.tone === "ok" && <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-dash-ok" />}
            {t.tone === "error" && <AlertCircle className="mt-0.5 size-4 shrink-0 text-dash-danger" />}
            {t.tone === "info" && <Info className="mt-0.5 size-4 shrink-0 text-dash-accent" />}
            <p className="flex-1 leading-snug">{t.message}</p>
            <button
              type="button"
              onClick={() => setToasts((prev) => prev.filter((x) => x.id !== t.id))}
              aria-label="Fermer"
              className="-mr-1 rounded-md p-0.5 text-dash-faint hover:text-dash-fg"
            >
              <X className="size-3.5" />
            </button>
          </div>
        ))}
      </div>
    </OverlaysContext.Provider>
  );
}

export function useOverlays() {
  const ctx = useContext(OverlaysContext);
  if (!ctx) throw new Error("useOverlays doit être utilisé dans un OverlaysProvider.");
  return ctx;
}

function Modal({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-[70] flex items-end justify-center sm:items-center sm:p-6">
      <div
        className="absolute inset-0 animate-[dash-fade-in_.18s_ease-out] bg-black/35 backdrop-blur-[2px]"
        onClick={onClose}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={cn(
          "relative flex max-h-[92vh] w-full max-w-[520px] animate-[dash-modal-in_.22s_ease-out] flex-col overflow-hidden",
          "rounded-t-[22px] border border-dash-line bg-dash-card shadow-[0_24px_60px_-12px_rgb(0_0_0/0.35)] sm:rounded-[22px]"
        )}
      >
        <div className="flex items-center justify-between gap-3 border-b border-dash-line px-5 py-4">
          <h2 className="text-[15px] font-semibold tracking-[-0.01em] text-dash-fg">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer"
            className="flex size-8 items-center justify-center rounded-full text-dash-muted transition-colors hover:bg-dash-hover hover:text-dash-fg"
          >
            <X className="size-4" />
          </button>
        </div>
        <div className="overflow-y-auto px-5 py-5">{children}</div>
      </div>
    </div>
  );
}
