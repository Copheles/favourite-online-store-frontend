import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import { useTranslation } from "react-i18next";
import { Check, ChevronDown } from "lucide-react";
import { BranchSwitchConfirmModal } from "@/components/shared/BranchSwitchConfirmModal";
import { useBranch } from "@/hooks/useBranch";
import { hasActiveSaleCart } from "@/lib/branchSwitchRisk";
import { dispatchSaleClearCart } from "@/lib/sale";
import type { Branch } from "@/types/auth";
import { cn } from "@/lib/utils";

function branchTooltipLabel(branch: Branch): string {
  return `${branch.name} (${branch.code})`;
}

function shortBranchCode(code: string): string {
  const segment = code.split(/[_-]/).pop() ?? code;
  if (segment.length <= 3) return segment;
  return segment.slice(-1);
}

function branchRowSubtitle(branch: Branch): string {
  const address = branch.address?.trim();
  if (address) return address;
  return branch.code;
}

function matchesBranchQuery(branch: Branch, query: string): boolean {
  const normalized = query.trim().toLowerCase();
  if (!normalized) return true;
  return (
    branch.name.toLowerCase().includes(normalized) ||
    branch.code.toLowerCase().includes(normalized)
  );
}

const ghostTriggerBase = cn(
  "inline-flex h-9 max-w-[min(100%,11.5rem)] items-center gap-2 rounded-lg border border-transparent px-2.5 text-left transition-colors sm:max-w-[12.5rem]",
  "bg-transparent hover:bg-muted/80",
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/30 focus-visible:ring-offset-2 focus-visible:ring-offset-background",
);

type TriggerLabelProps = {
  branch: Branch;
  showChevron?: boolean;
  chevronOpen?: boolean;
};

function TriggerLabel({
  branch,
  showChevron = false,
  chevronOpen = false,
}: TriggerLabelProps) {
  return (
    <>
      <span
        aria-hidden
        className="size-2 shrink-0 rounded-full bg-primary"
      />
      <span className="min-w-0 max-w-[150px] flex-1 truncate text-[13px] font-medium text-foreground">
        {branch.name}
      </span>
      {showChevron && (
        <ChevronDown
          className={cn(
            "size-3.5 shrink-0 text-muted-foreground transition-transform duration-200",
            chevronOpen && "rotate-180",
          )}
          aria-hidden
        />
      )}
    </>
  );
}

export function BranchSwitcher() {
  const { t } = useTranslation();
  const listboxId = useId();
  const searchId = `${listboxId}-search`;
  const {
    currentBranch,
    accessibleBranches,
    canSwitchBranch,
    switchBranch,
  } = useBranch();
  const [open, setOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [pendingBranch, setPendingBranch] = useState<Branch | null>(null);
  const [isSwitching, setIsSwitching] = useState(false);
  const [highlightIndex, setHighlightIndex] = useState(0);
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const optionRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const filteredBranches = useMemo(
    () => accessibleBranches.filter((branch) => matchesBranchQuery(branch, searchQuery)),
    [accessibleBranches, searchQuery],
  );

  const closeMenu = useCallback(() => {
    setOpen(false);
    setSearchQuery("");
  }, []);

  useEffect(() => {
    if (!open) return;

    function handlePointerDown(event: MouseEvent) {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) {
        closeMenu();
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        closeMenu();
        triggerRef.current?.focus();
      }
    }

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open, closeMenu]);

  useEffect(() => {
    if (!open) return;
    setHighlightIndex(0);
    const timer = window.setTimeout(() => searchRef.current?.focus(), 0);
    return () => window.clearTimeout(timer);
  }, [open, searchQuery]);

  useEffect(() => {
    if (!open) return;
    if (highlightIndex >= filteredBranches.length) {
      setHighlightIndex(Math.max(0, filteredBranches.length - 1));
    }
  }, [filteredBranches.length, highlightIndex, open]);

  useEffect(() => {
    if (!open) return;
    optionRefs.current[highlightIndex]?.scrollIntoView({ block: "nearest" });
  }, [highlightIndex, open]);

  const commitBranchSwitch = useCallback(
    (target: Branch) => {
      if (hasActiveSaleCart()) {
        dispatchSaleClearCart();
      }
      switchBranch(target.id);
    },
    [switchBranch],
  );

  function handleBranchPick(branch: Branch) {
    if (!currentBranch) return;

    if (branch.id === currentBranch.id) {
      closeMenu();
      return;
    }

    closeMenu();
    setPendingBranch(branch);
  }

  async function handleConfirmSwitch() {
    if (!pendingBranch || isSwitching) return;

    setIsSwitching(true);
    const target = pendingBranch;

    await new Promise<void>((resolve) => {
      window.setTimeout(() => {
        commitBranchSwitch(target);
        resolve();
      }, 280);
    });

    setIsSwitching(false);
    setPendingBranch(null);
  }

  function handleCancelSwitch() {
    if (isSwitching) return;
    setPendingBranch(null);
  }

  function handleTriggerKeyDown(event: React.KeyboardEvent<HTMLButtonElement>) {
    if (
      event.key === "ArrowDown" ||
      event.key === "Enter" ||
      event.key === " "
    ) {
      if (!open) {
        event.preventDefault();
        setOpen(true);
      }
    }
  }

  function handlePopoverKeyDown(event: React.KeyboardEvent<HTMLDivElement>) {
    const count = filteredBranches.length;

    if (event.key === "ArrowDown" && count > 0) {
      event.preventDefault();
      setHighlightIndex((index) => (index + 1) % count);
      return;
    }
    if (event.key === "ArrowUp" && count > 0) {
      event.preventDefault();
      setHighlightIndex((index) => (index - 1 + count) % count);
      return;
    }
    if (event.key === "Home" && count > 0) {
      event.preventDefault();
      setHighlightIndex(0);
      return;
    }
    if (event.key === "End" && count > 0) {
      event.preventDefault();
      setHighlightIndex(count - 1);
      return;
    }
    if (event.key === "Enter" && count > 0) {
      const active = document.activeElement;
      if (active === searchRef.current) {
        event.preventDefault();
        const branch = filteredBranches[highlightIndex];
        if (branch) handleBranchPick(branch);
      }
    }
  }

  const triggerClassName = cn(
    ghostTriggerBase,
    open && "bg-muted",
  );

  if (!currentBranch) {
    return null;
  }

  if (!canSwitchBranch) {
    return (
      <div
        className={cn(ghostTriggerBase, "mr-1 cursor-default hover:bg-transparent dark:hover:bg-transparent")}
        title={branchTooltipLabel(currentBranch)}
      >
        <TriggerLabel branch={currentBranch} />
      </div>
    );
  }

  return (
    <>
      <div className="relative mr-1 shrink-0" ref={rootRef}>
        <button
          ref={triggerRef}
          type="button"
          onClick={() => setOpen((prev) => !prev)}
          onKeyDown={handleTriggerKeyDown}
          className={triggerClassName}
          aria-label={t("header.selectBranch")}
          aria-expanded={open}
          aria-haspopup="listbox"
          aria-controls={open ? listboxId : undefined}
          title={branchTooltipLabel(currentBranch)}
        >
          <TriggerLabel branch={currentBranch} showChevron chevronOpen={open} />
        </button>

        {open && (
          <div
            className="absolute right-0 z-50 mt-2 w-64 origin-top-right rounded-xl border border-border bg-popover p-1.5 shadow-md"
            onKeyDown={handlePopoverKeyDown}
          >
            <label htmlFor={searchId} className="sr-only">
              {t("header.findBranchPlaceholder")}
            </label>
            <input
              ref={searchRef}
              id={searchId}
              type="search"
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              onKeyDown={handlePopoverKeyDown}
              placeholder={t("header.findBranchPlaceholder")}
              autoComplete="off"
              className="mb-1.5 h-8 w-full rounded-lg border border-border bg-muted px-2.5 text-xs text-foreground placeholder:text-muted-foreground focus:border-ring focus:outline-none focus:ring-1 focus:ring-ring/30"
            />

            <p className="px-2.5 py-1.5 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
              {t("header.branchesSection")}
            </p>

            <div
              id={listboxId}
              role="listbox"
              aria-label={t("header.selectBranch")}
              className="max-h-64 space-y-0.5 overflow-y-auto"
            >
              {filteredBranches.length === 0 ? (
                <p className="px-2.5 py-3 text-center text-xs text-muted-foreground">
                  {t("header.noBranchesMatch")}
                </p>
              ) : (
                filteredBranches.map((branch, index) => {
                  const selected = branch.id === currentBranch.id;
                  const highlighted = index === highlightIndex;
                  return (
                    <button
                      key={branch.id}
                      ref={(node) => {
                        optionRefs.current[index] = node;
                      }}
                      type="button"
                      role="option"
                      aria-selected={selected}
                      id={`${listboxId}-option-${branch.id}`}
                      onMouseEnter={() => setHighlightIndex(index)}
                      onClick={() => handleBranchPick(branch)}
                      className={cn(
                        "flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left transition-colors",
                        selected
                          ? "bg-accent"
                          : "hover:bg-muted/70",
                        highlighted && !selected && "bg-muted/50",
                      )}
                    >
                      <span className="min-w-0 flex-1">
                        <span
                          className={cn(
                            "block truncate text-[13px] font-medium",
                            selected
                              ? "font-semibold text-accent-foreground"
                              : "text-foreground",
                          )}
                        >
                          {branch.name}
                        </span>
                        <span className="block truncate text-[11px] text-muted-foreground">
                          {branchRowSubtitle(branch)}
                        </span>
                      </span>
                      {selected ? (
                        <Check
                          className="size-4 shrink-0 text-primary"
                          strokeWidth={2.5}
                          aria-hidden
                        />
                      ) : (
                        <span className="shrink-0 font-mono text-[11px] text-muted-foreground">
                          {shortBranchCode(branch.code)}
                        </span>
                      )}
                    </button>
                  );
                })
              )}
            </div>
          </div>
        )}
      </div>

      {pendingBranch && currentBranch && (
        <BranchSwitchConfirmModal
          fromBranch={currentBranch}
          toBranch={pendingBranch}
          isConfirming={isSwitching}
          onCancel={handleCancelSwitch}
          onConfirm={() => {
            void handleConfirmSwitch();
          }}
        />
      )}
    </>
  );
}