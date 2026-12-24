import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  ChevronRight,
  Folder,
  FolderOpen,
  GitBranch,
  Pencil,
  Plus,
  Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { Category } from "@/types/api";
import { cn } from "@/lib/utils";

export type CategoryTreeGroup = {
  top: Category;
  subs: Category[];
};

interface CategoryTreeListProps {
  groups: CategoryTreeGroup[];
  expandedIds: Set<string>;
  canWriteCatalog: boolean;
  onToggleExpand: (topId: string) => void;
  onEditTop: (category: Category) => void;
  onEditSub: (category: Category) => void;
  onDelete: (category: Category) => void;
  onCreateSub: (parentId: string, name: string) => void;
  isCreatingSub?: boolean;
  searchQuery?: string;
}

function highlightMatch(text: string, query: string) {
  if (!query.trim()) return text;
  const q = query.trim().toLowerCase();
  const lower = text.toLowerCase();
  const index = lower.indexOf(q);
  if (index < 0) return text;
  return (
    <>
      {text.slice(0, index)}
      <mark className="rounded bg-primary/15 px-0.5 text-foreground">
        {text.slice(index, index + q.length)}
      </mark>
      {text.slice(index + q.length)}
    </>
  );
}

export function CategoryTreeList({
  groups,
  expandedIds,
  canWriteCatalog,
  onToggleExpand,
  onEditTop,
  onEditSub,
  onDelete,
  onCreateSub,
  isCreatingSub,
  searchQuery = "",
}: CategoryTreeListProps) {
  const { t } = useTranslation();
  const [draftByParent, setDraftByParent] = useState<Record<string, string>>({});

  const totalSubs = useMemo(
    () => groups.reduce((sum, group) => sum + group.subs.length, 0),
    [groups],
  );

  function submitInlineSub(parentId: string) {
    const name = draftByParent[parentId]?.trim();
    if (!name) return;
    onCreateSub(parentId, name);
    setDraftByParent((prev) => ({ ...prev, [parentId]: "" }));
  }

  return (
    <div className="space-y-3">
      <p className="text-sm text-muted-foreground">
        {t("pos.categories.treeSummary", {
          tops: groups.length,
          subs: totalSubs,
        })}
      </p>

      {groups.map(({ top, subs }) => {
        const expanded = expandedIds.has(top.id);
        const draft = draftByParent[top.id] ?? "";

        return (
          <article
            key={top.id}
            className={cn(
              "overflow-hidden rounded-xl border border-border/70 bg-card shadow-card transition-shadow",
              expanded && "ring-1 ring-primary/10",
            )}
          >
            <div className="flex items-center gap-2 p-3 sm:gap-3 sm:p-4">
              <button
                type="button"
                aria-expanded={expanded}
                aria-label={
                  expanded
                    ? t("pos.categories.collapseGroup", { name: top.name })
                    : t("pos.categories.expandGroup", { name: top.name })
                }
                onClick={() => onToggleExpand(top.id)}
                className="flex size-9 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
              >
                <ChevronRight
                  className={cn(
                    "size-5 transition-transform duration-200",
                    expanded && "rotate-90",
                  )}
                />
              </button>

              <div
                className={cn(
                  "flex size-10 shrink-0 items-center justify-center rounded-xl",
                  expanded
                    ? "bg-primary/15 text-primary"
                    : "bg-muted/60 text-muted-foreground",
                )}
              >
                {expanded ? (
                  <FolderOpen className="size-5" strokeWidth={1.75} />
                ) : (
                  <Folder className="size-5" strokeWidth={1.75} />
                )}
              </div>

              <button
                type="button"
                onClick={() => onToggleExpand(top.id)}
                className="min-w-0 flex-1 text-left"
              >
                <h3 className="truncate text-sm font-semibold text-foreground">
                  {highlightMatch(top.name, searchQuery)}
                </h3>
                <p className="mt-0.5 text-sm text-muted-foreground">
                  {t("pos.categories.subcategoryCount", { count: subs.length })}
                </p>
              </button>

              {canWriteCatalog && (
                <div className="flex shrink-0 items-center gap-1">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className="hidden sm:inline-flex"
                    onClick={() => {
                      if (!expanded) onToggleExpand(top.id);
                    }}
                  >
                    <Plus className="size-3.5" />
                    {t("pos.categories.addSubShort")}
                  </Button>
                  <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    className="size-8"
                    aria-label={t("pos.common.edit")}
                    onClick={() => onEditTop(top)}
                  >
                    <Pencil className="size-4" />
                  </Button>
                  <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    className="size-8 text-destructive hover:bg-destructive/10 hover:text-destructive"
                    aria-label={t("pos.common.delete")}
                    onClick={() => onDelete(top)}
                  >
                    <Trash2 className="size-4" />
                  </Button>
                </div>
              )}
            </div>

            {expanded && (
              <div className="border-t border-border/60 bg-gradient-to-b from-muted/20 to-muted/5 px-3 pb-4 pt-2 sm:px-5">
                {subs.length === 0 ? (
                  <p className="py-3 pl-9 text-sm text-muted-foreground">
                    {t("pos.categories.noSubcategories")}
                  </p>
                ) : (
                  <ul className="space-y-0.5" role="list">
                    {subs.map((sub) => (
                      <li
                        key={sub.id}
                        className="group flex items-center gap-2 rounded-lg py-2 pl-2 pr-1 transition-colors hover:bg-background/90 sm:pl-3"
                      >
                        <span
                          className="flex size-8 shrink-0 items-center justify-center text-muted-foreground/70"
                          aria-hidden
                        >
                          <GitBranch className="size-4 rotate-90" />
                        </span>
                        <span className="min-w-0 flex-1 truncate text-sm text-foreground">
                          {highlightMatch(sub.name, searchQuery)}
                        </span>
                        {canWriteCatalog && (
                          <div className="flex shrink-0 gap-0.5 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100">
                            <Button
                              type="button"
                              size="icon"
                              variant="ghost"
                              className="size-8"
                              aria-label={t("pos.common.edit")}
                              onClick={() => onEditSub(sub)}
                            >
                              <Pencil className="size-3.5" />
                            </Button>
                            <Button
                              type="button"
                              size="icon"
                              variant="ghost"
                              className="size-8 text-destructive hover:bg-destructive/10 hover:text-destructive"
                              aria-label={t("pos.common.delete")}
                              onClick={() => onDelete(sub)}
                            >
                              <Trash2 className="size-3.5" />
                            </Button>
                          </div>
                        )}
                      </li>
                    ))}
                  </ul>
                )}

                {canWriteCatalog && (
                  <div className="mt-3 border-t border-dashed border-border/70 pt-3 pl-2 sm:pl-3">
                    <p className="mb-2 text-sm font-medium text-muted-foreground sm:pl-9">
                      {t("pos.categories.addSubInlineLabel")}
                    </p>
                    <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:pl-9">
                      <Input
                        value={draft}
                        onChange={(event) =>
                          setDraftByParent((prev) => ({
                            ...prev,
                            [top.id]: event.target.value,
                          }))
                        }
                        placeholder={t("pos.categories.subcategoryPlaceholder")}
                        className="h-10 bg-background"
                        onKeyDown={(event) => {
                          if (event.key === "Enter") {
                            event.preventDefault();
                            submitInlineSub(top.id);
                          }
                        }}
                      />
                      <Button
                        type="button"
                        className="shrink-0 sm:w-auto"
                        disabled={!draft.trim() || isCreatingSub}
                        onClick={() => submitInlineSub(top.id)}
                      >
                        <Plus className="size-4" />
                        {t("pos.categories.addSubShort")}
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </article>
        );
      })}
    </div>
  );
}