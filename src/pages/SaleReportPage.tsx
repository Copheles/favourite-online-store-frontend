import { Fragment, useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  ArrowDown,
  ArrowUp,
  Calendar as CalendarIcon,
  ChevronDown,
  ChevronRight,
  Coins,
  Package,
  TrendingUp,
  Wallet,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { Calendar } from "@/components/ui/calendar";
import { PosModal } from "@/components/shared/pos/PosModal";
import {
  EmptyState,
  ErrorState,
  PageHeader,
} from "@/components/shared/PageStates";
import {
  PosDataTable,
  PosTable,
  PosTableBody,
  PosTableCell,
  PosTableHead,
  PosTableHeaderCell,
  PosTableRow,
} from "@/components/shared/pos/PosDataTable";
import { PosPageShell } from "@/components/shared/pos/PosPageShell";
import {
  PosRecordCard,
  PosRecordCardList,
} from "@/components/shared/pos/PosRecordCard";
import { PosPagination } from "@/components/shared/pos/PosPagination";
import { PosSearchBar } from "@/components/shared/pos/PosSearchBar";
import { PosFilterTabs } from "@/components/shared/pos/PosFilterTabs";
import { StatCard } from "@/components/shared/pos/StatCard";
import {
  PosToolbar,
  PosToolbarEnd,
  PosToolbarReset,
  posFilterControlClassName,
} from "@/components/shared/pos/PosToolbar";
import { TableSkeleton } from "@/components/shared/pos/TableSkeleton";
import { useAppliedSearch } from "@/hooks/useAppliedSearch";
import { useCategories } from "@/hooks/useAdmin";
import {
  useUrlEnumParam,
  useUrlLimit,
  useUrlPage,
  useUrlQueryUpdater,
  useUrlStringParam,
} from "@/hooks/useUrlQuery";
import { useSalesReport } from "@/hooks/useReports";
import {
  formatISODateDisplay,
  formatMoney,
  parseISODate,
  toISODateString,
} from "@/lib/format";
import { PAGE_SIZE, PAGE_SIZE_OPTIONS } from "@/lib/queryConfig";
import { resetUrlPage, writeUrlString } from "@/lib/urlQuery";
import {
  resolveSaleReportPeriodRange,
  SALE_REPORT_PERIODS,
  SALE_REPORT_VIEWS,
  type SaleReportPeriod,
  type SaleReportSortBy,
  type SaleReportView,
} from "@/lib/saleReportPeriod";
import type { SalesReportItem } from "@/types/api";
import { cn } from "@/lib/utils";

function CustomDateRangeModal({
  from,
  to,
  error,
  disabled,
  onFromChange,
  onToChange,
  onClose,
  onApply,
}: {
  from: string;
  to: string;
  error: string | null;
  disabled: boolean;
  onFromChange: (value: string) => void;
  onToChange: (value: string) => void;
  onClose: () => void;
  onApply: () => void;
}) {
  const { t } = useTranslation();
  const [openCalendar, setOpenCalendar] = useState<"from" | "to" | null>(null);
  const calendarRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (openCalendar) {
      calendarRef.current?.scrollIntoView({ block: "nearest" });
    }
  }, [openCalendar]);

  const selected = parseISODate(openCalendar === "to" ? to : from);

  return (
    <PosModal
      title={t("pos.reports.customDateRange")}
      description={t("pos.reports.customDateRangeHint")}
      onClose={onClose}
      className={openCalendar ? "sm:max-w-3xl" : "sm:max-w-md"}
    >
      <div
        className={cn(
          openCalendar &&
            "sm:grid sm:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] sm:gap-x-4",
        )}
      >
      <div
        className={cn(
          "grid min-w-0 grid-cols-1 gap-3",
          openCalendar
            ? "sm:col-start-1 sm:row-start-1 sm:content-start"
            : "sm:grid-cols-2",
        )}
      >
        {(["from", "to"] as const).map((field) => {
          const value = field === "from" ? from : to;
          return (
            <div key={field} className="min-w-0">
              <label
                htmlFor={"sale-report-custom-" + field}
                className="mb-1 block text-xs font-medium text-muted-foreground"
              >
                {t("pos.reports." + field)}
              </label>
              <button
                id={"sale-report-custom-" + field}
                type="button"
                aria-expanded={openCalendar === field}
                aria-controls={
                  openCalendar === field ? "sale-report-custom-calendar" : undefined
                }
                onClick={() =>
                  setOpenCalendar((current) => (current === field ? null : field))
                }
                className={cn(
                  "relative flex h-10 w-full min-w-0 items-center rounded-lg border border-input bg-background py-2 pl-3 pr-9 text-left text-sm leading-normal shadow-xs transition-all hover:border-ring/40 focus-visible:border-ring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/20",
                  openCalendar === field && "border-ring",
                )}
              >
                <span
                  className={cn(
                    "min-w-0 flex-1 truncate",
                    !value && "text-muted-foreground/80",
                  )}
                >
                  {value ? formatISODateDisplay(value) : "Select date"}
                </span>
                <CalendarIcon className="pointer-events-none absolute right-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              </button>
            </div>
          );
        })}
      </div>

      {openCalendar ? (
        <div
          ref={calendarRef}
          id="sale-report-custom-calendar"
          className="relative mt-4 flex min-w-0 justify-center rounded-xl border border-border bg-popover text-popover-foreground sm:col-start-2 sm:row-span-2 sm:row-start-1 sm:mt-0"
        >
          <Calendar
            key={openCalendar}
            mode="single"
            selected={selected}
            defaultMonth={selected}
            aria-label={t("pos.reports." + openCalendar)}
            className="relative w-full min-w-0"
            classNames={{
              months: "relative flex w-full flex-col gap-4",
              month: "relative flex w-full flex-col gap-4",
              month_caption: "relative flex items-center justify-center pt-1",
              caption_label: "text-sm font-semibold text-foreground",
              nav: "absolute inset-x-0 top-0 z-10 flex h-8 items-center gap-1",
              month_grid: "w-full table-fixed border-collapse",
              weekdays: "grid w-full grid-cols-7",
              weekday:
                "min-w-0 rounded-md text-center text-[0.75rem] font-medium text-muted-foreground",
              week: "mt-2 grid w-full grid-cols-7",
              day: "relative flex h-9 min-w-0 items-center justify-center p-0 text-center text-sm focus-within:relative focus-within:z-20 [&:has([aria-selected])]:bg-accent/60 [&:has([aria-selected])]:rounded-md",
            }}
            onSelect={(date) => {
              const value = date ? toISODateString(date) : "";
              if (openCalendar === "from") onFromChange(value);
              else onToChange(value);
              const field = openCalendar;
              setOpenCalendar(null);
              document.getElementById("sale-report-custom-" + field)?.focus({
                preventScroll: true,
              });
            }}
          />
        </div>
      ) : null}

      <div className={cn(
          "bg-card pt-1",
          openCalendar
            ? "sticky bottom-0 z-10 mt-4 sm:static sm:col-start-1 sm:row-start-2 sm:self-end"
            : "mt-6",
        )}>
        {error ? (
          <p className="mb-3 text-xs font-medium text-destructive" role="alert">
            {error}
          </p>
        ) : null}
        <div className="flex justify-end gap-2">
          <Button type="button" variant="outline" onClick={onClose}>
            {t("pos.common.cancel")}
          </Button>
          <Button
            type="button"
            className="font-semibold"
            disabled={disabled}
            onClick={onApply}
          >
            {t("pos.reports.apply")}
          </Button>
        </div>
      </div>
      </div>
    </PosModal>
  );
}

function formatReportUnitPrice(
  row: { unitPrice: number | null; discount: number | null },
  formatMoneyFn: (value: number) => string,
  t: (key: string, options?: Record<string, string>) => string,
): string {
  if (row.unitPrice == null) {
    return "—";
  }
  const discount = row.discount ?? 0;
  if (discount > 0) {
    return t("pos.reports.unitPriceWithDiscount", {
      price: formatMoneyFn(row.unitPrice),
      discount: formatMoneyFn(discount),
    });
  }
  return formatMoneyFn(row.unitPrice);
}

function isSaleReportSortField(value: string): value is SaleReportSortBy {
  return (
    value === "netAmount" ||
    value === "soldQty" ||
    value === "grossAmount" ||
    value === "totalCost" ||
    value === "estimatedProfit" ||
    value === "productName" ||
    value === "categoryName"
  );
}

function SortableHeader({
  label,
  active,
  order,
  align = "left",
  onClick,
}: {
  label: string;
  active: boolean;
  order: "asc" | "desc";
  align?: "left" | "right";
  onClick: () => void;
}) {
  const Icon = order === "asc" ? ArrowUp : ArrowDown;
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "inline-flex items-center gap-1 font-semibold transition-colors hover:text-foreground",
        align === "right" && "w-full justify-end",
        active ? "text-foreground" : "text-muted-foreground",
      )}
    >
      <span>{label}</span>
      {active ? <Icon className="size-3.5" /> : null}
    </button>
  );
}

export function SaleReportPage() {
  const { t } = useTranslation();
  const defaultPeriod: SaleReportPeriod = "today";
  const defaultRange = resolveSaleReportPeriodRange(defaultPeriod);

  const [page, setPage] = useUrlPage();
  const [limit, setLimit] = useUrlLimit(
    PAGE_SIZE.default,
    PAGE_SIZE_OPTIONS.reports,
  );
  const [period] = useUrlEnumParam<SaleReportPeriod>(
    "period",
    defaultPeriod,
    SALE_REPORT_PERIODS,
  );
  const [view, setView] = useUrlEnumParam<SaleReportView>(
    "view",
    "product",
    SALE_REPORT_VIEWS,
  );
  const [fromDate] = useUrlStringParam(
    "from",
    defaultRange.fromDate,
  );
  const [toDate] = useUrlStringParam(
    "to",
    defaultRange.toDate,
  );
  const [sortBy] = useUrlStringParam("sortBy", "netAmount");
  const [sortOrder, setSortOrder] = useUrlEnumParam<"asc" | "desc">(
    "sortOrder",
    "desc",
    ["asc", "desc"] as const,
  );
  const [topCategoryId] = useUrlStringParam("top");
  const [subCategoryId, setSubCategoryId] = useUrlStringParam("sub");
  const updateUrl = useUrlQueryUpdater();
  const {
    searchInput,
    setSearchInput,
    appliedSearch,
    submitSearch,
    resetSearch,
  } = useAppliedSearch();

  const [customFrom, setCustomFrom] = useState(fromDate);
  const [customTo, setCustomTo] = useState(toDate);
  const [customError, setCustomError] = useState<string | null>(null);
  const [customModalOpen, setCustomModalOpen] = useState(false);
  const [expandedTopIds, setExpandedTopIds] = useState<Set<string>>(
    () => new Set(),
  );

  const topCategoriesQuery = useCategories("TOP");
  const subCategoriesQuery = useCategories("SUB");

  const topCategoryOptions = useMemo(
    () => topCategoriesQuery.data?.items ?? [],
    [topCategoriesQuery.data?.items],
  );

  const subCategoryOptions = useMemo(() => {
    const items = subCategoriesQuery.data?.items ?? [];
    if (!topCategoryId) return [];
    return items.filter((category) => category.parentId === topCategoryId);
  }, [subCategoriesQuery.data?.items, topCategoryId]);

  useEffect(() => {
    if (!topCategoryId && subCategoryId) {
      setSubCategoryId("", { resetPage: false });
      return;
    }
    if (
      subCategoryId &&
      !subCategoryOptions.some((category) => category.id === subCategoryId)
    ) {
      setSubCategoryId("", { resetPage: false });
    }
  }, [topCategoryId, subCategoryId, subCategoryOptions, setSubCategoryId]);

  useEffect(() => {
    if (period === "custom") {
      // While the custom date modal is open, keep the user's in-progress picks.
      if (!customModalOpen) {
        setCustomFrom(fromDate);
        setCustomTo(toDate);
        setCustomError(null);
      }
      return;
    }
    const range = resolveSaleReportPeriodRange(period);
    if (fromDate !== range.fromDate || toDate !== range.toDate) {
      updateUrl((params) => {
        writeUrlString(params, "from", range.fromDate);
        writeUrlString(params, "to", range.toDate);
      }, { resetPage: false });
    }
  }, [period, fromDate, toDate, updateUrl, customModalOpen]);

  useEffect(() => {
    if (topCategoryId) {
      setExpandedTopIds(new Set([topCategoryId]));
    }
  }, [topCategoryId]);

  const activeSortBy: SaleReportSortBy = isSaleReportSortField(sortBy)
    ? sortBy
    : "netAmount";

  const query = useSalesReport({
    fromDate,
    toDate,
    page,
    limit,
    groupBy: view === "category" ? "top_category" : "product_price",
    topCategoryId: topCategoryId || undefined,
    subCategoryId: subCategoryId || undefined,
    search: appliedSearch || undefined,
    sortBy: activeSortBy,
    sortOrder,
  });

  const rawRows = query.data?.items ?? [];
  const rowsMatchView =
    rawRows.length === 0 ||
    rawRows.every((row) =>
      view === "category"
        ? Array.isArray(row.children)
        : !Array.isArray(row.children),
    );
  const rows = rowsMatchView ? rawRows : [];
  const summary = query.data?.summary;
  const totalPages = query.data?.meta.totalPages ?? 1;
  const isUpdating = query.isFetching && !!query.data;
  const showInitialSkeleton =
    (query.isLoading && !query.data) || (!rowsMatchView && query.isFetching);

  const hasCustomRangeChanged =
    period === "custom" &&
    (fromDate !== defaultRange.fromDate || toDate !== defaultRange.toDate);
  const hasActiveFilters = Boolean(
    period !== defaultPeriod ||
      view !== "product" ||
      searchInput ||
      appliedSearch ||
      topCategoryId ||
      subCategoryId ||
      activeSortBy !== "netAmount" ||
      sortOrder !== "desc" ||
      hasCustomRangeChanged,
  );

  function toggleSort(nextSortBy: SaleReportSortBy) {
    if (activeSortBy === nextSortBy) {
      setSortOrder(sortOrder === "asc" ? "desc" : "asc");
      return;
    }
    updateUrl((params) => {
      writeUrlString(params, "sortBy", nextSortBy, "netAmount");
      writeUrlString(params, "sortOrder", "desc", "desc");
      resetUrlPage(params);
    }, { resetPage: false });
  }

  function openCustomModal() {
    setCustomFrom(fromDate);
    setCustomTo(toDate);
    setCustomError(null);
    setCustomModalOpen(true);
  }

  function closeCustomModal() {
    // Cancel / close keeps the currently applied period and dates.
    setCustomModalOpen(false);
    setCustomFrom(fromDate);
    setCustomTo(toDate);
    setCustomError(null);
  }

  function applyCustomRange() {
    if (!customFrom || !customTo) {
      setCustomError(t("pos.reports.customDatesRequired"));
      return;
    }
    if (customTo < customFrom) {
      setCustomError(t("pos.reports.invalidCustomRange"));
      return;
    }
    setCustomError(null);
    updateUrl((params) => {
      writeUrlString(params, "period", "custom", defaultPeriod);
      writeUrlString(params, "from", customFrom);
      writeUrlString(params, "to", customTo);
      resetUrlPage(params);
    }, { resetPage: false });
    setCustomModalOpen(false);
  }

  function resetFilters() {
    const range = resolveSaleReportPeriodRange(defaultPeriod);
    setSearchInput("");
    setCustomError(null);
    setCustomModalOpen(false);
    setExpandedTopIds(new Set());
    updateUrl((params) => {
      params.delete("q");
      params.delete("top");
      params.delete("sub");
      params.delete("view");
      params.delete("sortBy");
      params.delete("sortOrder");
      writeUrlString(params, "period", defaultPeriod, defaultPeriod);
      writeUrlString(params, "from", range.fromDate);
      writeUrlString(params, "to", range.toDate);
      resetUrlPage(params);
    }, { resetPage: false });
  }

  function toggleExpanded(topId: string) {
    setExpandedTopIds((prev) => {
      const next = new Set(prev);
      if (next.has(topId)) next.delete(topId);
      else next.add(topId);
      return next;
    });
  }

  const showingLabel =
    fromDate === toDate
      ? t("pos.reports.showingRangeSingle", {
          date: formatISODateDisplay(fromDate),
        })
      : t("pos.reports.showingRange", {
          from: formatISODateDisplay(fromDate),
          to: formatISODateDisplay(toDate),
        });

  return (
    <PosPageShell>
      <PageHeader
        title={t("pos.modules.saleReport")}
        description={t("pos.reports.saleDescription")}
      />

      <PosToolbar className="flex-col items-stretch gap-2">
        <div className="flex w-full flex-wrap items-end gap-2.5">
          <div className="min-w-0 flex-1 sm:w-44 sm:flex-none">
            <label className="mb-1 block text-xs font-medium text-muted-foreground">
              {t("pos.reports.period")}
            </label>
            <Select
              aria-label={t("pos.reports.period")}
              value={period}
              className={cn("h-10 w-full", posFilterControlClassName)}
              disabled={isUpdating}
              onChange={(event) => {
                const next = event.target.value as SaleReportPeriod;
                if (next === "custom") {
                  // Do not switch the applied period until the modal's Apply.
                  openCustomModal();
                  return;
                }
                const range = resolveSaleReportPeriodRange(next);
                updateUrl((params) => {
                  writeUrlString(params, "period", next, defaultPeriod);
                  writeUrlString(params, "from", range.fromDate);
                  writeUrlString(params, "to", range.toDate);
                  resetUrlPage(params);
                }, { resetPage: false });
              }}
            >
              {SALE_REPORT_PERIODS.map((option) => (
                <option key={option} value={option}>
                  {t("pos.reports.periods." + option)}
                </option>
              ))}
            </Select>
          </div>

          <div className="min-w-0 flex-1 sm:w-48 sm:flex-none">
            <label
              htmlFor="sale-report-top-category"
              className="mb-1 block text-xs font-medium text-muted-foreground"
            >
              {t("pos.settings.topCategory")}
            </label>
            <Select
              id="sale-report-top-category"
              aria-label={t("pos.settings.topCategory")}
              value={topCategoryId}
              className={cn("h-10 w-full", posFilterControlClassName)}
              disabled={isUpdating}
              onChange={(event) => {
                updateUrl((params) => {
                  writeUrlString(params, "top", event.target.value);
                  params.delete("sub");
                  resetUrlPage(params);
                });
              }}
            >
              <option value="">{t("pos.sale.allCategories")}</option>
              {topCategoryOptions.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </Select>
          </div>

          <div className="min-w-0 flex-1 sm:w-52 sm:flex-none">
            <label
              htmlFor="sale-report-sub-category"
              className="mb-1 block text-xs font-medium text-muted-foreground"
            >
              {t("pos.settings.subCategory")}
            </label>
            <Select
              id="sale-report-sub-category"
              aria-label={t("pos.settings.subCategory")}
              value={topCategoryId ? subCategoryId : ""}
              className={cn("h-10 w-full", posFilterControlClassName)}
              disabled={!topCategoryId || isUpdating}
              onChange={(event) => setSubCategoryId(event.target.value)}
            >
              <option value="">
                {topCategoryId
                  ? t("pos.sale.allSubCategories")
                  : t("pos.stock.selectTopCategoryFirst")}
              </option>
              {subCategoryOptions.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </Select>
          </div>

          <div className="min-w-0 flex-1 sm:w-auto">
            <label className="mb-1 block text-xs font-medium text-muted-foreground">
              {t("pos.reports.searchProduct")}
            </label>
            <PosSearchBar
              value={searchInput}
              onChange={setSearchInput}
              onSubmit={submitSearch}
              onClear={resetSearch}
              placeholder={t("pos.reports.searchPlaceholder")}
              className="sm:max-w-xl"
            />
          </div>

          <PosToolbarEnd className="pb-0">
            <PosToolbarReset
              disabled={!hasActiveFilters || isUpdating}
              onClick={resetFilters}
            />
          </PosToolbarEnd>
        </div>

        {period === "custom" ? (
          <p className="text-xs text-muted-foreground">
            <button
              type="button"
              onClick={openCustomModal}
              className="rounded-sm underline-offset-2 hover:text-foreground hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/30"
              title={t("pos.reports.changeCustomDates")}
            >
              {showingLabel}
            </button>
            <span className="mx-1.5">·</span>
            <button
              type="button"
              onClick={openCustomModal}
              className="rounded-sm font-medium text-primary underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/30"
            >
              {t("pos.reports.changeCustomDates")}
            </button>
          </p>
        ) : (
          <p className="text-xs text-muted-foreground">{showingLabel}</p>
        )}
      </PosToolbar>

      {summary && (
        <div
          className={cn(
            "mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4",
            isUpdating && "opacity-60",
          )}
        >
          <StatCard
            icon={Package}
            label={t("pos.reports.soldQty")}
            value={summary.soldQty}
          />
          <StatCard
            icon={Wallet}
            label={t("pos.reports.salesTotal")}
            value={formatMoney(summary.salesTotal)}
          />
          <StatCard
            icon={Coins}
            label={t("pos.reports.costTotal")}
            value={formatMoney(summary.costTotal)}
          />
          <StatCard
            icon={TrendingUp}
            label={t("pos.reports.profitTotal")}
            value={formatMoney(summary.profitTotal)}
            accent
          />
        </div>
      )}

      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-3">
          <PosFilterTabs
            value={view}
            options={SALE_REPORT_VIEWS}
            onChange={setView}
            getLabel={(value) => t("pos.reports.views." + value)}
          />
          {view === "category" ? (
            <p className="text-xs text-muted-foreground">
              {t("pos.reports.expandHint")}
            </p>
          ) : null}
        </div>
        <p className="text-xs text-muted-foreground">
          {t("pos.reports.sortedByNet", {
            field: t(
              activeSortBy === "soldQty"
                ? "pos.reports.soldQty"
                : activeSortBy === "grossAmount"
                  ? "pos.reports.gross"
                  : activeSortBy === "totalCost"
                    ? "pos.reports.totalCost"
                    : activeSortBy === "estimatedProfit"
                      ? "pos.reports.profit"
                      : activeSortBy === "productName"
                        ? "pos.reports.product"
                        : activeSortBy === "categoryName"
                          ? "pos.reports.category"
                          : "pos.reports.net",
            ),
            order:
              sortOrder === "asc"
                ? t("pos.reports.sortAsc")
                : t("pos.reports.sortDesc"),
          })}
        </p>
      </div>

      {isUpdating ? (
        <p className="mb-3 text-xs font-medium text-muted-foreground">
          {t("pos.reports.updating")}
        </p>
      ) : null}

      {showInitialSkeleton && <TableSkeleton rows={8} cols={5} />}
      {query.isError && <ErrorState />}
      {!showInitialSkeleton && !query.isLoading && rows.length === 0 && (
        <EmptyState message={t("pos.reports.empty")} />
      )}

      {!showInitialSkeleton && rows.length > 0 && view === "product" && (
        <ProductReportResults
          rows={rows}
          page={page}
          limit={limit}
          sortBy={activeSortBy}
          sortOrder={sortOrder}
          onSort={toggleSort}
          isUpdating={isUpdating}
          t={t}
        />
      )}

      {!showInitialSkeleton && rows.length > 0 && view === "category" && (
        <CategoryReportResults
          rows={rows}
          page={page}
          limit={limit}
          sortBy={activeSortBy}
          sortOrder={sortOrder}
          onSort={toggleSort}
          expandedTopIds={expandedTopIds}
          onToggleExpanded={toggleExpanded}
          isUpdating={isUpdating}
          t={t}
        />
      )}

      <PosPagination
        page={page}
        totalPages={totalPages}
        total={query.data?.meta.total}
        limit={limit}
        pageSizeOptions={PAGE_SIZE_OPTIONS.reports}
        onPageChange={setPage}
        onPageSizeChange={setLimit}
      />
      {customModalOpen ? (
        <CustomDateRangeModal
          from={customFrom}
          to={customTo}
          error={customError}
          disabled={isUpdating}
          onFromChange={(value) => {
            setCustomFrom(value);
            setCustomError(null);
          }}
          onToChange={(value) => {
            setCustomTo(value);
            setCustomError(null);
          }}
          onClose={closeCustomModal}
          onApply={applyCustomRange}
        />
      ) : null}
    </PosPageShell>
  );
}

type Translate = (key: string, options?: Record<string, string>) => string;

function ProductReportResults({
  rows,
  page,
  limit,
  sortBy,
  sortOrder,
  onSort,
  isUpdating,
  t,
}: {
  rows: SalesReportItem[];
  page: number;
  limit: number;
  sortBy: SaleReportSortBy;
  sortOrder: "asc" | "desc";
  onSort: (field: SaleReportSortBy) => void;
  isUpdating: boolean;
  t: Translate;
}) {
  return (
    <div className={cn(isUpdating && "opacity-60")}>
      <PosRecordCardList>
        {rows.map((row, idx) => (
          <PosRecordCard
            key={
              row.productId +
              ":" +
              String(row.unitPrice) +
              ":" +
              String(row.discount) +
              ":" +
              String(idx)
            }
            title={row.productName}
            subtitle={row.categoryName ?? "—"}
            leading={<RankBadge rank={(page - 1) * limit + idx + 1} />}
            trailing={
              <span className="text-sm font-semibold text-foreground">
                {formatMoney(row.netAmount)}
              </span>
            }
            fields={[
              {
                label: t("pos.reports.unitPrice"),
                value: formatReportUnitPrice(row, formatMoney, t),
              },
              { label: t("pos.reports.soldQty"), value: row.soldQty },
              {
                label: t("pos.reports.net"),
                value: formatMoney(row.netAmount),
              },
              {
                label: t("pos.reports.totalCost"),
                value: formatMoney(row.totalCost),
              },
              {
                label: t("pos.reports.profit"),
                value: formatMoney(row.estimatedProfit),
              },
            ]}
          />
        ))}
      </PosRecordCardList>

      <PosDataTable className="hidden md:block">
        <PosTable>
          <PosTableHead>
            <tr>
              <PosTableHeaderCell className="w-12 text-center">
                #
              </PosTableHeaderCell>
              <PosTableHeaderCell>
                <SortableHeader
                  label={t("pos.reports.product")}
                  active={sortBy === "productName"}
                  order={sortOrder}
                  onClick={() => onSort("productName")}
                />
              </PosTableHeaderCell>
              <PosTableHeaderCell>
                <SortableHeader
                  label={t("pos.reports.category")}
                  active={sortBy === "categoryName"}
                  order={sortOrder}
                  onClick={() => onSort("categoryName")}
                />
              </PosTableHeaderCell>
              <PosTableHeaderCell className="text-right">
                {t("pos.reports.unitPrice")}
              </PosTableHeaderCell>
              <PosTableHeaderCell className="text-right">
                <SortableHeader
                  label={t("pos.reports.soldQty")}
                  active={sortBy === "soldQty"}
                  order={sortOrder}
                  align="right"
                  onClick={() => onSort("soldQty")}
                />
              </PosTableHeaderCell>
              <PosTableHeaderCell className="text-right">
                <SortableHeader
                  label={t("pos.reports.gross")}
                  active={sortBy === "grossAmount"}
                  order={sortOrder}
                  align="right"
                  onClick={() => onSort("grossAmount")}
                />
              </PosTableHeaderCell>
              <PosTableHeaderCell className="text-right">
                <SortableHeader
                  label={t("pos.reports.net")}
                  active={sortBy === "netAmount"}
                  order={sortOrder}
                  align="right"
                  onClick={() => onSort("netAmount")}
                />
              </PosTableHeaderCell>
              <PosTableHeaderCell className="text-right">
                <SortableHeader
                  label={t("pos.reports.totalCost")}
                  active={sortBy === "totalCost"}
                  order={sortOrder}
                  align="right"
                  onClick={() => onSort("totalCost")}
                />
              </PosTableHeaderCell>
              <PosTableHeaderCell className="text-right">
                <SortableHeader
                  label={t("pos.reports.profit")}
                  active={sortBy === "estimatedProfit"}
                  order={sortOrder}
                  align="right"
                  onClick={() => onSort("estimatedProfit")}
                />
              </PosTableHeaderCell>
            </tr>
          </PosTableHead>
          <PosTableBody>
            {rows.map((row, idx) => (
              <PosTableRow
                key={
                  row.productId +
                  ":" +
                  String(row.unitPrice) +
                  ":" +
                  String(row.discount) +
                  ":" +
                  String(idx)
                }
              >
                <PosTableCell className="text-center">
                  <RankBadge rank={(page - 1) * limit + idx + 1} />
                </PosTableCell>
                <PosTableCell className="font-medium">
                  {row.productName}
                </PosTableCell>
                <PosTableCell className="text-muted-foreground">
                  {row.categoryName ?? "—"}
                </PosTableCell>
                <PosTableCell className="text-right tabular-nums text-muted-foreground">
                  {formatReportUnitPrice(row, formatMoney, t)}
                </PosTableCell>
                <PosTableCell className="text-right tabular-nums">
                  {row.soldQty}
                </PosTableCell>
                <PosTableCell className="text-right tabular-nums">
                  {formatMoney(row.grossAmount)}
                </PosTableCell>
                <PosTableCell className="text-right font-medium tabular-nums">
                  {formatMoney(row.netAmount)}
                </PosTableCell>
                <PosTableCell className="text-right tabular-nums text-muted-foreground">
                  {formatMoney(row.totalCost)}
                </PosTableCell>
                <PosTableCell className="text-right font-semibold tabular-nums text-primary">
                  {formatMoney(row.estimatedProfit)}
                </PosTableCell>
              </PosTableRow>
            ))}
          </PosTableBody>
        </PosTable>
      </PosDataTable>
    </div>
  );
}

function CategoryReportResults({
  rows,
  page,
  limit,
  sortBy,
  sortOrder,
  onSort,
  expandedTopIds,
  onToggleExpanded,
  isUpdating,
  t,
}: {
  rows: SalesReportItem[];
  page: number;
  limit: number;
  sortBy: SaleReportSortBy;
  sortOrder: "asc" | "desc";
  onSort: (field: SaleReportSortBy) => void;
  expandedTopIds: Set<string>;
  onToggleExpanded: (topId: string) => void;
  isUpdating: boolean;
  t: Translate;
}) {
  return (
    <div className={cn(isUpdating && "opacity-60")}>
      <PosRecordCardList>
        {rows.map((row, idx) => {
          const topId = row.topCategoryId ?? row.productId;
          const expanded = expandedTopIds.has(topId);
          const children = row.children ?? [];
          return (
            <div key={topId} className="space-y-2">
              <PosRecordCard
                title={
                  <span className="inline-flex items-center gap-2">
                    {expanded ? (
                      <ChevronDown className="size-4 text-muted-foreground" />
                    ) : (
                      <ChevronRight className="size-4 text-muted-foreground" />
                    )}
                    {row.productName}
                  </span>
                }
                subtitle={t("pos.reports.topCategoryRow")}
                leading={<RankBadge rank={(page - 1) * limit + idx + 1} />}
                trailing={
                  <span className="text-sm font-semibold text-foreground">
                    {formatMoney(row.netAmount)}
                  </span>
                }
                onTitleClick={() => onToggleExpanded(topId)}
                fields={[
                  { label: t("pos.reports.soldQty"), value: row.soldQty },
                  {
                    label: t("pos.reports.net"),
                    value: formatMoney(row.netAmount),
                  },
                  {
                    label: t("pos.reports.totalCost"),
                    value: formatMoney(row.totalCost),
                  },
                  {
                    label: t("pos.reports.profit"),
                    value: formatMoney(row.estimatedProfit),
                  },
                  {
                    label: t("pos.reports.subCategories"),
                    value: expanded
                      ? t("pos.reports.collapse")
                      : t("pos.reports.expand"),
                  },
                ]}
              />
              {expanded
                ? children.map((child) => (
                    <div key={child.productId} className="pl-4">
                      <PosRecordCard
                        title={child.productName}
                        subtitle={t("pos.reports.subCategoryRow")}
                        trailing={
                          <span className="text-sm font-semibold text-foreground">
                            {formatMoney(child.netAmount)}
                          </span>
                        }
                        fields={[
                          {
                            label: t("pos.reports.soldQty"),
                            value: child.soldQty,
                          },
                          {
                            label: t("pos.reports.net"),
                            value: formatMoney(child.netAmount),
                          },
                          {
                            label: t("pos.reports.profit"),
                            value: formatMoney(child.estimatedProfit),
                          },
                        ]}
                      />
                    </div>
                  ))
                : null}
            </div>
          );
        })}
      </PosRecordCardList>

      <PosDataTable className="hidden md:block">
        <PosTable>
          <PosTableHead>
            <tr>
              <PosTableHeaderCell className="w-12 text-center">
                #
              </PosTableHeaderCell>
              <PosTableHeaderCell>
                <SortableHeader
                  label={t("pos.reports.topCategoryColumn")}
                  active={sortBy === "categoryName" || sortBy === "productName"}
                  order={sortOrder}
                  onClick={() => onSort("categoryName")}
                />
              </PosTableHeaderCell>
              <PosTableHeaderCell className="text-right">
                <SortableHeader
                  label={t("pos.reports.soldQty")}
                  active={sortBy === "soldQty"}
                  order={sortOrder}
                  align="right"
                  onClick={() => onSort("soldQty")}
                />
              </PosTableHeaderCell>
              <PosTableHeaderCell className="text-right">
                <SortableHeader
                  label={t("pos.reports.gross")}
                  active={sortBy === "grossAmount"}
                  order={sortOrder}
                  align="right"
                  onClick={() => onSort("grossAmount")}
                />
              </PosTableHeaderCell>
              <PosTableHeaderCell className="text-right">
                <SortableHeader
                  label={t("pos.reports.net")}
                  active={sortBy === "netAmount"}
                  order={sortOrder}
                  align="right"
                  onClick={() => onSort("netAmount")}
                />
              </PosTableHeaderCell>
              <PosTableHeaderCell className="text-right">
                <SortableHeader
                  label={t("pos.reports.totalCost")}
                  active={sortBy === "totalCost"}
                  order={sortOrder}
                  align="right"
                  onClick={() => onSort("totalCost")}
                />
              </PosTableHeaderCell>
              <PosTableHeaderCell className="text-right">
                <SortableHeader
                  label={t("pos.reports.profit")}
                  active={sortBy === "estimatedProfit"}
                  order={sortOrder}
                  align="right"
                  onClick={() => onSort("estimatedProfit")}
                />
              </PosTableHeaderCell>
            </tr>
          </PosTableHead>
          <PosTableBody>
            {rows.map((row, idx) => {
              const topId = row.topCategoryId ?? row.productId;
              const expanded = expandedTopIds.has(topId);
              const children = row.children ?? [];
              const Icon = expanded ? ChevronDown : ChevronRight;
              return (
                <Fragment key={`top:${topId}:${idx}`}>
                  <PosTableRow
                    className={cn(
                      "cursor-pointer",
                      expanded && "bg-primary/5",
                    )}
                    onClick={() => onToggleExpanded(topId)}
                  >
                    <PosTableCell className="text-center">
                      <RankBadge rank={(page - 1) * limit + idx + 1} />
                    </PosTableCell>
                    <PosTableCell className="font-medium">
                      <button
                        type="button"
                        className="inline-flex items-center gap-2 text-left"
                        aria-expanded={expanded}
                        onClick={(event) => {
                          event.stopPropagation();
                          onToggleExpanded(topId);
                        }}
                      >
                        <span className="inline-flex size-6 items-center justify-center rounded-md border border-border bg-background text-muted-foreground">
                          <Icon className="size-4" />
                        </span>
                        {row.productName}
                      </button>
                    </PosTableCell>
                    <PosTableCell className="text-right tabular-nums">
                      {row.soldQty}
                    </PosTableCell>
                    <PosTableCell className="text-right tabular-nums">
                      {formatMoney(row.grossAmount)}
                    </PosTableCell>
                    <PosTableCell className="text-right font-medium tabular-nums">
                      {formatMoney(row.netAmount)}
                    </PosTableCell>
                    <PosTableCell className="text-right tabular-nums text-muted-foreground">
                      {formatMoney(row.totalCost)}
                    </PosTableCell>
                    <PosTableCell className="text-right font-semibold tabular-nums text-primary">
                      {formatMoney(row.estimatedProfit)}
                    </PosTableCell>
                  </PosTableRow>
                  {expanded
                    ? children.map((child) => (
                        <PosTableRow
                          key={`sub:${topId}:${child.productId}:${child.subCategoryId ?? ""}`}
                          className="bg-muted/30"
                        >
                          <PosTableCell>{""}</PosTableCell>
                          <PosTableCell className="text-muted-foreground">
                            <span className="inline-flex items-center gap-2 pl-10">
                              {child.productName}
                            </span>
                          </PosTableCell>
                          <PosTableCell className="text-right tabular-nums">
                            {child.soldQty}
                          </PosTableCell>
                          <PosTableCell className="text-right tabular-nums">
                            {formatMoney(child.grossAmount)}
                          </PosTableCell>
                          <PosTableCell className="text-right font-medium tabular-nums">
                            {formatMoney(child.netAmount)}
                          </PosTableCell>
                          <PosTableCell className="text-right tabular-nums text-muted-foreground">
                            {formatMoney(child.totalCost)}
                          </PosTableCell>
                          <PosTableCell className="text-right font-semibold tabular-nums text-primary">
                            {formatMoney(child.estimatedProfit)}
                          </PosTableCell>
                        </PosTableRow>
                      ))
                    : null}
                </Fragment>
              );
            })}
          </PosTableBody>
        </PosTable>
      </PosDataTable>
    </div>
  );
}

function RankBadge({ rank }: { rank: number }) {
  const isTop = rank <= 3;
  return (
    <span
      className={
        isTop
          ? "inline-flex size-6 items-center justify-center rounded-full bg-primary/10 text-xs font-bold text-primary"
          : "inline-flex size-6 items-center justify-center rounded-full bg-muted text-xs font-semibold text-muted-foreground"
      }
    >
      {rank}
    </span>
  );
}
