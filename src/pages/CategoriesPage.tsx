import { useEffect, useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslation } from "react-i18next";
import { FolderTree, Plus } from "lucide-react";
import { z } from "zod";
import {
  CategoryTreeList,
  type CategoryTreeGroup,
} from "@/components/categories/CategoryTreeList";
import { Button } from "@/components/ui/button";
import { Form } from "@/components/ui/form";
import { ApiErrorAlert } from "@/components/forms/ApiErrorAlert";
import { FormTextField } from "@/components/forms/FormTextField";
import {
  EmptyState,
  ErrorState,
  PageHeader,
} from "@/components/shared/PageStates";
import { PosModal } from "@/components/shared/pos/PosModal";
import { DeleteConfirmModal } from "@/components/shared/pos/DeleteConfirmModal";
import { PosPageShell } from "@/components/shared/pos/PosPageShell";
import { PosPagination } from "@/components/shared/pos/PosPagination";
import { PosSearchBar } from "@/components/shared/pos/PosSearchBar";
import {
  PosToolbar,
  PosToolbarEnd,
  PosToolbarReset,
} from "@/components/shared/pos/PosToolbar";
import { TableSkeleton } from "@/components/shared/pos/TableSkeleton";
import { useAppliedSearch } from "@/hooks/useAppliedSearch";
import { useBranch } from "@/hooks/useBranch";
import { useUrlLimit, useUrlPage } from "@/hooks/useUrlQuery";
import {
  useCategoriesManage,
  useCreateCategory,
  useDeleteCategory,
  useUpdateCategory,
} from "@/hooks/useAdmin";
import { PAGE_SIZE, PAGE_SIZE_OPTIONS } from "@/lib/queryConfig";
import type { Category } from "@/types/api";

type EditTarget =
  | { kind: "top"; category: Category | null }
  | { kind: "sub"; category: Category; parentName: string };

const nameOnlySchema = (t: (key: string) => string) =>
  z.object({
    name: z
      .string()
      .min(1, t("pos.validation.nameRequired"))
      .max(128, t("pos.validation.max128")),
  });

type NameFormValues = z.infer<ReturnType<typeof nameOnlySchema>>;

export function CategoriesPage() {
  const { t } = useTranslation();
  const { canWriteCatalog, currentBranch } = useBranch();
  const {
    searchInput,
    setSearchInput,
    appliedSearch,
    submitSearch,
    resetSearch,
  } = useAppliedSearch();
  const [page, setPage] = useUrlPage();
  const [limit, setLimit] = useUrlLimit(
    PAGE_SIZE.products,
    PAGE_SIZE_OPTIONS.products,
  );
  const [expandedIds, setExpandedIds] = useState<Set<string>>(() => new Set());
  const [editTarget, setEditTarget] = useState<EditTarget | null>(null);
  const [deletingCategory, setDeletingCategory] = useState<Category | null>(
    null,
  );

  const topsQuery = useCategoriesManage({
    type: "TOP",
    page: 1,
    limit: 500,
  });
  const subsQuery = useCategoriesManage({
    type: "SUB",
    page: 1,
    limit: 500,
  });

  const create = useCreateCategory();
  const update = useUpdateCategory();
  const remove = useDeleteCategory();

  const branchLabel =
    currentBranch?.name ?? currentBranch?.code ?? "—";

  const subsByParent = useMemo(() => {
    const map = new Map<string, Category[]>();
    for (const sub of subsQuery.data?.items ?? []) {
      const parentId = sub.parentId ?? "";
      if (!parentId) continue;
      const list = map.get(parentId) ?? [];
      list.push(sub);
      map.set(parentId, list);
    }
    for (const list of map.values()) {
      list.sort((a, b) => a.name.localeCompare(b.name));
    }
    return map;
  }, [subsQuery.data?.items]);

  const parentNameById = useMemo(() => {
    const map = new Map<string, string>();
    for (const top of topsQuery.data?.items ?? []) {
      map.set(top.id, top.name);
    }
    return map;
  }, [topsQuery.data?.items]);

  const treeGroups = useMemo((): CategoryTreeGroup[] => {
    const tops = topsQuery.data?.items ?? [];
    const q = appliedSearch.trim().toLowerCase();
    if (!q) {
      return tops.map((top) => ({
        top,
        subs: subsByParent.get(top.id) ?? [],
      }));
    }

    const groups: CategoryTreeGroup[] = [];
    for (const top of tops) {
      const subs = subsByParent.get(top.id) ?? [];
      const topMatch = top.name.toLowerCase().includes(q);
      const matchingSubs = subs.filter((sub) =>
        sub.name.toLowerCase().includes(q),
      );
      if (topMatch || matchingSubs.length > 0) {
        groups.push({
          top,
          subs: topMatch ? subs : matchingSubs,
        });
      }
    }
    return groups;
  }, [appliedSearch, subsByParent, topsQuery.data?.items]);

  const searchExpandIds = useMemo(() => {
    const q = appliedSearch.trim();
    if (!q) return new Set<string>();
    return new Set(treeGroups.map((group) => group.top.id));
  }, [appliedSearch, treeGroups]);

  const effectiveExpanded = useMemo(() => {
    if (searchExpandIds.size > 0) {
      return new Set([...expandedIds, ...searchExpandIds]);
    }
    return expandedIds;
  }, [expandedIds, searchExpandIds]);

  useEffect(() => {
    if (!appliedSearch.trim()) return;
    setExpandedIds((prev) => new Set([...prev, ...searchExpandIds]));
  }, [appliedSearch, searchExpandIds]);

  const pagedGroups = useMemo(() => {
    const start = (page - 1) * limit;
    return treeGroups.slice(start, start + limit);
  }, [limit, page, treeGroups]);

  const totalTopCount = treeGroups.length;
  const totalPages = Math.max(1, Math.ceil(totalTopCount / limit));

  useEffect(() => {
    if (page > totalPages) {
      setPage(totalPages, { replace: true });
    }
  }, [page, setPage, totalPages]);

  const isLoading =
    (topsQuery.isLoading && !topsQuery.data) ||
    (subsQuery.isLoading && !subsQuery.data);
  const isError = topsQuery.isError || subsQuery.isError;

  function toggleExpand(topId: string) {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(topId)) next.delete(topId);
      else next.add(topId);
      return next;
    });
  }

  function openCreateTop() {
    setEditTarget({ kind: "top", category: null });
  }

  function openEditTop(category: Category) {
    setEditTarget({ kind: "top", category });
  }

  function openEditSub(category: Category) {
    const parentName =
      parentNameById.get(category.parentId ?? "") ??
      t("pos.categories.parent");
    setEditTarget({ kind: "sub", category, parentName });
  }

  function confirmDelete() {
    if (!deletingCategory) return;
    remove.mutate(deletingCategory.id, {
      onSuccess: () => setDeletingCategory(null),
    });
  }

  function handleCreateSub(parentId: string, name: string) {
    if (!canWriteCatalog) return;
    create.mutate(
      { name, type: "SUB", parentId },
      {
        onSuccess: () => {
          setExpandedIds((prev) => new Set(prev).add(parentId));
        },
      },
    );
  }

  return (
    <PosPageShell>
      <PageHeader
        title={t("pos.categories.title")}
        description={`${t("pos.categories.description")} ${t("pos.categories.branchScope", { branch: branchLabel })}`}
        action={
          canWriteCatalog ? (
            <Button onClick={openCreateTop}>
              <Plus className="size-4" />
              {t("pos.categories.addTop")}
            </Button>
          ) : undefined
        }
      />

      <PosToolbar>
        <PosSearchBar
          value={searchInput}
          onChange={setSearchInput}
          onSubmit={submitSearch}
          onClear={resetSearch}
          placeholder={t("pos.categories.searchPlaceholder")}
        />
        <PosToolbarEnd>
          <PosToolbarReset
            disabled={!searchInput && !appliedSearch}
            onClick={resetSearch}
          />
        </PosToolbarEnd>
      </PosToolbar>

      {isLoading && <TableSkeleton rows={5} cols={1} />}
      {isError && <ErrorState />}
      {!isLoading && treeGroups.length === 0 && (
        <EmptyState message={t("pos.categories.empty")} />
      )}

      {!isLoading && pagedGroups.length > 0 && (
        <CategoryTreeList
          groups={pagedGroups}
          expandedIds={effectiveExpanded}
          canWriteCatalog={canWriteCatalog}
          onToggleExpand={toggleExpand}
          onEditTop={openEditTop}
          onEditSub={openEditSub}
          onDelete={setDeletingCategory}
          onCreateSub={handleCreateSub}
          isCreatingSub={create.isPending}
          searchQuery={appliedSearch}
        />
      )}

      {!isLoading && totalTopCount > 0 && (
        <PosPagination
          page={page}
          totalPages={totalPages}
          total={totalTopCount}
          limit={limit}
          pageSizeOptions={PAGE_SIZE_OPTIONS.products}
          onPageChange={setPage}
          onPageSizeChange={setLimit}
        />
      )}

      {editTarget && canWriteCatalog && (
        <CategoryNameModal
          target={editTarget}
          isPending={create.isPending || update.isPending}
          error={create.error || update.error}
          onClose={() => setEditTarget(null)}
          onSubmit={(name) => {
            if (editTarget.kind === "top") {
              if (editTarget.category) {
                update.mutate(
                  { id: editTarget.category.id, input: { name } },
                  { onSuccess: () => setEditTarget(null) },
                );
              } else {
                create.mutate(
                  { name, type: "TOP", parentId: null },
                  { onSuccess: () => setEditTarget(null) },
                );
              }
              return;
            }
            update.mutate(
              { id: editTarget.category.id, input: { name } },
              { onSuccess: () => setEditTarget(null) },
            );
          }}
        />
      )}

      {deletingCategory && canWriteCatalog && (
        <DeleteConfirmModal
          title={t("pos.categories.deleteTitle")}
          message={t("pos.categories.deleteConfirm", {
            name: deletingCategory.name,
          })}
          confirmLabel={t("pos.common.delete")}
          cancelLabel={t("pos.common.cancel")}
          closeLabel={t("pos.common.close")}
          isPending={remove.isPending}
          error={remove.error}
          onClose={() => {
            remove.reset();
            setDeletingCategory(null);
          }}
          onConfirm={confirmDelete}
        />
      )}
    </PosPageShell>
  );
}

function CategoryNameModal({
  target,
  isPending,
  error,
  onClose,
  onSubmit,
}: {
  target: EditTarget;
  isPending: boolean;
  error: unknown;
  onClose: () => void;
  onSubmit: (name: string) => void;
}) {
  const { t } = useTranslation();
  const schema = useMemo(() => nameOnlySchema(t), [t]);
  const isTop = target.kind === "top";
  const isEditing = isTop ? Boolean(target.category) : true;

  const form = useForm<NameFormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: isTop ? (target.category?.name ?? "") : target.category.name,
    },
  });

  const title = isTop
    ? isEditing
      ? t("pos.categories.editTopTitle")
      : t("pos.categories.addTopTitle")
    : t("pos.categories.editSubTitle");

  return (
    <PosModal
      title={title}
      onClose={onClose}
      closeLabel={t("pos.common.close")}
    >
      <Form {...form}>
        <form
          className="space-y-4"
          onSubmit={form.handleSubmit((values) =>
            onSubmit(values.name.trim()),
          )}
        >
          <div className="flex items-start gap-3 rounded-xl border border-border/60 bg-muted/15 px-3.5 py-3">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <FolderTree className="size-4" strokeWidth={1.75} />
            </span>
            <p className="text-sm text-muted-foreground">
              {isTop
                ? t("pos.categories.topFormHint")
                : t("pos.categories.subFormHint", {
                    parent: target.kind === "sub" ? target.parentName : "",
                  })}
            </p>
          </div>

          {!isTop && target.kind === "sub" && (
            <div className="rounded-lg border border-border/60 bg-muted/25 px-3 py-2 text-sm">
              <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                {t("pos.categories.parent")}
              </span>
              <p className="mt-1 font-medium text-foreground">
                {target.parentName}
              </p>
            </div>
          )}

          <FormTextField
            control={form.control}
            name="name"
            label={t("pos.categories.name")}
          />

          <ApiErrorAlert error={error} />

          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={isPending}
            >
              {t("pos.common.cancel")}
            </Button>
            <Button type="submit" disabled={isPending}>
              {isPending ? t("pos.common.loading") : t("pos.common.save")}
            </Button>
          </div>
        </form>
      </Form>
    </PosModal>
  );
}