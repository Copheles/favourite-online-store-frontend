import { useTranslation } from "react-i18next";
import { RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/** Shared Concept A control surface for selects / date inputs inside toolbars. */
export const posFilterControlClassName =
  "h-10 rounded-[9px] border-border bg-muted/40 text-sm font-medium dark:bg-muted/30 [&_button]:rounded-[9px] [&_button]:border-border [&_button]:bg-muted/40 [&_button]:font-medium dark:[&_button]:bg-muted/30";

export function PosToolbar({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "mb-4 flex flex-wrap items-center gap-2.5 rounded-xl border border-border/80 bg-card p-3.5 shadow-[var(--shadow-card)]",
        className,
      )}
    >
      {children}
    </div>
  );
}

/** Inline filters that sit beside the left-pinned search group. */
export function PosToolbarFilters({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex w-full min-w-0 flex-wrap items-center gap-2.5 sm:w-auto",
        className,
      )}
    >
      {children}
    </div>
  );
}

/** Right-pinned utility slot: optional view toggle + Reset. */
export function PosToolbarEnd({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "ml-auto flex w-full items-center justify-end gap-2 sm:w-auto",
        className,
      )}
    >
      {children}
    </div>
  );
}

export function PosToolbarReset({
  onClick,
  disabled,
  label,
  title,
  className,
}: {
  onClick: () => void;
  disabled?: boolean;
  label?: string;
  title?: string;
  className?: string;
}) {
  const { t } = useTranslation();
  return (
    <Button
      type="button"
      variant="outline"
      className={cn("h-10 shrink-0 gap-2 rounded-[9px] px-3.5", className)}
      disabled={disabled}
      onClick={onClick}
      title={title ?? t("pos.common.reset")}
    >
      <RotateCcw className="size-4" />
      <span>{label ?? t("pos.common.reset")}</span>
    </Button>
  );
}

/** @deprecated kept for backward compatibility */
export function PosToolbarGroup({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex w-full min-w-0 flex-1 flex-wrap items-center gap-2.5", className)}>
      {children}
    </div>
  );
}

/** @deprecated kept for backward compatibility */
export function PosToolbarActions({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("ml-auto flex shrink-0 flex-wrap items-center gap-2", className)}>
      {children}
    </div>
  );
}
