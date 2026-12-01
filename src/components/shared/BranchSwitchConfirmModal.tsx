import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { useTranslation } from "react-i18next";
import { ArrowDown, ArrowRight, MapPin } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { Branch } from "@/types/auth";
import { cn } from "@/lib/utils";

type BranchSwitchConfirmModalProps = {
  fromBranch: Branch;
  toBranch: Branch;
  onCancel: () => void;
  onConfirm: () => void;
};

function BranchMiniCard({
  label,
  branch,
  highlight,
}: {
  label: string;
  branch: Branch;
  highlight?: boolean;
}) {
  return (
    <div
      className={cn(
        "rounded-xl border p-3.5",
        highlight
          ? "border-primary/35 bg-primary/5"
          : "border-border/70 bg-muted/25",
      )}
    >
      <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
        {label}
      </p>
      <div className="mt-2.5 flex gap-2">
        <MapPin
          className={cn(
            "mt-0.5 size-4 shrink-0",
            highlight ? "text-primary" : "text-muted-foreground",
          )}
          aria-hidden
        />
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold leading-snug text-foreground wrap-break-word">
            {branch.name}
          </p>
          <p className="mt-1 font-mono text-xs text-muted-foreground">
            {branch.code}
          </p>
        </div>
      </div>
    </div>
  );
}

export function BranchSwitchConfirmModal({
  fromBranch,
  toBranch,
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
      if (event.key === "Escape") {
        event.preventDefault();
        onCancel();
        return;
      }

      if (event.key !== "Tab" || !dialogRef.current) return;

      const focusable = Array.from(
        dialogRef.current.querySelectorAll<HTMLElement>("button:not(:disabled)"),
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
  }, [onCancel]);

  return createPortal(
    <div
      className="fixed inset-0 z-[80] flex items-end justify-center bg-black/50 p-4 backdrop-blur-sm motion-safe:animate-in motion-safe:fade-in motion-safe:duration-200 sm:items-center sm:p-6"
      role="presentation"
      onClick={onCancel}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="branch-switch-confirm-title"
        aria-describedby="branch-switch-confirm-desc"
        className="mb-[env(safe-area-inset-bottom)] w-full max-w-md rounded-2xl border border-border/50 bg-card p-6 shadow-2xl motion-safe:animate-in motion-safe:fade-in motion-safe:zoom-in-95 motion-safe:slide-in-from-bottom-4 motion-safe:duration-200 sm:mb-0 sm:max-h-[min(90vh,32rem)] sm:overflow-y-auto sm:slide-in-from-bottom-0"
        onClick={(event) => event.stopPropagation()}
      >
        <h2
          id="branch-switch-confirm-title"
          className="text-base font-semibold text-foreground"
        >
          {t("header.branchSwitchConfirm.title")}
        </h2>
        <p
          id="branch-switch-confirm-desc"
          className="mt-2 text-sm leading-relaxed text-muted-foreground"
        >
          {t("header.branchSwitchConfirm.body")}
        </p>

        <div className="mt-5 flex flex-col gap-3 sm:grid sm:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] sm:items-center sm:gap-2.5">
          <BranchMiniCard
            label={t("header.branchSwitchConfirm.currentLabel")}
            branch={fromBranch}
          />
          <ArrowDown
            className="mx-auto size-5 shrink-0 text-muted-foreground sm:hidden"
            aria-hidden
          />
          <ArrowRight
            className="hidden size-5 shrink-0 text-muted-foreground sm:block"
            aria-hidden
          />
          <BranchMiniCard
            label={t("header.branchSwitchConfirm.newLabel")}
            branch={toBranch}
            highlight
          />
        </div>

        <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end sm:gap-2">
          <Button
            type="button"
            variant="outline"
            className="w-full sm:w-auto"
            onClick={onCancel}
          >
            {t("header.branchSwitchConfirm.cancel")}
          </Button>
          <Button
            ref={confirmRef}
            type="button"
            className="w-full sm:w-auto"
            onClick={onConfirm}
          >
            {t("header.branchSwitchConfirm.confirm")}
          </Button>
        </div>
      </div>
    </div>,
    document.body,
  );
}