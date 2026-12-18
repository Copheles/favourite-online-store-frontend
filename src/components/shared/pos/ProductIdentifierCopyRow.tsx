import { useEffect, useRef, useState, type ChangeEvent } from "react";
import { Check, Copy } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { cn } from "@/lib/utils";

type IdentifierMode = "barcode" | "code" | "name";

interface ProductIdentifierCopyRowProps {
  code: string;
  barcode: string | null;
  name: string;
}

const COPIED_RESET_MS = 1500;

function isIdentifierMode(value: string): value is IdentifierMode {
  return value === "barcode" || value === "code" || value === "name";
}

/**
 * Shows the selected product's barcode (default) or code with a Copy button
 * and a small select to switch between the two.
 */
export function ProductIdentifierCopyRow({
  code,
  barcode,
  name,
}: ProductIdentifierCopyRowProps) {
  const { t } = useTranslation();
  const [mode, setMode] = useState<IdentifierMode>("barcode");
  const [copied, setCopied] = useState(false);
  const resetTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (resetTimerRef.current !== null) {
        window.clearTimeout(resetTimerRef.current);
      }
    };
  }, []);

  const trimmedBarcode = barcode?.trim() ?? "";
  const hasBarcode = trimmedBarcode.length > 0;
  const displayedValue =
    mode === "barcode"
      ? trimmedBarcode
      : mode === "code"
        ? code
        : name.trim();
  const canCopy = displayedValue.length > 0;
  const showNoBarcode = mode === "barcode" && !hasBarcode;
  const showName = mode === "name";

  function handleModeChange(event: ChangeEvent<HTMLSelectElement>) {
    const next = event.target.value;
    if (!isIdentifierMode(next)) return;
    setMode(next);
    setCopied(false);
  }

  async function handleCopy() {
    if (!canCopy) return;
    try {
      await navigator.clipboard.writeText(displayedValue);
      setCopied(true);
      if (resetTimerRef.current !== null) {
        window.clearTimeout(resetTimerRef.current);
      }
      resetTimerRef.current = window.setTimeout(() => {
        setCopied(false);
        resetTimerRef.current = null;
      }, COPIED_RESET_MS);
    } catch {
      // Clipboard can be unavailable (insecure context or denied permission); keep the value visible for manual copy.
      setCopied(false);
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-2 sm:flex-nowrap">
      <div
        className={cn(
          "flex h-10 min-w-0 flex-1 basis-full items-center rounded-lg border border-input bg-muted/40 px-3 text-sm shadow-xs sm:basis-auto",
          showNoBarcode
            ? "italic text-muted-foreground"
            : showName
              ? "text-foreground"
              : "font-mono text-foreground",
        )}
        aria-live="polite"
      >
        <span className="truncate select-all">
          {showNoBarcode ? t("pos.stock.identifier.noBarcode") : displayedValue}
        </span>
      </div>
      <Button
        type="button"
        variant="outline"
        onClick={handleCopy}
        disabled={!canCopy}
        aria-label={t("pos.stock.identifier.copy")}
      >
        {copied ? <Check className="size-4" /> : <Copy className="size-4" />}
        {copied
          ? t("pos.stock.identifier.copied")
          : t("pos.stock.identifier.copy")}
      </Button>
      <div className="w-32 shrink-0">
        <Select
          value={mode}
          onChange={handleModeChange}
          aria-label={t("pos.stock.identifier.toggleLabel")}
        >
          <option value="barcode">{t("pos.stock.identifier.barcode")}</option>
          <option value="code">{t("pos.stock.identifier.code")}</option>
          <option value="name">{t("pos.stock.identifier.name")}</option>
        </Select>
      </div>
    </div>
  );
}
