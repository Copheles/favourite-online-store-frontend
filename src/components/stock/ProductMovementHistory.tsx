import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Pencil, History } from "lucide-react";
import {
  EmptyState,
  ErrorState,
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
import {
  PosRecordCard,
  PosRecordCardList,
} from "@/components/shared/pos/PosRecordCard";
import { PosFilterSelect } from "@/components/shared/pos/PosFilterSelect";
import { PosPagination } from "@/components/shared/pos/PosPagination";
import { TableSkeleton } from "@/components/shared/pos/TableSkeleton";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useStockMovements } from "@/hooks/useStock";
import { useAuth } from "@/hooks/useAuth";
import {
  useUrlBooleanParam,
  useUrlEnumParam,
  useUrlLimit,
  useUrlPage,
} from "@/hooks/useUrlQuery";
import { buildProductMovementListParams } from "@/lib/productMovementHistory";
import { Switch } from "@/components/ui/switch";
import { formatDate, formatMoney } from "@/lib/format";
import { PAGE_SIZE, PAGE_SIZE_OPTIONS } from "@/lib/queryConfig";
import type { StockMovement, StockMovementType } from "@/apis/stockMovement.api";
import { cn } from "@/lib/utils";
import { PosToaster, usePosToast } from "@/components/shared/pos/PosToast";
import { StockMovementBuyPriceDialog } from "@/components/stock/StockMovementBuyPriceDialog";
import { StockManualOutAdjustmentDialog } from "@/components/stock/StockManualOutAdjustmentDialog";
import { isManualStockOutMovement } from "@/lib/stockMovement";
import { StockMovementPriceAuditPanel } from "@/components/stock/StockMovementPriceAuditPanel";

const MOVEMENT_TYPE_FILTERS = ["ALL", "IN", "OUT", "OUT_RETURN"] as const;
export type MovementTypeFilter = (typeof MOVEMENT_TYPE_FILTERS)[number];

const MISSING_PRICE_FILTERS = ["ALL", "MISSING_BUY_PRICE"] as const;
type MissingPriceFilter = (typeof MISSING_PRICE_FILTERS)[number];

function movementQtyLabel(type: StockMovementType, quantity: number): string {
  if (type === "IN" || type === "OUT_RETURN") {
    return `+${quantity}`;
  }
  if (type === "OUT") {
    return `−${quantity}`;
  }
  return String(quantity);
}

function movementTypeLabel(
  t: (key: string) => string,
  type: StockMovementType,
): string {
  const key = `pos.stock.movementTypes.${type}`;
  const translated = t(key);
  return translated === key ? type : translated;
}

function priceAuditCount(row: StockMovement): number {
  return row._count?.priceAudits ?? row.priceAudits?.length ?? 0;
}

interface ProductMovementHistoryProps {
  productId: string;
}

export function ProductMovementHistory({ productId }: ProductMovementHistoryProps) {
  const { t } = useTranslation();
  const { hasStoreOperatorAccess } = useAuth();
  const canManageStockEdits = hasStoreOperatorAccess;
  const { toasts, showToast, dismiss } = usePosToast();
  const [page, setPage] = useUrlPage();
  const [limit, setLimit] = useUrlLimit(
    PAGE_SIZE.stockMovements,
    PAGE_SIZE_OPTIONS.stockMovements,
  );
  const [typeFilter, setTypeFilter] = useUrlEnumParam<MovementTypeFilter>(
    "type",
    "ALL",
    MOVEMENT_TYPE_FILTERS,
  );
  const [missingFilter, setMissingFilter] = useUrlEnumParam<MissingPriceFilter>(
    "missingPrice",
    "ALL",
    MISSING_PRICE_FILTERS,
  );
  const [showSales, setShowSales] = useUrlBooleanParam("showSales", false);
  const [buyPriceDialog, setBuyPriceDialog] = useState<{
    movement: StockMovement;
    mode: "add" | "edit";
  } | null>(null);
  const [manualOutDialog, setManualOutDialog] = useState<StockMovement | null>(
    null,
  );
  const [auditMovementId, setAuditMovementId] = useState<string | null>(null);

  const missingPriceActive = missingFilter === "MISSING_BUY_PRICE";

  useEffect(() => {
    if (missingPriceActive && typeFilter !== "ALL") {
      setTypeFilter("ALL");
    }
  }, [missingPriceActive, setTypeFilter, typeFilter]);

  const listParams = buildProductMovementListParams({
    productId,
    showSales,
    typeFilter,
    missingPriceActive,
    page,
    limit,
  });

  const query = useStockMovements(listParams);

  const rows = query.data?.items ?? [];
  const totalPages = query.data?.meta.totalPages ?? 1;
  const showActionsColumn =
    canManageStockEdits || rows.some((row) => priceAuditCount(row) > 0);

  return (
    <section className="space-y-4 pb-2">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <h2 className="text-lg font-bold text-foreground">
            {t("pos.stock.movementHistory")}
          </h2>
          <p className="text-xs text-muted-foreground">
            {showSales
              ? t("pos.stock.movementHistoryCaptionAll")
              : t("pos.stock.movementHistoryCaptionManual")}
          </p>
        </div>
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <label
            className={cn(
              "inline-flex h-10 cursor-pointer select-none items-center gap-2 px-1 text-sm font-medium text-foreground",
              missingPriceActive && "cursor-not-allowed opacity-50",
            )}
          >
            <Switch
              checked={showSales}
              disabled={missingPriceActive}
              onCheckedChange={(checked) => setShowSales(checked)}
              aria-label={t("pos.stock.showSalesToggle")}
            />
            <span>{t("pos.stock.showSalesToggle")}</span>
          </label>
          <PosFilterSelect
            value={missingFilter}
            options={MISSING_PRICE_FILTERS}
            onChange={setMissingFilter}
            ariaLabel={t("pos.stock.missingBuyPriceFilter")}
            getLabel={(value) => t(`pos.stock.missingBuyPriceOptions.${value}`)}
            className="sm:w-52"
          />
          <PosFilterSelect
            value={missingPriceActive ? "ALL" : typeFilter}
            options={MOVEMENT_TYPE_FILTERS}
            onChange={setTypeFilter}
            ariaLabel={t("pos.stock.movementType")}
            getLabel={(value) => t(`pos.filters.movement.${value}`)}
            className="sm:w-52"
            disabled={missingPriceActive}
          />
        </div>
      </div>

      {query.isLoading && !query.data && <TableSkeleton rows={6} cols={7} />}
      {query.isError && <ErrorState />}
      {!query.isLoading && rows.length === 0 && (
        <EmptyState message={t("pos.stock.noProductMovements")} />
      )}

      {!query.isLoading && rows.length > 0 && (
        <>
          <PosRecordCardList>
            {rows.map((row) => (
              <MovementCard
                key={row.id}
                row={row}
                t={t}
                isAdmin={canManageStockEdits}
                onAddPrice={() => setBuyPriceDialog({ movement: row, mode: "add" })}
                onEditPrice={() => setBuyPriceDialog({ movement: row, mode: "edit" })}
                onEditManualOut={() => setManualOutDialog(row)}
                onShowAudit={() => setAuditMovementId(row.id)}
              />
            ))}
          </PosRecordCardList>

          <PosDataTable scrollMode="x" className="hidden md:block">
            <PosTable>
              <PosTableHead>
                <tr>
                  <PosTableHeaderCell>{t("pos.stock.purchaseDate")}</PosTableHeaderCell>
                  <PosTableHeaderCell>{t("pos.stock.movementType")}</PosTableHeaderCell>
                  <PosTableHeaderCell>{t("pos.stock.qty")}</PosTableHeaderCell>
                  <PosTableHeaderCell>{t("pos.stock.buyPrice")}</PosTableHeaderCell>
                  <PosTableHeaderCell>{t("pos.members.note")}</PosTableHeaderCell>
                  <PosTableHeaderCell>{t("pos.stock.by")}</PosTableHeaderCell>
                  {showActionsColumn ? (
                    <PosTableHeaderCell className="w-36">
                      {t("pos.common.actions")}
                    </PosTableHeaderCell>
                  ) : null}
                </tr>
              </PosTableHead>
              <PosTableBody>
                {rows.map((row) => (
                  <MovementTableRow
                    key={row.id}
                    row={row}
                    t={t}
                    isAdmin={canManageStockEdits}
                    showActionsColumn={showActionsColumn}
                    onAddPrice={() => setBuyPriceDialog({ movement: row, mode: "add" })}
                    onEditPrice={() => setBuyPriceDialog({ movement: row, mode: "edit" })}
                    onEditManualOut={() => setManualOutDialog(row)}
                    onShowAudit={() => setAuditMovementId(row.id)}
                  />
                ))}
              </PosTableBody>
            </PosTable>
          </PosDataTable>
        </>
      )}

      <PosPagination
        page={page}
        totalPages={totalPages}
        total={query.data?.meta.total}
        limit={limit}
        pageSizeOptions={PAGE_SIZE_OPTIONS.stockMovements}
        onPageChange={setPage}
        onPageSizeChange={setLimit}
      />

      {manualOutDialog && (
        <StockManualOutAdjustmentDialog
          movement={manualOutDialog}
          onClose={() => setManualOutDialog(null)}
          onSuccess={(summary) => {
            if (summary.orderItemsUpdated > 0) {
              showToast(
                "success",
                t("pos.stock.buyPriceRecalcSummary", {
                  count: summary.orderItemsUpdated,
                  oldTotal: formatMoney(summary.oldTotalCost),
                  newTotal: formatMoney(summary.newTotalCost),
                }),
              );
            } else {
              showToast("success", t("pos.stock.manualOutSaved"));
            }
          }}
        />
      )}

      {buyPriceDialog && (
        <StockMovementBuyPriceDialog
          movement={buyPriceDialog.movement}
          mode={buyPriceDialog.mode}
          onClose={() => setBuyPriceDialog(null)}
          onSuccess={(summary) => {
            showToast(
              "success",
              t("pos.stock.buyPriceRecalcSummary", {
                count: summary.orderItemsUpdated,
                oldTotal: formatMoney(summary.oldTotalCost),
                newTotal: formatMoney(summary.newTotalCost),
              }),
            );
          }}
        />
      )}

      {auditMovementId && (
        <StockMovementPriceAuditPanel
          movementId={auditMovementId}
          onClose={() => setAuditMovementId(null)}
        />
      )}

      <PosToaster toasts={toasts} onDismiss={dismiss} />
    </section>
  );
}

function MovementActions({
  row,
  t,
  isAdmin,
  onAddPrice,
  onEditPrice,
  onEditManualOut,
  onShowAudit,
}: {
  row: StockMovement;
  t: (key: string) => string;
  isAdmin: boolean;
  onAddPrice: () => void;
  onEditPrice: () => void;
  onEditManualOut: () => void;
  onShowAudit: () => void;
}) {
  const audits = priceAuditCount(row);
  const inRow = row.type === "IN";
  const manualOut = isManualStockOutMovement(row.type, row.note);

  return (
    <div className="flex flex-wrap items-center gap-1">
      {audits > 0 ? (
        <Button
          type="button"
          size="sm"
          variant="ghost"
          className="h-8 gap-1 px-2"
          onClick={onShowAudit}
        >
          <History className="size-3.5" aria-hidden />
          <Badge variant="secondary" className="text-[10px]">
            {t("pos.stock.buyPriceEditedBadge")}
          </Badge>
        </Button>
      ) : null}
      {isAdmin && inRow && row.buyPrice == null ? (
        <Button type="button" size="sm" variant="outline" onClick={onAddPrice}>
          {t("pos.stock.buyPriceAddAction")}
        </Button>
      ) : null}
      {isAdmin && inRow && row.buyPrice != null ? (
        <Button
          type="button"
          size="sm"
          variant="ghost"
          className="h-8 w-8 p-0"
          title={t("pos.stock.buyPriceEditAction")}
          onClick={onEditPrice}
        >
          <Pencil className="size-4" aria-hidden />
          <span className="sr-only">{t("pos.stock.buyPriceEditAction")}</span>
        </Button>
      ) : null}
      {isAdmin && manualOut ? (
        <Button
          type="button"
          size="sm"
          variant="ghost"
          className="h-8 w-8 p-0"
          title={t("pos.stock.manualOutEditAction")}
          onClick={onEditManualOut}
        >
          <Pencil className="size-4" aria-hidden />
          <span className="sr-only">{t("pos.stock.manualOutEditAction")}</span>
        </Button>
      ) : null}
    </div>
  );
}

function MovementCard({
  row,
  t,
  isAdmin,
  onAddPrice,
  onEditPrice,
  onEditManualOut,
  onShowAudit,
}: {
  row: StockMovement;
  t: (key: string) => string;
  isAdmin: boolean;
  onAddPrice: () => void;
  onEditPrice: () => void;
  onEditManualOut: () => void;
  onShowAudit: () => void;
}) {
  return (
    <PosRecordCard
      title={movementTypeLabel(t, row.type)}
      subtitle={formatDate(row.purchaseDate)}
      trailing={
        <span
          className={cn(
            "text-sm font-semibold",
            row.type === "OUT"
              ? "text-destructive"
              : "text-emerald-600 dark:text-emerald-400",
          )}
        >
          {movementQtyLabel(row.type, row.quantity)}
        </span>
      }
      fields={[
        {
          label: t("pos.stock.buyPrice"),
          value:
            row.buyPrice == null
              ? t("pos.stock.buyPriceMissing")
              : formatMoney(row.buyPrice),
        },
        { label: t("pos.stock.by"), value: row.createdBy?.username ?? null },
        { label: t("pos.members.note"), value: row.note || null },
      ]}
      actions={
        isAdmin || priceAuditCount(row) > 0 ? (
          <MovementActions
            row={row}
            t={t}
            isAdmin={isAdmin}
            onAddPrice={onAddPrice}
            onEditPrice={onEditPrice}
            onEditManualOut={onEditManualOut}
            onShowAudit={onShowAudit}
          />
        ) : undefined
      }
    />
  );
}

function MovementTableRow({
  row,
  t,
  isAdmin,
  showActionsColumn,
  onAddPrice,
  onEditPrice,
  onEditManualOut,
  onShowAudit,
}: {
  row: StockMovement;
  t: (key: string) => string;
  isAdmin: boolean;
  showActionsColumn: boolean;
  onAddPrice: () => void;
  onEditPrice: () => void;
  onEditManualOut: () => void;
  onShowAudit: () => void;
}) {
  return (
    <PosTableRow>
      <PosTableCell>{formatDate(row.purchaseDate)}</PosTableCell>
      <PosTableCell>{movementTypeLabel(t, row.type)}</PosTableCell>
      <PosTableCell
        className={cn(
          "font-medium",
          row.type === "OUT"
            ? "text-destructive"
            : "text-emerald-600 dark:text-emerald-400",
        )}
      >
        {movementQtyLabel(row.type, row.quantity)}
      </PosTableCell>
      <PosTableCell>
        {row.buyPrice == null ? (
          <span className="text-muted-foreground">{t("pos.stock.buyPriceMissing")}</span>
        ) : (
          formatMoney(row.buyPrice)
        )}
      </PosTableCell>
      <PosTableCell className="max-w-[16rem] truncate">
        {row.note || "-"}
      </PosTableCell>
      <PosTableCell>{row.createdBy?.username ?? "-"}</PosTableCell>
      {showActionsColumn ? (
        <PosTableCell>
          <MovementActions
            row={row}
            t={t}
            isAdmin={isAdmin}
            onAddPrice={onAddPrice}
            onEditPrice={onEditPrice}
            onEditManualOut={onEditManualOut}
            onShowAudit={onShowAudit}
          />
        </PosTableCell>
      ) : null}
    </PosTableRow>
  );
}