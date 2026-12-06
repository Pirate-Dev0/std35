"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { AlertCircle, CheckCircle2, Info, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { ModificationForm } from "./modification-form";

/**
 * Couches au-dessus des pages : toasts (confirmations / erreurs, avec « Annuler » si besoin) et modale
 * « Nouvelle demande ». Fournies par le shell, utilisables depuis n'importe quelle page.
 */

type ToastTone = "ok" | "error" | "info";
type ToastAction = { label: string; onClick: () => void };
type ToastItem = { id: number; message: string; tone: ToastTone; action?: ToastAction };

type OverlaysValue = {
  /** `action` ajoute un bouton au toast (ex. « Annuler » après une suppression). */
  toast: (message: string, tone?: ToastTone, action?: ToastAction) => void;
  /** Ouvre la modale « Nouvelle demande », avec un objet déjà rempli si besoin. */
  openModificationModal: (initialTitle?: string) => void;
};

const OverlaysContext = createContext<OverlaysValue | null>(null);

export function OverlaysProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [modal, setModal] = useState<{ open: boolean; title?: string; key: number }>({
    open: false,
    key: 0,
  });
  const nextId = useRef(1);

  const dismiss = useCallback((id: number) => setToasts((prev) => prev.filter((t) => t.id !== id)), []);

  const toast = useCallback(
    (message: string, tone: ToastTone = "ok", action?: ToastAction) => {
      const id = nextId.current++;
      setToasts((prev) => [...prev.slice(-2), { id, message, tone, action }]);
      setTimeout(() => dismiss(id), tone === "error" || action ? 6000 : 3500);
    },
    [dismiss]
  );

  const openModificationModal = useCallback((initialTitle?: string) => {
    setModal((prev) => ({ open: true, title: initialTitle, key: prev.key + 1 }));
  }, []);

  const closeModal = useCallback(() => setModal((prev) => ({ ...prev, open: false })), []);

  // Un lien suivi depuis la modale (vers Menu, Horaires…) change de page : on la referme.
  const pathname = usePathname();
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- fermeture liée à la navigation
    setModal((prev) => (prev.open ? { ...prev, open: false } : prev));
  }, [pathname]);

  return (
    <OverlaysContext.Provider value={{ toast, openModificationModal }}>
      {children}

      {modal.open && (
        <Modal title="Demande de modification" onClose={closeModal}>
          <ModificationForm
            key={modal.key}
            initialTitle={modal.title}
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
            className="pointer-events-auto flex w-full max-w-[400px] animate-[dash-toast-in_.22s_ease-out] items-start gap-3 rounded-[12px] bg-dash-ink py-3 pr-2 pl-4 text-ui text-dash-ink-fg shadow-[0_12px_32px_-12px_rgb(0_0_0/0.45)]"
          >
            {t.tone === "ok" && <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-dash-ok" />}
            {t.tone === "error" && <AlertCircle className="mt-0.5 size-4 shrink-0 text-dash-danger" />}
            {t.tone === "info" && <Info className="mt-0.5 size-4 shrink-0 opacity-70" />}
            <p className="min-w-0 flex-1 py-px">{t.message}</p>
            {t.action && (
              <button
                type="button"
                onClick={() => {
                  t.action?.onClick();
                  dismiss(t.id);
                }}
                className="-my-1 shrink-0 rounded-full px-3 py-1 font-semibold underline underline-offset-4 transition hover:bg-dash-ink-fg/10"
              >
                {t.action.label}
              </button>
            )}
            <button
              type="button"
              onClick={() => dismiss(t.id)}
              aria-label="Fermer"
              className="-my-1 flex size-7 shrink-0 items-center justify-center rounded-full opacity-60 transition hover:bg-dash-ink-fg/10 hover:opacity-100"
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
        className="absolute inset-0 animate-[dash-fade-in_.18s_ease-out] bg-black/40"
        onClick={onClose}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={cn(
          "relative flex max-h-[92vh] w-full max-w-[520px] animate-[dash-modal-in_.22s_ease-out] flex-col overflow-hidden",
          "rounded-t-[12px] border border-dash-line bg-dash-card sm:rounded-[12px]"
        )}
      >
        <div className="flex items-center justify-between gap-4 border-b border-dash-line py-3 pr-3 pl-5 sm:pl-6">
          <h2 className="font-wide text-h2 font-bold text-dash-fg">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer"
            className="flex size-9 items-center justify-center rounded-full text-dash-muted transition-colors hover:bg-dash-hover hover:text-dash-fg"
          >
            <X className="size-4" />
          </button>
        </div>
        <div className="overflow-y-auto p-5 pb-[max(20px,env(safe-area-inset-bottom))] sm:p-6">{children}</div>
      </div>
    </div>
  );
}
