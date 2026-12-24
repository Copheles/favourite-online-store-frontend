import { useTranslation } from "react-i18next";
import { useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, PackagePlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ProductEditForm } from "@/components/forms/ProductEditForm";
import { ProductMovementHistory } from "@/components/stock/ProductMovementHistory";
import { RestockModal } from "@/components/shared/pos/RestockModal";
import { StockStatusBadge } from "@/components/shared/pos/StockStatusBadge";
import {
  ErrorState,
  LoadingState,
  PageHeader,
} from "@/components/shared/PageStates";
import { PosPageShell } from "@/components/shared/pos/PosPageShell";
import { PosToaster, usePosToast } from "@/components/shared/pos/PosToast";
import { useBranch } from "@/hooks/useBranch";
import { useProduct } from "@/hooks/useAdmin";
import { formatMoney } from "@/lib/format";
import { getStockStatusFromQty } from "@/lib/listFilters";
import { useState } from "react";

export function ProductStockEditPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { productId } = useParams<{ productId: string }>();
  const { canRestock, canWriteCatalog } = useBranch();
  const { toasts, showToast, dismiss } = usePosToast();
  const [restockOpen, setRestockOpen] = useState(false);

  const query = useProduct(productId ?? null);
  const product = query.data;

  if (!productId) {
    return (
      <PosPageShell>
        <ErrorState />
      </PosPageShell>
    );
  }

  if (query.isLoading) {
    return (
      <PosPageShell>
        <LoadingState />
      </PosPageShell>
    );
  }

  if (query.isError || !product) {
    return (
      <PosPageShell>
        <ErrorState />
      </PosPageShell>
    );
  }

  function handleEditSuccess(updated: { name: string; isActive: boolean }) {
    if (!updated.isActive) {
      showToast("info", t("pos.products.deactivated"));
      navigate("/stock", { replace: true });
      return;
    }
    showToast("success", t("pos.products.updated", { name: updated.name }));
  }

  return (
    <>
      <PosPageShell>
        <PageHeader
          title={product.name}
          description={product.code}
          action={
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" onClick={() => navigate("/stock")}>
                <ArrowLeft className="size-4" />
                {t("pos.stock.backToCatalog")}
              </Button>
              {canRestock && (
                <Button onClick={() => setRestockOpen(true)}>
                  <PackagePlus className="size-4" />
                  {t("pos.stock.addMovement")}
                </Button>
              )}
            </div>
          }
        />

        <div className="mb-6 grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-border/70 bg-border/60 shadow-card lg:grid-cols-4">
          <div className="bg-card px-4 py-3.5 sm:px-5">
            <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">
              {t("pos.sale.stock")}
            </p>
            <p className="mt-1 text-xl font-bold tabular-nums text-foreground">{product.stockQty}</p>
          </div>
          <div className="bg-card px-4 py-3.5 sm:px-5">
            <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">
              {t("pos.stock.status")}
            </p>
            <div className="mt-1.5"><StockStatusBadge status={getStockStatusFromQty(product.stockQty)} /></div>
          </div>
          <div className="bg-card px-4 py-3.5 sm:px-5">
            <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">
              {t("pos.stock.price")}
            </p>
            <p className="mt-1 text-base font-semibold tabular-nums text-foreground">{formatMoney(product.sellingPrice)}</p>
          </div>
          <div className="bg-card px-4 py-3.5 sm:px-5">
            <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">
              {t("pos.settings.barcode")}
            </p>
            <p className="mt-1 truncate font-mono text-sm font-medium text-foreground">{product.barcode ?? "—"}</p>
          </div>
        </div>

        {canWriteCatalog ? (
          <div className="mb-8 rounded-xl border border-border/70 bg-card p-4 shadow-card sm:p-6">
            <h2 className="mb-4 text-base font-semibold tracking-tight text-foreground sm:text-lg">{t("pos.products.editTitle")}</h2>
            <ProductEditForm
              product={product}
              onCancel={() => navigate("/stock")}
              onSuccess={handleEditSuccess}
              onDeleted={() => {
                showToast("success", t("pos.products.deleted", { name: product.name }));
                navigate("/stock", { replace: true });
              }}
            />
          </div>
        ) : (
          <p className="mb-6 text-sm text-muted-foreground">
            {t("pos.products.stockReadOnlyHint")}{" "}
            <button
              type="button"
              className="font-semibold text-primary underline-offset-2 hover:underline"
              onClick={() => navigate("/stock")}
            >
              {t("pos.modules.stockList")}
            </button>
          </p>
        )}

        <div className="shrink-0">
          <ProductMovementHistory productId={productId} />
        </div>
      </PosPageShell>

      {canRestock && restockOpen && (
        <RestockModal
          initialProduct={{
            productId: product.id,
            name: product.name,
            code: product.code,
            barcode: product.barcode,
          }}
          onClose={() => setRestockOpen(false)}
          onSuccess={() => showToast("success", t("pos.stock.restockSuccess"))}
        />
      )}

      <PosToaster toasts={toasts} onDismiss={dismiss} />
    </>
  );
}
