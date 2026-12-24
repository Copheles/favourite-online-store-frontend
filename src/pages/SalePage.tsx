import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslation } from "react-i18next";
import {
  CheckCircle2,
  Layers,
  Minus,
  PauseCircle,
  Pencil,
  Plus,
  ShoppingCart,
  Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PosModal } from "@/components/shared/pos/PosModal";
import { RestockModal } from "@/components/shared/pos/RestockModal";
import { OrderStatusBadge } from "@/components/shared/pos/OrderStatusBadge";
import { ReceiptTicket } from "@/components/receipt/ReceiptTicket";
import { printWhenFontsReady } from "@/lib/printWhenFontsReady";
import { preloadReceiptFonts } from "@/lib/receipt/preloadReceiptFonts";
import {
  LoadingState,
} from "@/components/shared/PageStates";
import { PosPageShell } from "@/components/shared/pos/PosPageShell";
import {
  SaleCheckoutPanel,
  SaleMobileCartBar,
} from "@/components/shared/pos/SaleCheckoutPanel";
import { SaleProductGrid } from "@/components/shared/pos/SaleProductGrid";
import { PosToaster, usePosToast } from "@/components/shared/pos/PosToast";
import { useBranch } from "@/hooks/useBranch";
import { useAuth } from "@/hooks/useAuth";
import { useSaleCartResize } from "@/hooks/useSaleCartResize";
import { getCustomer } from "@/apis/customer.api";
import { getProductById } from "@/apis/product.api";
import { useOrderReceipt } from "@/hooks/useOrders";
import { useCheckout } from "@/hooks/usePos";
import {
  applyLineEdit,
  calcLineTotal,
  calcNetTotal,
  cartLineShowsStockWarning,
  changeLineQuantityByDelta,
  findNewlyOverStockProductIds,
  getCartLineStockWarning,
  getLineDiscount,
  getLineEditPrefill,
  getLineFinalPrice,
  getUnitPrice,
  lineQuantity,
  lineTotal,
  mergeResumeCartProductRefresh,
  productDetailToPosProduct,
  refreshCartLinesWithProductCatalog,
  removeLine as removeCartLine,
  syncCartLineProducts,
  toCheckoutItems,
  type CartLine,
  type LineEditInput,
} from "@/lib/cart";
import { formatDateTime, formatMoney, toMoney, todayISO } from "@/lib/format";
import { getOrderNetTotal } from "@/lib/order";
import {
  clearPersistedCart,
  createDraftId,
  evaluateDraftsPersist,
  loadSaleDraftsSnapshot,
  loadPersistedCart,
  persistCart,
  persistSaleDraftsSnapshot,
  SALE_CLEAR_CART_EVENT,
  type DraftsPersistMarker,
  type SaleDraftsSnapshot,
  tryAddToCart,
  type SaleDraft,
} from "@/lib/sale";
import type { OrderDetail, PosProduct } from "@/types/api";
import {
  getCheckoutSchema,
  validatePaidAmount,
  type CheckoutFormValues,
} from "@/validation/checkout.validation";
import { queryKeys } from "@/lib/queryKeys";
import { cn } from "@/lib/utils";

const CART_PERSIST_DEBOUNCE_MS = 200;

export function SalePage() {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const { canRestock, currentBranchId } = useBranch();
  const { canWrite } = useAuth();
  const { toasts, showToast, dismiss } = usePosToast();
  const {
    saleLayoutRef,
    cartColumnRef,
    cartHeaderRef,
    cartListRef,
    listHeightPx,
    listRatio,
    cartWidthPx,
    widthRatio,
    minListRatio,
    maxListRatio,
    minWidthRatio,
    maxWidthRatio,
    startListResize,
    startWidthResize,
  } = useSaleCartResize();
  const [cart, setCart] = useState<CartLine[]>(() => loadPersistedCart());
  const cartRef = useRef<CartLine[]>(cart);
  useEffect(() => {
    cartRef.current = cart;
  }, [cart]);
  const [editingLineId, setEditingLineId] = useState<string | null>(null);
  const [draftsStorage, setDraftsStorage] =
    useState<SaleDraftsSnapshot>(loadSaleDraftsSnapshot);
  const drafts = draftsStorage.drafts;
  const [draftsOpen, setDraftsOpen] = useState(false);
  const [restockOpen, setRestockOpen] = useState(false);
  const [mobileView, setMobileView] = useState<"products" | "cart">("products");
  const [completedOrder, setCompletedOrder] = useState<OrderDetail | null>(
    null,
  );
  const [selectedCustomerName, setSelectedCustomerName] = useState("");
  const stockWarningToastShown = useRef(new Set<string>());
  const catalogProductsRef = useRef(new Map<string, PosProduct>());
  const draftsPersistMarkerRef = useRef<DraftsPersistMarker>({ kind: "initial" });

  useEffect(() => {
    preloadReceiptFonts();
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      persistCart(cart);
    }, CART_PERSIST_DEBOUNCE_MS);
    return () => window.clearTimeout(timer);
  }, [cart]);

  useEffect(() => {
    const decision = evaluateDraftsPersist(
      draftsStorage.drafts,
      draftsPersistMarkerRef.current,
    );
    draftsPersistMarkerRef.current = decision.marker;
    if (!decision.shouldPersist) return;

    const toPersist: SaleDraftsSnapshot = {
      drafts: draftsStorage.drafts,
      orphanEntries: draftsStorage.orphanEntries,
      corruptRaw: null,
    };
    persistSaleDraftsSnapshot(toPersist);
  }, [draftsStorage]);

  useEffect(() => {
    function handleClearCartEvent() {
      cartRef.current = [];
      setCart([]);
      clearPersistedCart();
      stockWarningToastShown.current.clear();
      showToast("info", t("pos.sale.cartCleared"));
    }
    window.addEventListener(SALE_CLEAR_CART_EVENT, handleClearCartEvent);
    return () => {
      window.removeEventListener(SALE_CLEAR_CART_EVENT, handleClearCartEvent);
    };
  }, [t, showToast]);

  const checkoutMutation = useCheckout();
  const checkoutSchema = useMemo(() => getCheckoutSchema(t), [t]);

  const form = useForm<CheckoutFormValues>({
    resolver: zodResolver(checkoutSchema),
    defaultValues: {
      customerId: "",
      status: "COMPLETED",
      paymentType: "CASH",
      paidAmount: 0,
      orderDiscount: 0,
      deliveryFee: 0,
      orderDate: todayISO(),
      notes: "",
    },
  });

  const applyCartUpdate = useCallback(
    (nextLines: CartLine[]) => {
      const previous = cartRef.current;
      cartRef.current = nextLines;
      setCart(nextLines);
      const newlyOver = findNewlyOverStockProductIds(previous, nextLines);
      for (const productId of newlyOver) {
        if (stockWarningToastShown.current.has(productId)) continue;
        stockWarningToastShown.current.add(productId);
        const line = nextLines.find((entry) => entry.product.productId === productId);
        if (!line) continue;
        const warning = getCartLineStockWarning(line, nextLines);
        if (!warning) continue;
        showToast(
          "info",
          t("pos.sale.stockWarningToast", {
            name: line.product.name,
            stock: warning.stockQty,
            projected: warning.projectedStock,
          }),
        );
      }
    },
    [showToast, t],
  );

  const resetStockWarningToasts = useCallback(() => {
    stockWarningToastShown.current.clear();
  }, []);

  const handleCatalogProductsChange = useCallback(
    (products: readonly PosProduct[]) => {
      const map = new Map(products.map((item) => [item.productId, item]));
      catalogProductsRef.current = map;
      const synced = syncCartLineProducts(cartRef.current, map);
      if (synced !== cartRef.current) {
        cartRef.current = synced;
        setCart(synced);
      }
    },
    [],
  );

  const resolveCartProductSnapshots = useCallback(
    async (lines: CartLine[]) => {
      return refreshCartLinesWithProductCatalog(
        lines,
        catalogProductsRef.current,
        async (productId) => {
          try {
            const detail = await getProductById(
              productId,
              currentBranchId ?? undefined,
            );
            return productDetailToPosProduct(detail);
          } catch {
            return null;
          }
        },
      );
    },
    [currentBranchId],
  );

  const addProductToCart = useCallback(
    (product: PosProduct) => {
      if (!canWrite) {
        showToast("info", t("pos.sale.readOnlyCheckout"));
        return;
      }
      const { lines } = tryAddToCart(cartRef.current, product);
      applyCartUpdate(lines);
    },
    [applyCartUpdate, canWrite, t, showToast],
  );

  const handleRestockOpen = useCallback(() => {
    setRestockOpen(true);
  }, []);

  const handleCustomerChange = useCallback(
    (customer: { name: string } | undefined) => {
      setSelectedCustomerName(customer?.name ?? "");
    },
    [],
  );

  function updateQty(lineId: string, delta: number) {
    const line = cartRef.current.find((entry) => entry.id === lineId);
    if (!line) return;
    applyCartUpdate(changeLineQuantityByDelta(cartRef.current, lineId, delta));
  }

  function removeLine(lineId: string) {
    const nextCart = removeCartLine(cartRef.current, lineId);
    cartRef.current = nextCart;
    setCart(nextCart);
  }

  function handleClearCart() {
    cartRef.current = [];
    setCart([]);
    clearPersistedCart();
    resetStockWarningToasts();
    showToast("info", t("pos.sale.cartCleared"));
  }

  function handleSaveLineEdit(lineId: string, input: LineEditInput) {
    const existing = cartRef.current.find((line) => line.id === lineId);
    if (!existing) {
      setEditingLineId(null);
      return;
    }

    const { lines: nextCart, changed, merged } = applyLineEdit(
      cartRef.current,
      lineId,
      input,
    );
    if (!changed) {
      setEditingLineId(null);
      return;
    }

    applyCartUpdate(nextCart);
    if (merged) {
      showToast("info", t("pos.sale.mergedWithExistingLine"));
    }
    setEditingLineId(null);
  }

  const editingLine = useMemo(
    () => cart.find((line) => line.id === editingLineId) ?? null,
    [cart, editingLineId],
  );

  function buildDraftFromCurrent(): SaleDraft | null {
    if (cartRef.current.length === 0) return null;
    const values = form.getValues();
    const label =
      values.customerId && selectedCustomerName.trim()
        ? selectedCustomerName.trim()
        : t("pos.sale.draftLabel", {
            time: formatDateTime(new Date().toISOString()),
          });
    return {
      id: createDraftId(),
      label,
      createdAt: Date.now(),
      lines: cartRef.current,
      checkout: {
        customerId: values.customerId || "",
        status: values.status,
        paymentType: values.paymentType,
        paidAmount: values.paidAmount || 0,
        orderDiscount: values.orderDiscount || 0,
        deliveryFee: values.deliveryFee || 0,
        orderDate: values.orderDate || todayISO(),
        notes: values.notes?.trim() || "",
      },
    };
  }

  function resetCartAndForm() {
    cartRef.current = [];
    setCart([]);
    clearPersistedCart();
    resetStockWarningToasts();
    form.reset({
      customerId: "",
      status: "COMPLETED",
      paymentType: "CASH",
      paidAmount: 0,
      orderDiscount: 0,
      deliveryFee: 0,
      orderDate: todayISO(),
      notes: "",
    });
    setSelectedCustomerName("");
  }

  function handleHoldOrder() {
    const draft = buildDraftFromCurrent();
    if (!draft) return;
    setDraftsStorage((prev) => ({
      ...prev,
      drafts: [draft, ...prev.drafts],
      corruptRaw: null,
    }));
    resetCartAndForm();
    showToast("success", t("pos.sale.held"));
  }

  function handleResumeDraft(id: string) {
    const draft = drafts.find((d) => d.id === id);
    if (!draft) return;

    const currentDraft = buildDraftFromCurrent();
    setDraftsStorage((prev) => {
      const withoutResumed = prev.drafts.filter((d) => d.id !== id);
      const nextDrafts = currentDraft
        ? [currentDraft, ...withoutResumed]
        : withoutResumed;
      return { ...prev, drafts: nextDrafts, corruptRaw: null };
    });

    resetStockWarningToasts();
    const resumedLines = draft.lines;
    cartRef.current = resumedLines;
    setCart(resumedLines);
    const cartBeforeFetch = resumedLines;
    void resolveCartProductSnapshots(resumedLines).then((refreshed) => {
      const next = mergeResumeCartProductRefresh(
        cartBeforeFetch,
        cartRef.current,
        refreshed,
      );
      if (next !== cartRef.current) {
        cartRef.current = next;
        setCart(next);
      }
    });
    form.reset({
      customerId: draft.checkout.customerId,
      status: draft.checkout.status ?? "COMPLETED",
      paymentType: draft.checkout.paymentType,
      paidAmount: draft.checkout.paidAmount,
      orderDiscount: draft.checkout.orderDiscount,
      deliveryFee: draft.checkout.deliveryFee || 0,
      orderDate: draft.checkout.orderDate || todayISO(),
      notes: draft.checkout.notes,
    });
    if (draft.checkout.customerId) {
      void getCustomer(draft.checkout.customerId, currentBranchId ?? undefined)
        .then((customer) => setSelectedCustomerName(customer.name))
        .catch(() => setSelectedCustomerName(""));
    } else {
      setSelectedCustomerName("");
    }
    setDraftsOpen(false);
    showToast("info", t("pos.sale.draftResumed"));
  }

  function handleDeleteDraft(id: string) {
    setDraftsStorage((prev) => ({
      ...prev,
      drafts: prev.drafts.filter((d) => d.id !== id),
      corruptRaw: null,
    }));
    showToast("info", t("pos.sale.draftDeleted"));
  }

  const cartItemCount = useMemo(
    () => cart.reduce((sum, line) => sum + lineQuantity(line), 0),
    [cart],
  );

  function onCheckout(values: CheckoutFormValues) {
    if (cart.length === 0) return;

    const netTotal = calcNetTotal(
      cart,
      values.orderDiscount || 0,
      values.deliveryFee || 0,
    );
    const paidError = validatePaidAmount(
      values.paidAmount,
      netTotal,
      values.customerId,
      t,
    );
    if (paidError) {
      form.setError(values.customerId ? "paidAmount" : "customerId", {
        type: "manual",
        message: paidError,
      });
      return;
    }

    const isFutureOrderDate = Boolean(
      values.orderDate && values.orderDate > todayISO(),
    );
    checkoutMutation.mutate(
      {
        customerId: values.customerId || null,
        items: toCheckoutItems(cart),
        status: isFutureOrderDate ? "COMPLETED" : values.status,
        paymentType: values.paymentType,
        paidAmount: values.paidAmount,
        orderDiscount: values.orderDiscount || 0,
        deliveryFee: values.deliveryFee || 0,
        orderDate: values.orderDate || todayISO(),
        notes: values.notes?.trim() || null,
      },
      {
        onSuccess: (order) => {
          setCompletedOrder(order);
          cartRef.current = [];
          setCart([]);
          clearPersistedCart();
          resetStockWarningToasts();
          form.reset({
            customerId: "",
            status: "COMPLETED",
            paymentType: "CASH",
            paidAmount: 0,
            orderDiscount: 0,
            deliveryFee: 0,
            orderDate: todayISO(),
            notes: "",
          });
        },
      },
    );
  }

  if (completedOrder) {
    return (
      <SaleSuccessScreen
        order={completedOrder}
        onNewSale={() => setCompletedOrder(null)}
      />
    );
  }

  return (
    <>
      <PosPageShell
        ref={saleLayoutRef}
        fullHeight
        className="flex h-full min-h-0 flex-col overflow-hidden lg:flex-row"
      >
        <div className="shrink-0 border-b border-border bg-card p-2 lg:hidden">
          <div className="flex gap-1 rounded-xl bg-muted/60 p-1" role="tablist">
          <button
            type="button"
            onClick={() => setMobileView("products")}
            className={cn(
              "flex-1 rounded-lg px-3 py-2 text-sm font-semibold transition-colors",
              mobileView === "products"
                ? "bg-card text-primary shadow-sm ring-1 ring-border/60"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            {t("pos.sale.tabProducts")}
          </button>
          <button
            type="button"
            onClick={() => setMobileView("cart")}
            className={cn(
              "flex flex-1 items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-sm font-semibold transition-colors",
              mobileView === "cart"
                ? "bg-card text-primary shadow-sm ring-1 ring-border/60"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            {t("pos.sale.cart")}
            {cartItemCount > 0 && (
              <span
                className={cn(
                  "inline-flex min-w-4 items-center justify-center rounded-full px-1 text-[11px] font-semibold leading-none",
                  "bg-primary text-primary-foreground",
                )}
              >
                {cartItemCount}
              </span>
            )}
          </button>
          </div>
        </div>

        <div
          ref={cartColumnRef}
          className={cn(
            "min-h-0 w-full flex-col overflow-hidden border-b border-border bg-card lg:h-full lg:w-[var(--sale-cart-width)] lg:max-w-[var(--sale-cart-width)] lg:basis-[var(--sale-cart-width)] lg:shrink-0 lg:flex-col lg:border-b-0 lg:border-r",
            mobileView === "cart" ? "flex max-lg:flex-1" : "hidden lg:flex",
          )}
          style={
            {
              "--sale-cart-width":
                cartWidthPx > 0
                  ? `${cartWidthPx}px`
                  : `${Math.round(widthRatio * 100)}%`,
            } as React.CSSProperties
          }
        >
          <div
            ref={cartHeaderRef}
            className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-border/60 px-4 py-2.5 sm:px-5"
          >
            <p className="min-w-0 truncate text-sm">
              <span className="font-medium text-foreground">
                {t("pos.sale.cart")}
              </span>
              <span className="text-muted-foreground">
                {" "}
                · {t("pos.sale.cartItems", { count: cartItemCount })}
              </span>
            </p>

            <div className="flex shrink-0 items-center gap-1.5">
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-8 gap-1.5"
                onClick={() => setDraftsOpen(true)}
              >
                <Layers className="size-3.5" />
                {t("pos.sale.drafts")}
                {drafts.length > 0 && (
                  <span className="ml-0.5 inline-flex min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[11px] font-semibold leading-none text-primary-foreground">
                    {drafts.length}
                  </span>
                )}
              </Button>

              {cart.length > 0 && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="h-8 gap-1.5"
                  onClick={handleHoldOrder}
                >
                  <PauseCircle className="size-3.5" />
                  {t("pos.sale.hold")}
                </Button>
              )}

              {cart.length > 0 && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="h-8 gap-1.5 border-destructive/30 text-destructive hover:bg-destructive/10 hover:text-destructive"
                  onClick={handleClearCart}
                >
                  <Trash2 className="size-3.5" />
                  {t("pos.sale.clearCart")}
                </Button>
              )}
            </div>
          </div>

          <div
            ref={cartListRef}
            className={cn(
              "flex shrink-0 flex-col overflow-hidden px-4 py-3 sm:px-5",
              listHeightPx <= 0 && "min-h-0 flex-[0.58]",
            )}
            style={listHeightPx > 0 ? { height: listHeightPx } : undefined}
          >
            <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-xl border border-border/70 bg-card">
              {cart.length === 0 ? (
                <SaleCartEmpty />
              ) : (
                <>
                  <div
                    className="grid shrink-0 grid-cols-[minmax(0,1fr)_104px_72px_32px] items-center gap-2 border-b border-border/70 bg-muted/50 px-3 py-2.5 text-[11px] font-semibold uppercase tracking-[0.08em] text-muted-foreground sm:grid-cols-[minmax(0,1fr)_112px_80px_36px] sm:px-3.5"
                    role="row"
                  >
                    <span>{t("pos.stock.product")}</span>
                    <span className="text-center">{t("pos.stock.qty")}</span>
                    <span className="text-right">{t("pos.sale.total")}</span>
                    <span className="sr-only">{t("pos.common.delete")}</span>
                  </div>

                  <div className="min-h-0 flex-1 overflow-y-auto">
                    {cart.map((line) => (
                      <div
                        key={line.id}
                        className="grid grid-cols-[minmax(0,1fr)_104px_72px_32px] items-center gap-2 border-b border-border/50 px-3 py-2.5 transition-colors last:border-b-0 hover:bg-muted/30 sm:grid-cols-[minmax(0,1fr)_112px_80px_36px] sm:px-3.5"
                      >
                        <button
                          type="button"
                          onClick={() => setEditingLineId(line.id)}
                          className="group flex min-w-0 items-center gap-1.5 rounded-md py-0.5 pr-1 text-left transition-colors hover:text-primary"
                          title={t("pos.sale.editItem")}
                        >
                          <span className="min-w-0">
                            <span className="flex items-center gap-1">
                              <span className="truncate text-sm font-medium text-foreground group-hover:text-primary">
                                {line.product.name}
                              </span>
                              <Pencil className="size-3 shrink-0 text-muted-foreground/60 group-hover:text-primary" />
                            </span>
                            <span className="mt-0.5 flex flex-col gap-0.5 text-xs tabular-nums text-muted-foreground">
                              <span className="flex items-center gap-1.5">
                                {formatMoney(getLineFinalPrice(line))}
                                {getLineDiscount(line) > 0 && (
                                  <span className="text-[11px] text-muted-foreground/70 line-through">
                                    {formatMoney(getUnitPrice(line))}
                                  </span>
                                )}
                              </span>
                              {cartLineShowsStockWarning(line, cart) && (
                                <span className="inline-flex w-fit rounded-md border border-warning-foreground/25 bg-warning/60 px-1.5 py-0.5 text-[10px] font-medium text-warning-foreground">
                                  {t("pos.sale.stockWarningBadge", {
                                    stock:
                                      getCartLineStockWarning(line, cart)
                                        ?.stockQty ?? 0,
                                    projected:
                                      getCartLineStockWarning(line, cart)
                                        ?.projectedStock ?? 0,
                                  })}
                                </span>
                              )}
                            </span>
                          </span>
                        </button>

                        <div className="flex items-center justify-center gap-1">
                          <Button
                            type="button"
                            size="icon"
                            variant="outline"
                            className="size-8 rounded-md"
                            onClick={() => updateQty(line.id, -1)}
                          >
                            <Minus className="size-3.5" />
                          </Button>
                          <span className="min-w-6 text-center text-sm font-semibold tabular-nums">
                            {lineQuantity(line)}
                          </span>
                          <Button
                            type="button"
                            size="icon"
                            variant="outline"
                            className="size-8 rounded-md"
                            onClick={() => updateQty(line.id, 1)}
                          >
                            <Plus className="size-3.5" />
                          </Button>
                        </div>

                        <p className="text-right text-sm font-semibold tabular-nums">
                          {formatMoney(calcLineTotal(line))}
                        </p>

                        <div className="flex justify-end">
                          <Button
                            type="button"
                            size="icon"
                            variant="ghost"
                            className="size-8 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                            onClick={() => removeLine(line.id)}
                          >
                            <Trash2 className="size-3.5" />
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>
          </div>

          <div
            role="separator"
            aria-orientation="horizontal"
            aria-valuemin={Math.round(minListRatio * 100)}
            aria-valuemax={Math.round(maxListRatio * 100)}
            aria-valuenow={Math.round(listRatio * 100)}
            aria-label={t("pos.sale.resizeCartList")}
            onPointerDown={startListResize}
            className="group flex h-2.5 shrink-0 cursor-ns-resize touch-none select-none items-center justify-center border-y border-border/60 bg-muted/20 hover:bg-muted/40 active:bg-muted/50"
          >
            <span className="h-1 w-10 rounded-full bg-border transition-colors group-hover:bg-muted-foreground/50" />
          </div>

          <SaleCheckoutPanel
            form={form}
            cart={cart}
            checkoutMutation={checkoutMutation}
            onSubmit={onCheckout}
            onCustomerChange={handleCustomerChange}
          />
        </div>

        <div
          role="separator"
          aria-orientation="vertical"
          aria-valuemin={Math.round(minWidthRatio * 100)}
          aria-valuemax={Math.round(maxWidthRatio * 100)}
          aria-valuenow={Math.round(widthRatio * 100)}
          aria-label={t("pos.sale.resizeCartWidth")}
          onPointerDown={startWidthResize}
          className="group hidden h-full w-2.5 shrink-0 cursor-ew-resize touch-none select-none items-center justify-center border-x border-border/60 bg-muted/20 hover:bg-muted/40 active:bg-muted/50 lg:flex"
        >
          <span className="h-10 w-1 rounded-full bg-border transition-colors group-hover:bg-muted-foreground/50" />
        </div>

        <SaleProductGrid
          canRestock={canRestock}
          onAddProduct={addProductToCart}
          onRestock={handleRestockOpen}
          onCatalogProductsChange={handleCatalogProductsChange}
          className={
            mobileView === "products" ? "flex" : "hidden lg:flex"
          }
        />

        {mobileView === "products" && cart.length > 0 && (
          <SaleMobileCartBar
            cart={cart}
            form={form}
            cartItemCount={cartItemCount}
            onViewCart={() => setMobileView("cart")}
          />
        )}
      </PosPageShell>
      {editingLine && (
        <CartItemEditModal
          line={editingLine}
          onClose={() => setEditingLineId(null)}
          onSave={(patch) => handleSaveLineEdit(editingLine.id, patch)}
        />
      )}
      {draftsOpen && (
        <DraftsModal
          drafts={drafts}
          onClose={() => setDraftsOpen(false)}
          onResume={handleResumeDraft}
          onDelete={handleDeleteDraft}
        />
      )}
      {canRestock && restockOpen && (
        <RestockModal
          onClose={() => setRestockOpen(false)}
          onSuccess={() => {
            showToast("success", t("pos.stock.restockSuccess"));
            void queryClient.invalidateQueries({ queryKey: queryKeys.pos.all });
          }}
        />
      )}
      <PosToaster toasts={toasts} onDismiss={dismiss} />
    </>
  );
}

function CartItemEditModal({
  line,
  onClose,
  onSave,
}: {
  line: CartLine;
  onClose: () => void;
  onSave: (input: LineEditInput) => void;
}) {
  const { t } = useTranslation();
  const prefill = useMemo(() => getLineEditPrefill(line), [line]);
  const [quantity, setQuantity] = useState(String(lineQuantity(line)));
  const [unitPrice, setUnitPrice] = useState(String(prefill.unitPrice));
  const [discount, setDiscount] = useState(String(prefill.discount));

  const qtyNum = Math.floor(Number(quantity));
  const priceNum = Number(unitPrice);
  const discountNum = Number(discount);

  const qtyError =
    !Number.isFinite(qtyNum) || qtyNum < 1
      ? t("pos.sale.editQtyMin")
      : null;
  const priceError =
    !Number.isFinite(priceNum) || priceNum < 0
      ? t("pos.validation.minZero")
      : null;
  const discountError =
    !Number.isFinite(discountNum) || discountNum < 0
      ? t("pos.validation.minZero")
      : discountNum > priceNum
        ? t("pos.sale.editDiscountTooHigh")
        : null;

  const hasError = Boolean(qtyError || priceError || discountError);
  const previewLineTotal = useMemo(() => {
    if (hasError || qtyNum < 1) return 0;
    return lineTotal({
      ...line,
      quantity: qtyNum,
      unitPrice: priceNum,
      discount: discountNum,
    });
  }, [line, qtyNum, priceNum, discountNum, hasError]);

  function handleSubmit() {
    if (hasError) return;
    onSave({
      quantity: qtyNum,
      unitPrice: priceNum,
      discount: discountNum,
      initialUnitPrice: prefill.unitPrice,
      initialDiscount: prefill.discount,
    });
  }

  return (
    <PosModal
      title={t("pos.sale.editItem")}
      description={line.product.name}
      onClose={onClose}
      closeLabel={t("pos.sale.cancel")}
    >
      <div className="mt-4 space-y-4">
        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-muted-foreground">
            {t("pos.sale.quantity")}
          </label>
          <Input
            type="number"
            min={1}
            value={quantity}
            onChange={(e) => setQuantity(e.target.value)}
            autoFocus
          />
          {qtyError && (
            <p className="text-xs font-medium text-destructive">{qtyError}</p>
          )}
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-muted-foreground">
            {t("pos.sale.unitPrice")}
          </label>
          <Input
            type="number"
            min={0}
            value={unitPrice}
            onChange={(e) => setUnitPrice(e.target.value)}
          />
          {priceError && (
            <p className="text-xs font-medium text-destructive">{priceError}</p>
          )}
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-muted-foreground">
            {t("pos.sale.itemDiscount")}
          </label>
          <Input
            type="number"
            min={0}
            value={discount}
            onChange={(e) => setDiscount(e.target.value)}
          />
          {discountError && (
            <p className="text-xs font-medium text-destructive">
              {discountError}
            </p>
          )}
        </div>

        <div className="flex items-center justify-between rounded-lg border border-border/60 bg-muted/30 px-3 py-2 text-sm">
          <span className="text-muted-foreground">{t("pos.sale.lineTotal")}</span>
          <span className="font-semibold tabular-nums">
            {formatMoney(previewLineTotal)}
          </span>
        </div>

        <div className="flex justify-end gap-2 pt-1">
          <Button type="button" variant="outline" onClick={onClose}>
            {t("pos.sale.cancel")}
          </Button>
          <Button type="button" disabled={hasError} onClick={handleSubmit}>
            {t("pos.sale.save")}
          </Button>
        </div>
      </div>
    </PosModal>
  );
}

function DraftsModal({
  drafts,
  onClose,
  onResume,
  onDelete,
}: {
  drafts: SaleDraft[];
  onClose: () => void;
  onResume: (id: string) => void;
  onDelete: (id: string) => void;
}) {
  const { t } = useTranslation();

  return (
    <PosModal
      title={t("pos.sale.drafts")}
      onClose={onClose}
      closeLabel={t("pos.sale.cancel")}
    >
      <div className="mt-4">
        {drafts.length === 0 ? (
          <p className="rounded-lg border border-dashed border-border/70 px-4 py-10 text-center text-sm text-muted-foreground">
            {t("pos.sale.noDrafts")}
          </p>
        ) : (
          <ul className="space-y-2">
            {drafts.map((draft) => {
              const itemCount = draft.lines.reduce(
                (sum, line) => sum + lineQuantity(line),
                0,
              );
              const total = calcNetTotal(
                draft.lines,
                draft.checkout.orderDiscount,
                draft.checkout.deliveryFee || 0,
              );
              return (
                <li
                  key={draft.id}
                  className="flex items-center gap-3 rounded-lg border border-border/70 bg-card px-3 py-2.5"
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-foreground">
                      {draft.label}
                    </p>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      {t("pos.sale.cartItems", { count: itemCount })} ·{" "}
                      {formatMoney(total)} ·{" "}
                      {formatDateTime(
                        new Date(draft.createdAt).toISOString(),
                      )}
                    </p>
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    className="h-8 shrink-0"
                    onClick={() => onResume(draft.id)}
                  >
                    {t("pos.sale.resume")}
                  </Button>
                  <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    className="size-8 shrink-0 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                    onClick={() => onDelete(draft.id)}
                  >
                    <Trash2 className="size-3.5" />
                  </Button>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </PosModal>
  );
}

function SaleCartEmpty() {
  const { t } = useTranslation();

  return (
    <div className="flex flex-1 flex-col items-center justify-center px-6 py-14 text-center">
      <div className="flex size-14 items-center justify-center rounded-2xl border border-border/70 bg-muted/40">
        <ShoppingCart
          className="size-6 text-muted-foreground"
          strokeWidth={1.75}
        />
      </div>
      <p className="mt-4 text-sm font-medium text-foreground">
        {t("pos.sale.emptyCart")}
      </p>
      <p className="mt-1.5 max-w-[220px] text-xs leading-relaxed text-muted-foreground">
        {t("pos.sale.emptyCartHint")}
      </p>
    </div>
  );
}

function SaleSuccessScreen({
  order,
  onNewSale,
}: {
  order: OrderDetail;
  onNewSale: () => void;
}) {
  const { t } = useTranslation();
  const { toasts, showToast, dismiss } = usePosToast();
  const handlePrintReceipt = useCallback(() => {
    void printWhenFontsReady().catch(() => {
      showToast("error", t("pos.orders.printFailed"));
    });
  }, [showToast, t]);
  const receiptQuery = useOrderReceipt(order.id);
  const netTotal = getOrderNetTotal(order);
  const changeAmount = toMoney(order.payment?.changeAmount);

  return (
    <>
      <PosPageShell>
      <div className="mx-auto max-w-2xl">
        <div className="overflow-hidden rounded-2xl border border-border/70 bg-card shadow-card">
          <div className="flex flex-col items-center border-b border-border/60 bg-success/40 px-6 py-7 text-center dark:bg-success/60">
            <div className="flex size-14 items-center justify-center rounded-full bg-card shadow-sm ring-1 ring-success-foreground/15">
              <CheckCircle2 className="size-8 text-success-foreground" strokeWidth={1.75} aria-hidden />
            </div>
            <h2 className="mt-3 text-xl font-bold tracking-tight text-foreground sm:text-2xl">
              {t("pos.sale.successTitle")}
            </h2>
            <p className="mt-1 text-sm tabular-nums text-muted-foreground">
              {order.orderNumber} · {order.invoiceNumber}
            </p>
          </div>
        <div className="p-5 sm:p-6">
          <div className="space-y-2.5 text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">
                {t("pos.orders.orderId")}
              </span>
              <span className="font-semibold tabular-nums">
                {order.orderNumber}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">
                {t("pos.orders.dailySerial")}
              </span>
              <span className="font-semibold tabular-nums">
                #{order.dailySerial ?? "-"}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">
                {t("pos.orders.invoice")}
              </span>
              <span className="font-medium">{order.invoiceNumber}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">
                {t("pos.orders.status")}
              </span>
              <OrderStatusBadge status={order.status} />
            </div>
            <div className="my-1 h-px bg-border/60" />
            <div className="flex items-center justify-between">
              <span className="font-medium text-foreground">{t("pos.sale.total")}</span>
              <span className="text-xl font-bold tabular-nums text-primary">
                {formatMoney(netTotal)}
              </span>
            </div>
            {changeAmount > 0 && (
              <div className="flex justify-between text-success-foreground">
                <span>{t("pos.sale.change")}</span>
                <span className="font-bold">{formatMoney(changeAmount)}</span>
              </div>
            )}
            {order.notes?.trim() && (
              <div className="rounded-lg border border-border/60 bg-muted/30 px-3 py-2">
                <p className="text-xs font-semibold text-muted-foreground">
                  {t("pos.sale.orderNotes")}
                </p>
                <p className="mt-1 whitespace-pre-wrap text-sm text-foreground">
                  {order.notes}
                </p>
              </div>
            )}
          </div>

          {receiptQuery.isLoading && (
            <div className="mt-4">
              <LoadingState label={t("pos.common.loading")} />
            </div>
          )}

          {receiptQuery.data && (
            <div className="mt-4">
              <ReceiptTicket receipt={receiptQuery.data} />
            </div>
          )}

          <div className="mt-6 grid gap-2 sm:grid-cols-2">
            <Button
              variant="outline"
              onClick={handlePrintReceipt}
              disabled={!receiptQuery.data}
            >
              {t("pos.orders.print")}
            </Button>
            <Button onClick={onNewSale}>{t("pos.sale.newSale")}</Button>
          </div>
          {receiptQuery.data && (
            <p className="mt-2 text-center text-xs text-muted-foreground whitespace-pre-line">
              {t("pos.settings.receiptPrintDialogHint")}
            </p>
          )}
        </div>
        </div>
      </div>
    </PosPageShell>
      <PosToaster toasts={toasts} onDismiss={dismiss} />
    </>
  );
}
