import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

export type PosToastType = "success" | "error" | "warning" | "info";

export type PosToastAction = {
  label: string;
  onClick: () => void;
};

export type PosToastPlacement = "top" | "bottom-right";

export interface PosToastItem {
  id: string;
  type: PosToastType;
  message: string;
  dedupeKey?: string;
  placement?: PosToastPlacement;
  action?: PosToastAction;
}

export type ShowToastOptions = {
  durationMs?: number;
  /** Replaces any existing toast with the same key (avoids duplicate messages). */
  dedupeKey?: string;
  placement?: PosToastPlacement;
  action?: PosToastAction;
};

const TOAST_DURATION_MS = 3500;

const toastDot: Record<PosToastType, string> = {
  success: "bg-success-foreground",
  error: "bg-destructive",
  warning: "bg-warning-foreground",
  info: "bg-primary",
};

export function usePosToast() {
  const [toasts, setToasts] = useState<PosToastItem[]>([]);
  const timersRef = useRef<Map<string, number>>(new Map());
  const recentToastRef = useRef<{ key: string; at: number } | null>(null);

  const dismiss = useCallback((id: string) => {
    const timer = timersRef.current.get(id);
    if (timer) {
      window.clearTimeout(timer);
      timersRef.current.delete(id);
    }
    setToasts((prev) => prev.filter((toast) => toast.id !== id));
  }, []);

  const showToast = useCallback(
    (type: PosToastType, message: string, options?: ShowToastOptions) => {
      const key = `${type}:${message}`;
      const now = Date.now();
      if (
        recentToastRef.current?.key === key &&
        now - recentToastRef.current.at < 300
      ) {
        return;
      }
      recentToastRef.current = { key, at: now };

      const id = `${now}-${Math.random().toString(36).slice(2, 9)}`;
      const durationMs = options?.durationMs ?? TOAST_DURATION_MS;

      setToasts((prev) => {
        const kept = options?.dedupeKey
          ? prev.filter((toast) => {
              if (toast.dedupeKey !== options.dedupeKey) return true;
              const existingTimer = timersRef.current.get(toast.id);
              if (existingTimer) {
                window.clearTimeout(existingTimer);
                timersRef.current.delete(toast.id);
              }
              return false;
            })
          : prev;
        return [
          ...kept,
          {
            id,
            type,
            message,
            dedupeKey: options?.dedupeKey,
            placement: options?.placement,
            action: options?.action,
          },
        ];
      });

      const timer = window.setTimeout(() => {
        dismiss(id);
      }, durationMs);
      timersRef.current.set(id, timer);
    },
    [dismiss],
  );

  useEffect(() => {
    const timers = timersRef.current;
    return () => {
      timers.forEach((timer) => window.clearTimeout(timer));
      timers.clear();
    };
  }, []);

  return { toasts, showToast, dismiss };
}

function ToastStack({
  toasts,
  placement,
  onDismiss,
}: {
  toasts: PosToastItem[];
  placement: PosToastPlacement;
  onDismiss: (id: string) => void;
}) {
  const filtered = toasts.filter(
    (toast) => (toast.placement ?? "top") === placement,
  );
  if (filtered.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className={cn(
        "pointer-events-none fixed z-200 flex flex-col gap-2",
        placement === "top" &&
          "top-4 left-1/2 w-[min(calc(100vw-2rem),20rem)] -translate-x-1/2",
        placement === "bottom-right" &&
          "bottom-4 right-4 w-[min(calc(100vw-2rem),22rem)] sm:bottom-6 sm:right-6",
      )}
    >
      {filtered.map((toast) => (
        <div
          key={toast.id}
          role="status"
          className="group pointer-events-auto flex items-center gap-2.5 rounded-xl border border-border bg-card px-3.5 py-2.5 shadow-lg shadow-foreground/5 animate-in fade-in duration-150"
        >
          <span
            aria-hidden
            className={cn("size-1.5 shrink-0 rounded-full", toastDot[toast.type])}
          />

          <p className="min-w-0 flex-1 text-[13px] leading-snug text-foreground">
            {toast.message}
          </p>

          {toast.action && (
            <button
              type="button"
              onClick={() => {
                toast.action?.onClick();
                onDismiss(toast.id);
              }}
              className="shrink-0 rounded-md px-1.5 py-0.5 text-[13px] font-medium text-primary transition-colors hover:bg-primary/10"
            >
              {toast.action.label}
            </button>
          )}

          <button
            type="button"
            onClick={() => onDismiss(toast.id)}
            className="shrink-0 rounded-md p-0.5 text-muted-foreground/50 transition-colors hover:text-foreground"
            aria-label="Dismiss"
          >
            <X className="size-3.5" />
          </button>
        </div>
      ))}
    </div>
  );
}

export function PosToaster({
  toasts,
  onDismiss,
}: {
  toasts: PosToastItem[];
  onDismiss: (id: string) => void;
}) {
  if (toasts.length === 0) return null;

  return createPortal(
    <>
      <ToastStack toasts={toasts} placement="top" onDismiss={onDismiss} />
      <ToastStack toasts={toasts} placement="bottom-right" onDismiss={onDismiss} />
    </>,
    document.body,
  );
}