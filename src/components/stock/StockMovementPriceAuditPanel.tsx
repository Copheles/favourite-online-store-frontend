import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { PosModal } from "@/components/shared/pos/PosModal";
import { LoadingState } from "@/components/shared/PageStates";
import { getStockMovement } from "@/apis/stockMovement.api";
import { formatDate, formatMoney } from "@/lib/format";
import { queryKeys } from "@/lib/queryKeys";

type StockMovementPriceAuditPanelProps = {
  movementId: string;
  onClose: () => void;
};

export function StockMovementPriceAuditPanel({
  movementId,
  onClose,
}: StockMovementPriceAuditPanelProps) {
  const { t } = useTranslation();
  const query = useQuery({
    queryKey: queryKeys.stock.movementDetail(movementId),
    queryFn: () => getStockMovement(movementId),
  });

  return (
    <PosModal
      title={t("pos.stock.buyPriceAuditTitle")}
      onClose={onClose}
      closeLabel={t("pos.common.close")}
    >
      {query.isLoading && <LoadingState label={t("pos.common.loading")} />}
      {query.data && (
        <ul className="space-y-3 text-sm">
          {query.data.priceAudits?.length ? (
            query.data.priceAudits.map((audit) => (
              <li
                key={audit.id}
                className="rounded-md border border-border p-3"
              >
                <p className="font-medium">
                  {audit.oldBuyPrice == null
                    ? t("pos.stock.buyPriceAuditAdded", {
                        price: formatMoney(audit.newBuyPrice),
                      })
                    : t("pos.stock.buyPriceAuditChanged", {
                        from: formatMoney(audit.oldBuyPrice),
                        to: formatMoney(audit.newBuyPrice),
                      })}
                </p>
                <p className="mt-1 text-muted-foreground">
                  {formatDate(audit.changedAt)}
                  {audit.changedBy?.username
                    ? ` · ${audit.changedBy.username}`
                    : ""}
                </p>
                {audit.reason ? (
                  <p className="mt-1 text-muted-foreground">{audit.reason}</p>
                ) : null}
              </li>
            ))
          ) : (
            <li className="text-muted-foreground">{t("pos.stock.buyPriceAuditEmpty")}</li>
          )}
        </ul>
      )}
    </PosModal>
  );
}