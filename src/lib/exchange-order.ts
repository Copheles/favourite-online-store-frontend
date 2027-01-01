import { toISODateString, toMoney } from "@/lib/format";
import { getOrderCustomerId, getOrderDate, getOrderTotals } from "@/lib/order";
import type { ExchangeOrderInput, OrderDetail, PosProduct } from "@/types/api";

export type ExchangeCartLine =
  | {
      kind: "original";
      key: string;
      orderItemId: string;
      productId: string;
      productName: string;
      stockQty?: number;
      originalQty: number;
      originalUnitPrice: number;
      originalDiscount: number;
      quantity: number;
      unitPrice: number;
      discount: number;
      removed: boolean;
    }
  | {
      kind: "new";
      key: string;
      productId: string;
      productName: string;
      stockQty?: number;
      quantity: number;
      unitPrice: number;
      discount: number;
    };

export type ExchangeFormSnapshot = {
  customerId: string;
  orderDiscount: number;
  deliveryFee: number;
  taxAmount: number;
  paidAmount: number;
  notes: string;
  /** YYYY-MM-DD */
  orderDate?: string;
};

export type ExchangeLineMatchKey = {
  productId: string;
  unitPrice: number;
  discount: number;
};

export type ExchangeStockOverage = {
  productId: string;
  originalQty: number;
  activeQty: number;
  netIncrease: number;
  stockQty: number;
  projectedStock: number;
};

function roundMoney(value: number): number {
  return Math.round(value * 100) / 100;
}

export function createExchangeLineId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `line-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export function exchangeLineMatchKey(line: ExchangeLineMatchKey): string {
  return `${line.productId}:${toMoney(line.unitPrice)}:${toMoney(line.discount)}`;
}

export function getCatalogUnitPrice(product: PosProduct): number {
  return toMoney(product.sellingPrice);
}

export function getCatalogDiscount(product: PosProduct): number {
  return toMoney(product.discount);
}

export function isActiveExchangeLine(line: ExchangeCartLine): boolean {
  return line.kind === "new" || !line.removed;
}

export function createExchangeCartFromOrder(order: OrderDetail): ExchangeCartLine[] {
  return order.items.map((item) => ({
    kind: "original" as const,
    key: item.id,
    orderItemId: item.id,
    productId: item.productId,
    productName: item.productName,
    originalQty: item.quantity,
    originalUnitPrice: toMoney(item.unitPrice),
    originalDiscount: toMoney(item.discount),
    quantity: item.quantity,
    unitPrice: toMoney(item.unitPrice),
    discount: toMoney(item.discount),
    removed: false,
  }));
}

function activeLines(lines: ExchangeCartLine[]): ExchangeCartLine[] {
  return lines.filter(isActiveExchangeLine);
}

export function totalExchangeProductQty(
  lines: ExchangeCartLine[],
  productId: string,
): number {
  return activeLines(lines)
    .filter((line) => line.productId === productId)
    .reduce((sum, line) => sum + line.quantity, 0);
}

export function syncExchangeLineStock(
  lines: ExchangeCartLine[],
  stockByProductId: ReadonlyMap<string, number>,
): ExchangeCartLine[] {
  let changed = false;
  const next = lines.map((line) => {
    const stockQty = stockByProductId.get(line.productId);
    if (stockQty === undefined || line.stockQty === stockQty) {
      return line;
    }
    changed = true;
    return { ...line, stockQty };
  });
  return changed ? next : lines;
}

export function sumOriginalOrderQtyByProduct(
  lines: ExchangeCartLine[],
): Map<string, number> {
  const map = new Map<string, number>();
  for (const line of lines) {
    if (line.kind !== "original") continue;
    map.set(
      line.productId,
      (map.get(line.productId) ?? 0) + line.originalQty,
    );
  }
  return map;
}

export function exchangeNetQtyIncreaseByProduct(
  lines: ExchangeCartLine[],
  productId: string,
): number {
  const originalQty = sumOriginalOrderQtyByProduct(lines).get(productId) ?? 0;
  const activeQty = totalExchangeProductQty(lines, productId);
  return activeQty - originalQty;
}

export function getExchangeStockOverages(
  lines: ExchangeCartLine[],
): ExchangeStockOverage[] {
  const originalByProduct = sumOriginalOrderQtyByProduct(lines);
  const stockByProduct = new Map<string, number>();
  for (const line of lines) {
    if (line.stockQty === undefined) continue;
    stockByProduct.set(line.productId, line.stockQty);
  }

  const productIds = new Set<string>();
  for (const line of lines) {
    productIds.add(line.productId);
  }

  const overages: ExchangeStockOverage[] = [];
  for (const productId of productIds) {
    const stockQty = stockByProduct.get(productId);
    if (stockQty === undefined) continue;

    const originalQty = originalByProduct.get(productId) ?? 0;
    const activeQty = totalExchangeProductQty(lines, productId);
    const netIncrease = activeQty - originalQty;
    if (netIncrease <= 0) continue;
    if (netIncrease <= stockQty) continue;

    overages.push({
      productId,
      originalQty,
      activeQty,
      netIncrease,
      stockQty,
      projectedStock: stockQty - netIncrease,
    });
  }
  return overages;
}

export function findNewlyOverStockExchangeProductIds(
  previous: ExchangeCartLine[],
  next: ExchangeCartLine[],
): string[] {
  const prev = new Set(
    getExchangeStockOverages(previous).map((entry) => entry.productId),
  );
  return getExchangeStockOverages(next)
    .map((entry) => entry.productId)
    .filter((productId) => !prev.has(productId));
}

function mergeExchangeLinesWithKey(
  lines: ExchangeCartLine[],
  anchorKey: string,
): { lines: ExchangeCartLine[]; merged: boolean } {
  const anchor = lines.find((line) => line.key === anchorKey);
  if (!anchor || !isActiveExchangeLine(anchor)) {
    return { lines, merged: false };
  }
  const matchKey = exchangeLineMatchKey(anchor);
  const matching = lines.filter(
    (line) => isActiveExchangeLine(line) && exchangeLineMatchKey(line) === matchKey,
  );
  if (matching.length < 2) {
    return { lines, merged: false };
  }

  let keeperIndex = lines.length;
  for (let i = 0; i < lines.length; i += 1) {
    if (matching.some((line) => line.key === lines[i]!.key)) {
      keeperIndex = i;
      break;
    }
  }
  const keeper = lines[keeperIndex]!;
  const totalQty = matching.reduce((sum, line) => sum + line.quantity, 0);
  const removeKeys = new Set(matching.map((line) => line.key));
  removeKeys.delete(keeper.key);

  const next: ExchangeCartLine[] = [];
  for (const line of lines) {
    if (removeKeys.has(line.key)) {
      continue;
    }
    if (line.key === keeper.key) {
      next.push({ ...keeper, quantity: totalQty });
    } else {
      next.push(line);
    }
  }
  return { lines: next, merged: true };
}

export function addCatalogProductToExchange(
  lines: ExchangeCartLine[],
  product: PosProduct,
): ExchangeCartLine[] {
  const unitPrice = getCatalogUnitPrice(product);
  const discount = getCatalogDiscount(product);
  const keyMatch = exchangeLineMatchKey({
    productId: product.productId,
    unitPrice,
    discount,
  });

  const originalIndex = lines.findIndex(
    (line) =>
      line.kind === "original" &&
      !line.removed &&
      exchangeLineMatchKey(line) === keyMatch,
  );
  if (originalIndex >= 0) {
    const next = [...lines];
    const line = next[originalIndex]!;
    if (line.kind === "original") {
      next[originalIndex] = {
        ...line,
        quantity: line.quantity + 1,
        stockQty: product.stockQty,
      };
    }
    return next;
  }

  const newIndex = lines.findIndex(
    (line) => line.kind === "new" && exchangeLineMatchKey(line) === keyMatch,
  );
  if (newIndex >= 0) {
    const next = [...lines];
    const line = next[newIndex]!;
    if (line.kind === "new") {
      next[newIndex] = {
        ...line,
        quantity: line.quantity + 1,
        stockQty: product.stockQty,
      };
    }
    return next;
  }

  return [
    ...lines,
    {
      kind: "new" as const,
      key: createExchangeLineId(),
      productId: product.productId,
      productName: product.name,
      stockQty: product.stockQty,
      quantity: 1,
      unitPrice,
      discount,
    },
  ];
}

export function changeExchangeLineQuantityByDelta(
  lines: ExchangeCartLine[],
  key: string,
  delta: number,
): ExchangeCartLine[] {
  const index = lines.findIndex((line) => line.key === key);
  if (index < 0 || delta === 0) return lines;
  const line = lines[index]!;
  if (!isActiveExchangeLine(line)) return lines;

  const minQty = line.kind === "original" ? 0 : 1;
  const nextQty = line.quantity + delta;
  if (nextQty < minQty) {
    if (line.kind === "new") {
      return lines.filter((entry) => entry.key !== key);
    }
    const next = [...lines];
    next[index] = { ...line, quantity: 0, removed: true };
    return next;
  }

  const next = [...lines];
  next[index] = { ...line, quantity: nextQty };
  return next;
}

export function patchExchangeLine(
  lines: ExchangeCartLine[],
  key: string,
  patch: {
    quantity?: number;
    unitPrice?: number;
    discount?: number;
    removed?: boolean;
  },
): { lines: ExchangeCartLine[]; merged: boolean } {
  const index = lines.findIndex((line) => line.key === key);
  if (index < 0) {
    return { lines, merged: false };
  }

  const current = lines[index]!;
  if (current.kind === "original" && patch.removed) {
    const next = [...lines];
    next[index] = { ...current, removed: true, quantity: 0 };
    return { lines: next, merged: false };
  }

  if (current.kind === "new" && patch.quantity !== undefined && patch.quantity < 1) {
    return {
      lines: lines.filter((line) => line.key !== key),
      merged: false,
    };
  }

  const next = [...lines];
  const updated = { ...current, ...patch } as ExchangeCartLine;
  next[index] = updated;

  const priceTouched =
    patch.unitPrice !== undefined || patch.discount !== undefined;
  if (!priceTouched) {
    return { lines: next, merged: false };
  }

  return mergeExchangeLinesWithKey(next, key);
}

export function buildFinalOrderItems(
  lines: ExchangeCartLine[],
): ExchangeOrderInput["items"] {
  return lines
    .filter((line) => line.kind === "new" || (!line.removed && line.quantity > 0))
    .map((line) => ({
      productId: line.productId,
      quantity: line.quantity,
      unitPrice: line.unitPrice,
      discount: line.discount,
    }));
}

export function computeOrderEditTotals(
  items: ExchangeOrderInput["items"],
  orderDiscount: number,
  deliveryFee: number,
  taxAmount: number,
) {
  const subtotal = roundMoney(
    items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0),
  );
  const itemDiscount = roundMoney(
    items.reduce((sum, item) => sum + (item.discount ?? 0) * item.quantity, 0),
  );
  const netTotal = roundMoney(
    Math.max(subtotal - itemDiscount - orderDiscount + deliveryFee + taxAmount, 0),
  );

  return { subtotal, itemDiscount, netTotal };
}

export function serializeItems(items: ExchangeOrderInput["items"]): string {
  return JSON.stringify(
    [...items]
      .map((item) => ({
        productId: item.productId,
        quantity: item.quantity,
        unitPrice: item.unitPrice,
        discount: item.discount ?? 0,
      }))
      .sort((a, b) =>
        `${a.productId}:${a.unitPrice}:${a.discount}`.localeCompare(
          `${b.productId}:${b.unitPrice}:${b.discount}`,
        ),
      ),
  );
}

export function hasExchangeChanges(
  order: OrderDetail,
  lines: ExchangeCartLine[],
  form: ExchangeFormSnapshot,
  paidManuallyEdited: boolean,
): boolean {
  const finalItems = buildFinalOrderItems(lines);
  const originalItems = order.items.map((item) => ({
    productId: item.productId,
    quantity: item.quantity,
    unitPrice: toMoney(item.unitPrice),
    discount: toMoney(item.discount),
  }));

  if (serializeItems(finalItems) !== serializeItems(originalItems)) {
    return true;
  }

  const totals = getOrderTotals(order);
  const customerChanged = form.customerId !== getOrderCustomerId(order);
  const settlementChanged =
    form.orderDiscount !== totals.orderDiscount ||
    form.deliveryFee !== totals.deliveryFee ||
    form.taxAmount !== totals.taxAmount;
  const notesChanged = form.notes.trim() !== (order.notes?.trim() ?? "");
  const orderDateChanged =
    form.orderDate !== undefined &&
    form.orderDate !== "" &&
    form.orderDate !== toOrderDateInputValue(order);
  const paidChanged =
    paidManuallyEdited ||
    form.paidAmount !== toMoney(order.paidTotal ?? order.payment?.paidAmount ?? 0);

  return (
    settlementChanged ||
    customerChanged ||
    notesChanged ||
    paidChanged ||
    orderDateChanged
  );
}

/**
 * The order's business date as a YYYY-MM-DD value for a date input.
 * The API returns orderDate as an ISO timestamp of Myanmar midnight
 * (e.g. 2026-12-10T17:30:00.000Z for 2026-12-11), so the calendar day is read
 * with local getters instead of slicing the UTC string, which would shift the
 * day back by one.
 */
export function toOrderDateInputValue(order: {
  date?: string;
  orderDate?: string;
  createdAt?: string;
}): string {
  const raw = getOrderDate(order);
  if (!raw) return "";
  if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) return raw;
  const parsed = new Date(raw);
  if (Number.isNaN(parsed.getTime())) return "";
  return toISODateString(parsed);
}

/** True when value is a real calendar day written as YYYY-MM-DD. */
export function isValidOrderDateInput(value: string): boolean {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return false;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(year, month - 1, day);
  return (
    date.getFullYear() === year &&
    date.getMonth() === month - 1 &&
    date.getDate() === day
  );
}
