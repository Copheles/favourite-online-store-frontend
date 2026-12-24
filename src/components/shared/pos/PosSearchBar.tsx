import { useTranslation } from "react-i18next";
import { Search, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

/**
 * Unified Concept A search group: search input + explicit Search button.
 * Typing only updates the draft value; the search runs ONLY on Enter or
 * clicking the Search button. The inline X clears the draft AND the
 * submitted query.
 */
export function PosSearchBar({
  value,
  onChange,
  onSubmit,
  onClear,
  placeholder,
  className,
  inputClassName,
  buttonLabel,
  hideButton = false,
}: {
  value: string;
  onChange: (value: string) => void;
  onSubmit: () => void;
  onClear?: () => void;
  placeholder?: string;
  className?: string;
  inputClassName?: string;
  buttonLabel?: string;
  hideButton?: boolean;
}) {
  const { t } = useTranslation();
  const hasValue = value.length > 0;

  function handleClear() {
    onChange("");
    onClear?.();
  }

  return (
    <div
      role="search"
      className={cn(
        "flex w-full min-w-0 items-center gap-2 sm:w-auto",
        className,
      )}
    >
      <div
        className={cn(
          "relative min-w-0 flex-1 sm:w-64 sm:flex-none lg:w-72",
          inputClassName,
        )}
      >
        <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          type="text"
          value={value}
          onChange={(event) => onChange(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault();
              onSubmit();
            }
          }}
          placeholder={placeholder}
          aria-label={placeholder}
          autoComplete="off"
          className={cn(
            "h-10 rounded-[9px] border-border bg-muted/40 pl-10 text-sm shadow-none dark:bg-muted/30",
            hasValue && "pr-9",
          )}
        />
        {hasValue && (
          <button
            type="button"
            onClick={handleClear}
            className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-1 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/30"
            aria-label={t("pos.common.clear")}
            title={t("pos.common.clear")}
          >
            <X className="size-3.5" />
          </button>
        )}
      </div>
      {!hideButton && (
        <Button
          type="button"
          className="h-10 shrink-0 gap-2 rounded-[9px] px-4 font-semibold shadow-[var(--shadow-primary)]"
          onClick={() => onSubmit()}
        >
          <Search className="size-4" />
          <span>{buttonLabel ?? t("pos.common.search")}</span>
        </Button>
      )}
    </div>
  );
}
