import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { useTranslation } from "react-i18next";
import { Loader2 } from "lucide-react";
import type { Branch } from "@/types/auth";

type BranchSwitchConfirmModalProps = {
  fromBranch: Branch;
  toBranch: Branch;
  isConfirming?: boolean;
  onCancel: () => void;
  onConfirm: () => void;
};

export function BranchSwitchConfirmModal({
  fromBranch,
  toBranch,
  isConfirming = false,
  onCancel,
  onConfirm,
}: BranchSwitchConfirmModalProps) {
  const { t } = useTranslation();
  const dialogRef = useRef<HTMLDivElement>(null);
  const confirmRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    confirmRef.current?.focus();
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape" && !isConfirming) {
        event.preventDefault();
        onCancel();
        return;
      }

      if (event.key !== "Tab" || !dialogRef.current) return;

      const focusable = Array.from(
        dialogRef.current.querySelectorAll<HTMLElement>(
          "button:not(:disabled), [href], input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex='-1'])",
        ),
      );
      if (focusable.length < 2) return;

      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      const active = document.activeElement as HTMLElement | null;

      if (event.shiftKey && active === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && active === last) {
        event.preventDefault();
        first.focus();
      }
    }

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [onCancel, isConfirming]);

  return createPortal(
    <div
      className="fixed inset-0 z-[80] flex items-end justify-center bg-foreground/20 p-4 backdrop-blur-[2px] motion-safe:animate-in motion-safe:fade-in motion-safe:duration-200 sm:items-center sm:p-6"
      role="presentation"
      onClick={() => {
        if (!isConfirming) onCancel();
      }}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="branch-switch-confirm-title"
        aria-describedby="branch-switch-confirm-desc"
        className="mb-[env(safe-area-inset-bottom)] w-full max-w-[380px] rounded-2xl border border-border bg-card p-6 shadow-md motion-safe:animate-in motion-safe:fade-in motion-safe:zoom-in-95 motion-safe:slide-in-from-bottom-4 motion-safe:duration-200 sm:mb-0 sm:slide-in-from-bottom-0"
        onClick={(event) => event.stopPropagation()}
      >
        <h2
          id="branch-switch-confirm-title"
          className="text-base font-semibold tracking-tight text-foreground"
        >
          {t("header.branchSwitchConfirm.titleTarget", { name: toBranch.name })}
        </h2>
        <p
          id="branch-switch-confirm-desc"
          className="mt-2 text-[13px] leading-relaxed text-muted-foreground"
        >
          {t("header.branchSwitchConfirm.bodyContext", {
            targetName: toBranch.name,
            currentName: fromBranch.name,
          })}
        </p>

        <div className="mt-6 flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onCancel}
            disabled={isConfirming}
            className="h-9 rounded-lg px-3.5 text-[13px] font-medium text-muted-foreground transition-colors hover:bg-muted disabled:opacity-50"
          >
            {t("header.branchSwitchConfirm.cancel")}
          </button>
          <button
            ref={confirmRef}
            type="button"
            onClick={onConfirm}
            disabled={isConfirming}
            className="inline-flex h-9 min-w-[7.25rem] items-center justify-center rounded-lg bg-primary px-4 text-[13px] font-medium text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-70"
          >
            {isConfirming ? (
              <>
                <Loader2 className="mr-2 size-4 animate-spin" aria-hidden />
                {t("header.branchSwitchConfirm.confirming")}
              </>
            ) : (
              t("header.branchSwitchConfirm.confirm")
            )}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}