import { useCallback, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Minus, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select } from "@/components/ui/select";
import { PosModal } from "@/components/shared/pos/PosModal";
import { CustomerCombobox } from "@/components/shared/pos/CustomerCombobox";
import { ProductCombobox } from "@/components/shared/pos/ProductCombobox";
import { formatMoney, toMoney } from "@/lib/format";
import {
  addCatalogProductToExchange,
  buildFinalOrderItems,
  changeExchangeLineQuantityByDelta,
  computeOrderEditTotals,
  createExchangeCartFromOrder,
  findNewlyOverStockExchangeProductIds,
  getExchangeStockOverages,
  hasExchangeChanges,
  serializeItems,
  isValidOrderDateInput,
  patchExchangeLine,
  syncExchangeLineStock,
  toOrderDateInputValue,
  type ExchangeCartLine,
} from "@/lib/exchange-order";
import { usePosProducts } from "@/hooks/usePos";
import { getOrderCustomerId, getOrderTotals } from "@/lib/order";
import type { ExchangeOrderInput, OrderDetail, PaymentType, PosProduct } from "@/types/api";
import { ORDER_EDIT_NOTES_MAX_LENGTH } from "@/lib/orderNotePrint";
import { PosToaster, usePosToast } from "@/components/shared/pos/PosToast";
import { cn } from "@/lib/utils";

const PAYMENT_OPTIONS: PaymentType[] = [
  "CASH",
  "KBZPAY",
  "WAVEPAY",
  "AYAPAY",
  "CARD",
  "BANKING",
];

interface ExchangeOrderModalProps {
  order: OrderDetail;
  saving: boolean;
  onClose: () => void;
  onSubmit: (input: ExchangeOrderInput) => void;
}

export function ExchangeOrderModal({
  order,
  saving,
  onClose,
  onSubmit,
}: ExchangeOrderModalProps) {
  const { t } = useTranslation();
  const { toasts, showToast, dismiss } = usePosToast();
  const orderTotals = getOrderTotals(order);
  const [lines, setLines] = useState<ExchangeCartLine[]>(() =>
    createExchangeCartFromOrder(order),
  );
  const initialCustomerId = getOrderCustomerId(order);
  const [customerId, setCustomerId] = useState(initialCustomerId);
  const [pickerProductId, setPickerProductId] = useState("");
  const [pickerLabel, setPickerLabel] = useState("");
  const [paymentType, setPaymentType] = useState<PaymentType>(
    order.payments?.[0]?.paymentType ?? order.payment?.paymentType ?? "CASH",
  );
  const [paidAmount, setPaidAmount] = useState(
    String(toMoney(order.paidTotal ?? order.payments?.[0]?.paidAmount ?? 0)),
  );
  const [orderDiscount, setOrderDiscount] = useState(String(orderTotals.orderDiscount));
  const [deliveryFee, setDeliveryFee] = useState(String(orderTotals.deliveryFee));
  const [taxAmount, setTaxAmount] = useState(String(orderTotals.taxAmount));
  const [notes, setNotes] = useState(order.notes ?? "");
  const initialOrderDate = toOrderDateInputValue(order);
  const [orderDate, setOrderDate] = useState(initialOrderDate);
  const initialPaymentType: PaymentType =
    order.payments?.[0]?.paymentType ?? order.payment?.paymentType ?? "CASH";
  const [paidManuallyEdited, setPaidManuallyEdited] = useState(false);
  const stockWarningToastShown = useRef(new Set<string>());
  const productStockQuery = usePosProducts({ limit: 500 });

  const orderDiscountNum = Number(orderDiscount) || 0;
  const deliveryFeeNum = Number(deliveryFee) || 0;
  const taxAmountNum = Number(taxAmount) || 0;

  const stockByProductId = useMemo(() => {
    const items = productStockQuery.data?.items ?? [];
    return new Map(items.map((item) => [item.productId, item.stockQty]));
  }, [productStockQuery.data?.items]);

  const displayLines = useMemo(
    () => syncExchangeLineStock(lines, stockByProductId),
    [lines, stockByProductId],
  );

  const exchangeStockOverages = useMemo(
    () => getExchangeStockOverages(displayLines),
    [displayLines],
  );

  const finalItems = useMemo(() => buildFinalOrderItems(displayLines), [displayLines]);

  const settlement = useMemo(
    () =>
      computeOrderEditTotals(
        finalItems,
        orderDiscountNum,
        deliveryFeeNum,
        taxAmountNum,
      ),
    [finalItems, orderDiscountNum, deliveryFeeNum, taxAmountNum],
  );

  // Keep the recorded paid amount while the order's amounts are unchanged, so a
  // date-only (or customer/notes-only) edit does not turn a partial payment into
  // a full payment. Once items or settlement amounts change, paid follows the
  // new amount due, as before.
  const originalPaidTotal = toMoney(
    order.paidTotal ?? order.payments?.[0]?.paidAmount ?? order.payment?.paidAmount ?? 0,
  );
  const amountsUnchanged =
    serializeItems(finalItems) ===
      serializeItems(
        order.items.map((item) => ({
          productId: item.productId,
          quantity: item.quantity,
          unitPrice: toMoney(item.unitPrice),
          discount: toMoney(item.discount),
        })),
      ) &&
    orderDiscountNum === orderTotals.orderDiscount &&
    deliveryFeeNum === orderTotals.deliveryFee &&
    taxAmountNum === orderTotals.taxAmount;
  const effectivePaidAmount = paidManuallyEdited
    ? paidAmount
    : amountsUnchanged
      ? String(originalPaidTotal)
      : String(settlement.netTotal);
  const paidNum = Number(effectivePaidAmount) || 0;

  const applyLinesUpdate = useCallback(
    (previous: ExchangeCartLine[], next: ExchangeCartLine[]) => {
      setLines(next);
      const prevDisplay = syncExchangeLineStock(previous, stockByProductId);
      const nextDisplay = syncExchangeLineStock(next, stockByProductId);
      const newlyOver = findNewlyOverStockExchangeProductIds(
        prevDisplay,
        nextDisplay,
      );
      for (const productId of newlyOver) {
        if (stockWarningToastShown.current.has(productId)) continue;
        stockWarningToastShown.current.add(productId);
        const overage = getExchangeStockOverages(nextDisplay).find(
          (o) => o.productId === productId,
        );
        const name =
          nextDisplay.find((line) => line.productId === productId)?.productName ??
          "";
        if (!overage) continue;
        showToast(
          "info",
          t("pos.sale.stockWarningToast", {
            name,
            stock: overage.stockQty,
            projected: overage.projectedStock,
          }),
        );
      }
    },
    [showToast, t, stockByProductId],
  );

  const changeAmount = Math.max(paidNum - settlement.netTotal, 0);
  const balanceDue = Math.max(settlement.netTotal - paidNum, 0);
  const isCreditSale = settlement.netTotal > 0 && paidNum < settlement.netTotal;

  const visibleLines = displayLines.filter(
    (line) => line.kind === "new" || !line.removed,
  );

  const formSnapshot = useMemo(
    () => ({
      customerId,
      orderDiscount: orderDiscountNum,
      deliveryFee: deliveryFeeNum,
      taxAmount: taxAmountNum,
      paidAmount: paidNum,
      notes,
      orderDate,
    }),
    [
      customerId,
      orderDiscountNum,
      deliveryFeeNum,
      taxAmountNum,
      paidNum,
      notes,
      orderDate,
    ],
  );

  let validationError: string | null = null;
  if (finalItems.length === 0) {
    validationError = t("pos.orders.exchange.itemsRequired");
  } else if (!isValidOrderDateInput(orderDate)) {
    validationError = t("pos.orders.exchange.invalidOrderDate");
  } else if (
    !hasExchangeChanges(order, displayLines, formSnapshot, paidManuallyEdited) &&
    paymentType === initialPaymentType
  ) {
    validationError = t("pos.orders.exchange.noChanges");
  } else {
    for (const line of displayLines) {
      if (line.kind !== "original" || line.removed) continue;
      if (line.quantity < 0) {
        validationError = t("pos.orders.exchange.invalidReturnQty");
        break;
      }
      if (line.discount > line.unitPrice) {
        validationError = t("pos.sale.editDiscountTooHigh");
        break;
      }
    }
    if (validationError == null) {
      for (const line of displayLines) {
        if (line.kind !== "new") continue;
        if (line.quantity < 1) {
          validationError = t("pos.sale.editQtyMin");
          break;
        }
        if (line.discount > line.unitPrice) {
          validationError = t("pos.sale.editDiscountTooHigh");
          break;
        }
      }
    }
    if (validationError == null && isCreditSale && !customerId) {
      validationError = t("pos.orders.exchange.customerRequiredForCredit");
    }
    if (validationError == null && paidNum < 0) {
      validationError = t("pos.orders.exchange.invalidPaidAmount");
    }
  }

  function setPaidAmountManual(value: string) {
    setPaidManuallyEdited(true);
    setPaidAmount(value);
  }

  function adjustPaidAmount(delta: number) {
    const current = Number(effectivePaidAmount) || 0;
    setPaidManuallyEdited(true);
    setPaidAmount(String(toMoney(Math.max(0, current + delta))));
  }

  function addProduct(productId: string, product: PosProduct) {
    if (!productId) return;
    const previous = lines;
    const next = addCatalogProductToExchange(lines, product);
    applyLinesUpdate(previous, next);
    setPickerProductId("");
    setPickerLabel("");
  }

  function patchLine(
    key: string,
    patch: {
      quantity?: number;
      unitPrice?: number;
      discount?: number;
      removed?: boolean;
    },
  ) {
    const previous = lines;
    const { lines: next, merged } = patchExchangeLine(lines, key, patch);
    applyLinesUpdate(previous, next);
    if (merged) {
      showToast("info", t("pos.sale.mergedWithExistingLine"));
    }
  }

  function adjustLineQty(key: string, delta: number) {
    const previous = lines;
    const next = changeExchangeLineQuantityByDelta(lines, key, delta);
    applyLinesUpdate(previous, next);
  }

  function removeLine(key: string) {
    const line = lines.find((entry) => entry.key === key);
    if (!line) return;
    if (line.kind === "new") {
      applyLinesUpdate(
        lines,
        lines.filter((entry) => entry.key !== key),
      );
      return;
    }
    patchLine(key, { removed: true });
  }

  function handleSubmit() {
    if (validationError) return;
    onSubmit({
      items: finalItems,
      customerId: customerId || null,
      paymentType,
      paidAmount: paidNum,
      orderDiscount: orderDiscountNum,
      deliveryFee: deliveryFeeNum,
      taxAmount: taxAmountNum,
      notes: notes.trim() || null,
      ...(orderDate !== initialOrderDate ? { orderDate } : {}),
    });
  }

  return (
    <>
    <PosModal
      title={t("pos.orders.exchange.title")}
      description={order.invoiceNumber}
      onClose={onClose}
      closeLabel={t("pos.common.close")}
      wide
    >
      <div className="mt-4 space-y-6">
        <section className="space-y-2 rounded-xl border border-border/70 px-4 py-3">
          <label className="text-xs font-semibold text-muted-foreground">
            {t("pos.orders.customer")}
          </label>
          {order.customer?.name && initialCustomerId && (
            <p className="text-xs text-muted-foreground">
              {t("pos.orders.exchange.sourceCustomer", {
                name: order.customer.name,
              })}
            </p>
          )}
          <CustomerCombobox
            value={customerId}
            onChange={(nextCustomerId) => setCustomerId(nextCustomerId)}
            walkInLabel={t("pos.sale.walkIn")}
            placeholder={t("pos.members.searchPlaceholder")}
          />
        </section>

        <section className="space-y-2 rounded-xl border border-border/70 px-4 py-3">
          <label
            htmlFor="exchange-order-date"
            className="text-xs font-semibold text-muted-foreground"
          >
            {t("pos.orders.exchange.orderDate")}
          </label>
          <div className="sm:max-w-xs">
            <Input
              id="exchange-order-date"
              type="date"
              value={orderDate}
              onChange={(event) => setOrderDate(event.target.value)}
              disabled={saving}
            />
          </div>
        </section>

        <section className="space-y-3">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <h3 className="text-sm font-semibold text-foreground">
              {t("pos.orders.exchange.orderItems")}
            </h3>
            <p className="text-xs text-muted-foreground">
              {t("pos.orders.exchange.orderItemsHint")}
            </p>
          </div>

          {visibleLines.length === 0 ? (
            <p className="rounded-xl border border-dashed border-border/70 px-4 py-6 text-center text-sm text-muted-foreground">
              {t("pos.orders.exchange.emptyItems")}
            </p>
          ) : (
            <ul className="divide-y divide-border/60 rounded-xl border border-border/70">
              {visibleLines.map((line) => (
                <li key={line.key} className="space-y-2 px-4 py-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium">{line.productName}</p>
                      {(() => {
                        const overage = exchangeStockOverages.find(
                          (entry) => entry.productId === line.productId,
                        );
                        if (!overage) return null;
                        return (
                          <span className="mt-1 inline-flex rounded-md border border-warning-foreground/25 bg-warning/60 px-1.5 py-0.5 text-[10px] font-medium text-warning-foreground">
                            {t("pos.sale.stockWarningBadge", {
                              stock: overage.stockQty,
                              projected: overage.projectedStock,
                            })}
                          </span>
                        );
                      })()}
                      {line.kind === "original" && (
                        <p className="text-xs text-muted-foreground">
                          {t("pos.orders.exchange.originalQty", {
                            qty: line.originalQty,
                          })}
                        </p>
                      )}
                      {line.kind === "new" && (
                        <p className="text-xs font-medium text-primary">
                          {t("pos.orders.exchange.newBadge")}
                        </p>
                      )}
                    </div>
                    <Button
                      type="button"
                      size="icon"
                      variant="ghost"
                      className="size-8 shrink-0 text-destructive"
                      onClick={() => removeLine(line.key)}
                    >
                      <Trash2 className="size-4" />
                    </Button>
                  </div>

                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                    <div>
                      <label className="text-[11px] text-muted-foreground">
                        {t("pos.sale.quantity")}
                      </label>
                      <div className="mt-1 flex items-center gap-1">
                        <Button
                          type="button"
                          size="icon"
                          variant="outline"
                          className="size-8"
                          disabled={line.quantity <= (line.kind === "original" ? 0 : 1)}
                          onClick={() => adjustLineQty(line.key, -1)}
                        >
                          <Minus className="size-3.5" />
                        </Button>
                        <Input
                          type="number"
                          min={line.kind === "original" ? 0 : 1}
                          value={line.quantity}
                          className="h-8 px-2 text-center"
                          onChange={(event) => {
                            const raw = Number(event.target.value);
                            const min = line.kind === "original" ? 0 : 1;
                            let next = Number.isFinite(raw) ? raw : min;
                            next = Math.max(min, next);
                            patchLine(line.key, { quantity: next });
                          }}
                        />
                        <Button
                          type="button"
                          size="icon"
                          variant="outline"
                          className="size-8"
                          onClick={() => adjustLineQty(line.key, 1)}
                        >
                          <Plus className="size-3.5" />
                        </Button>
                      </div>
                    </div>
                    <div>
                      <label className="text-[11px] text-muted-foreground">
                        {t("pos.sale.unitPrice")}
                      </label>
                      <Input
                        type="number"
                        min={0}
                        value={line.unitPrice}
                        onChange={(event) =>
                          patchLine(line.key, {
                            unitPrice: Math.max(0, Number(event.target.value) || 0),
                          })
                        }
                      />
                    </div>
                    <div>
                      <label className="text-[11px] text-muted-foreground">
                        {t("pos.sale.itemDiscount")}
                      </label>
                      <Input
                        type="number"
                        min={0}
                        value={line.discount}
                        onChange={(event) =>
                          patchLine(line.key, {
                            discount: Math.max(0, Number(event.target.value) || 0),
                          })
                        }
                      />
                    </div>
                    <div>
                      <label className="text-[11px] text-muted-foreground">
                        {t("pos.sale.lineTotal")}
                      </label>
                      <p className="flex h-10 items-center text-sm font-semibold tabular-nums">
                        {formatMoney(
                          Math.max(
                            line.quantity * line.unitPrice -
                              line.quantity * line.discount,
                            0,
                          ),
                        )}
                      </p>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}

          <ProductCombobox
            value={pickerProductId}
            selectedLabel={pickerLabel}
            onChange={(productId, product) => {
              setPickerProductId(productId);
              setPickerLabel(product.name);
              addProduct(productId, product);
            }}
            placeholder={t("pos.orders.exchange.addProduct")}
          />
        </section>

        <section className="space-y-3 rounded-xl border border-border/70 px-4 py-3">
          <h3 className="text-sm font-semibold text-foreground">
            {t("pos.orders.exchange.settlement")}
          </h3>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            <Field
              label={t("pos.sale.orderDiscount")}
              value={orderDiscount}
              onChange={setOrderDiscount}
            />
            <Field
              label={t("pos.orders.deliveryFee")}
              value={deliveryFee}
              onChange={setDeliveryFee}
            />
            <Field label={t("pos.orders.tax")} value={taxAmount} onChange={setTaxAmount} />
          </div>
          <div className="space-y-1 text-sm">
            <SettlementRow
              label={t("pos.sale.subtotal")}
              value={formatMoney(settlement.subtotal)}
            />
            {settlement.itemDiscount > 0 && (
              <SettlementRow
                label={t("pos.sale.itemDiscount")}
                value={`−${formatMoney(settlement.itemDiscount)}`}
              />
            )}
            <SettlementRow
              label={t("pos.orders.exchange.amountDue")}
              value={formatMoney(settlement.netTotal)}
              strong
            />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-muted-foreground">
                {t("pos.sale.paymentType")}
              </label>
              <Select
                value={paymentType}
                onChange={(event) =>
                  setPaymentType(event.target.value as PaymentType)
                }
              >
                {PAYMENT_OPTIONS.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </Select>
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-muted-foreground">
                {t("pos.sale.paidAmount")}
              </label>
              <div className="flex items-center gap-1">
                <Button
                  type="button"
                  size="icon"
                  variant="outline"
                  className="size-8 shrink-0"
                  disabled={paidNum <= 0}
                  onClick={() => adjustPaidAmount(-1)}
                >
                  <Minus className="size-3.5" />
                </Button>
                <Input
                  type="number"
                  min={0}
                  value={effectivePaidAmount}
                  className="h-8 text-center"
                  onChange={(event) => setPaidAmountManual(event.target.value)}
                />
                <Button
                  type="button"
                  size="icon"
                  variant="outline"
                  className="size-8 shrink-0"
                  onClick={() => adjustPaidAmount(1)}
                >
                  <Plus className="size-3.5" />
                </Button>
              </div>
              {changeAmount > 0 && (
                <p className="text-xs text-muted-foreground">
                  {t("pos.sale.change")}: {formatMoney(changeAmount)}
                </p>
              )}
              {balanceDue > 0 && (
                <p className="text-xs font-medium text-destructive">
                  {t("pos.orders.balanceDue")}: {formatMoney(balanceDue)}
                </p>
              )}
            </div>
          </div>
          <div className="space-y-1.5">
            <div className="flex items-end justify-between gap-2">
              <label className="text-xs font-semibold text-muted-foreground">
                {t("pos.sale.orderNotes")}
              </label>
              <span className="text-[11px] tabular-nums text-muted-foreground">
                {t("pos.sale.orderNotesCounter", {
                  count: notes.length,
                  max: ORDER_EDIT_NOTES_MAX_LENGTH,
                })}
              </span>
            </div>
            <Textarea
              rows={2}
              value={notes}
              maxLength={ORDER_EDIT_NOTES_MAX_LENGTH}
              onChange={(event) => setNotes(event.target.value)}
            />
          </div>
        </section>

        {validationError && (
          <p className="text-sm font-medium text-destructive">{validationError}</p>
        )}

        <div className="flex justify-end gap-2">
          <Button type="button" variant="outline" onClick={onClose} disabled={saving}>
            {t("pos.common.cancel")}
          </Button>
          <Button
            type="button"
            disabled={Boolean(validationError) || saving}
            onClick={handleSubmit}
          >
            {saving ? t("pos.common.loading") : t("pos.orders.exchange.submit")}
          </Button>
        </div>
      </div>
    </PosModal>
    <PosToaster toasts={toasts} onDismiss={dismiss} />
    </>
  );
}

function Field({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <div className="space-y-1">
      <label className="text-[11px] text-muted-foreground">{label}</label>
      <Input
        type="number"
        min={0}
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
    </div>
  );
}

function SettlementRow({
  label,
  value,
  strong,
}: {
  label: string;
  value: string;
  strong?: boolean;
}) {
  return (
    <div className="flex items-center justify-between">
      <span
        className={cn("text-muted-foreground", strong && "font-semibold text-foreground")}
      >
        {label}
      </span>
      <span
        className={cn(
          "font-medium tabular-nums text-foreground",
          strong && "text-base font-bold text-primary",
        )}
      >
        {value}
      </span>
    </div>
  );
}
