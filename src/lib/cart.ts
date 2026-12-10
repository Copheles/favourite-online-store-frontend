import type { PosProduct, Product } from "@/types/api";
import { toMoney } from "@/lib/format";

export interface CartLine {
  id: string;
  product: PosProduct;
  quantity: number;
  unitPrice: number;
  discount: number;
}

export type CartCheckoutItem = {
  productId: string;
  quantity: number;
  unitPrice: number;
  discount: number;
};

export type CartLineEditInput = {
  quantity: number;
  unitPrice: number;
  discount: number;
};

export type SetLinePriceResult = {
  lines: CartLine[];
  merged: boolean;
};

export function createCartLineId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `line-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export function cartLineMatchKey(
  productId: string,
  unitPrice: number,
  discount: number,
): string {
  return `${productId}:${toMoney(unitPrice)}:${toMoney(discount)}`;
}

export function getCatalogUnitPrice(product: PosProduct): number {
  return toMoney(product.sellingPrice);
}

export function getCatalogDiscount(product: PosProduct): number {
  return toMoney(product.discount);
}

export function lineMatchesCatalogPrice(
  line: CartLine,
  product: PosProduct,
): boolean {
  return (
    line.product.productId === product.productId &&
    toMoney(line.unitPrice) === getCatalogUnitPrice(product) &&
    toMoney(line.discount) === getCatalogDiscount(product)
  );
}

export function totalProductQty(lines: CartLine[], productId: string): number {
  return lines
    .filter((line) => line.product.productId === productId)
    .reduce((sum, line) => sum + line.quantity, 0);
}

export function lineQuantity(line: CartLine): number {
  return line.quantity;
}

export function lineUnitFinal(line: CartLine): number {
  return Math.max(toMoney(line.unitPrice) - toMoney(line.discount), 0);
}

export function lineTotal(line: CartLine): number {
  return toMoney(lineUnitFinal(line) * line.quantity);
}

export function getUnitPrice(line: CartLine): number {
  return toMoney(line.unitPrice);
}

export function getLineDiscount(line: CartLine): number {
  return toMoney(line.discount);
}

export function getLineFinalPrice(line: CartLine): number {
  return lineUnitFinal(line);
}

export function getLineEditPrefill(line: CartLine): CartLineEditInput {
  return {
    quantity: line.quantity,
    unitPrice: toMoney(line.unitPrice),
    discount: toMoney(line.discount),
  };
}

export function createCartLine(
  product: PosProduct,
  quantity = 1,
  unitPrice?: number,
  discount?: number,
): CartLine {
  return {
    id: createCartLineId(),
    product,
    quantity: Math.max(1, Math.floor(quantity)),
    unitPrice:
      unitPrice !== undefined ? toMoney(unitPrice) : getCatalogUnitPrice(product),
    discount:
      discount !== undefined ? toMoney(discount) : getCatalogDiscount(product),
  };
}

export function calcLineTotal(line: CartLine): number {
  return lineTotal(line);
}

export function calcCartSubtotal(lines: CartLine[]): number {
  return toMoney(lines.reduce((sum, line) => sum + calcLineTotal(line), 0));
}

export function calcItemDiscountTotal(lines: CartLine[]): number {
  return toMoney(
    lines.reduce((sum, line) => sum + toMoney(line.discount) * line.quantity, 0),
  );
}

export function calcNetTotal(
  lines: CartLine[],
  orderDiscount = 0,
  deliveryFee = 0,
  taxAmount = 0,
): number {
  return Math.max(
    toMoney(
      calcCartSubtotal(lines) -
        toMoney(orderDiscount) +
        toMoney(deliveryFee) +
        toMoney(taxAmount),
    ),
    0,
  );
}

export function refreshProductOnLines(
  lines: CartLine[],
  product: PosProduct,
): CartLine[] {
  return lines.map((line) =>
    line.product.productId === product.productId ? { ...line, product } : line,
  );
}

function stockStatusForPosProduct(stockQty: number): PosProduct["stockStatus"] {
  if (stockQty <= 0) return "OUT_OF_STOCK";
  if (stockQty <= 5) return "LOW_STOCK";
  return "IN_STOCK";
}

export function productDetailToPosProduct(product: Product): PosProduct {
  const sellingPrice = toMoney(product.sellingPrice);
  const discount = toMoney(product.discount);
  const finalPrice = Math.max(sellingPrice - discount, 0);
  return {
    productId: product.id,
    name: product.name,
    code: product.code,
    barcode: product.barcode,
    sellingPrice,
    discount,
    finalPrice,
    stockQty: product.stockQty,
    stockStatus: stockStatusForPosProduct(product.stockQty),
    isSellable: product.isActive,
    topCategory: product.topCategory ?? {
      id: product.topCategoryId,
      name: "",
      type: "TOP",
    },
    subCategory: product.subCategory ?? {
      id: product.subCategoryId ?? "",
      name: "",
      type: "SUB",
      parentId: product.topCategoryId,
    },
  };
}

export function collectCartProductIds(lines: CartLine[]): string[] {
  return [...new Set(lines.map((line) => line.product.productId))];
}

export async function refreshCartLinesWithProductCatalog(
  lines: CartLine[],
  catalogById: ReadonlyMap<string, PosProduct>,
  resolveMissingProduct: (
    productId: string,
  ) => Promise<PosProduct | null>,
): Promise<CartLine[]> {
  const merged = new Map(catalogById);
  const missing = collectCartProductIds(lines).filter(
    (productId) => !merged.has(productId),
  );
  await Promise.all(
    missing.map(async (productId) => {
      const product = await resolveMissingProduct(productId);
      if (product) {
        merged.set(productId, product);
      }
    }),
  );
  return syncCartLineProducts(lines, merged);
}

/** After async product refresh on draft resume: replace cart only if it is unchanged; otherwise sync products only. */
export function mergeResumeCartProductRefresh(
  cartBeforeFetch: CartLine[],
  currentCart: CartLine[],
  refreshedLines: CartLine[],
): CartLine[] {
  if (currentCart === cartBeforeFetch) {
    return refreshedLines;
  }
  const productsById = new Map<string, PosProduct>();
  for (const line of refreshedLines) {
    productsById.set(line.product.productId, line.product);
  }
  return syncCartLineProducts(currentCart, productsById);
}

export function syncCartLineProducts(
  lines: CartLine[],
  productsById: ReadonlyMap<string, PosProduct>,
): CartLine[] {
  let changed = false;
  const next = lines.map((line) => {
    const fresh = productsById.get(line.product.productId);
    if (!fresh || fresh === line.product) {
      return line;
    }
    changed = true;
    return { ...line, product: fresh };
  });
  return changed ? next : lines;
}

export function addUnit(
  lines: CartLine[],
  product: PosProduct,
): CartLine[] {
  const index = lines.findIndex((line) => lineMatchesCatalogPrice(line, product));
  let next: CartLine[];
  if (index < 0) {
    next = [...lines, createCartLine(product)];
  } else {
    next = [...lines];
    const line = next[index]!;
    next[index] = { ...line, quantity: line.quantity + 1 };
  }
  return refreshProductOnLines(next, product);
}

export function changeLineQuantity(
  lines: CartLine[],
  lineId: string,
  quantity: number,
): CartLine[] {
  const targetQty = Math.floor(quantity);
  if (targetQty < 1) {
    return lines.filter((line) => line.id !== lineId);
  }
  return lines.map((line) =>
    line.id === lineId ? { ...line, quantity: targetQty } : line,
  );
}

export function changeLineQuantityByDelta(
  lines: CartLine[],
  lineId: string,
  delta: number,
): CartLine[] {
  const line = lines.find((entry) => entry.id === lineId);
  if (!line || delta === 0) {
    return lines;
  }
  return changeLineQuantity(lines, lineId, line.quantity + delta);
}

function mergeLinesWithMatchingKey(
  lines: CartLine[],
  anchorLineId: string,
): SetLinePriceResult {
  const anchor = lines.find((line) => line.id === anchorLineId);
  if (!anchor) {
    return { lines, merged: false };
  }
  const key = cartLineMatchKey(
    anchor.product.productId,
    anchor.unitPrice,
    anchor.discount,
  );
  const matching = lines.filter(
    (line) =>
      cartLineMatchKey(line.product.productId, line.unitPrice, line.discount) ===
      key,
  );
  if (matching.length < 2) {
    return { lines, merged: false };
  }

  let keeperIndex = lines.length;
  for (let i = 0; i < lines.length; i += 1) {
    if (matching.some((line) => line.id === lines[i]!.id)) {
      keeperIndex = i;
      break;
    }
  }
  const keeper = lines[keeperIndex]!;
  const totalQty = matching.reduce((sum, line) => sum + line.quantity, 0);
  const removeIds = new Set(matching.map((line) => line.id));
  removeIds.delete(keeper.id);

  const next: CartLine[] = [];
  for (const line of lines) {
    if (removeIds.has(line.id)) {
      continue;
    }
    if (line.id === keeper.id) {
      next.push({ ...keeper, quantity: totalQty });
    } else {
      next.push(line);
    }
  }

  return { lines: next, merged: true };
}

export function setLinePrice(
  lines: CartLine[],
  lineId: string,
  patch: CartLineEditInput,
): SetLinePriceResult {
  const quantity = Math.floor(patch.quantity);
  if (quantity < 1) {
    return {
      lines: lines.filter((line) => line.id !== lineId),
      merged: false,
    };
  }

  const next = lines.map((line) =>
    line.id === lineId
      ? {
          ...line,
          quantity,
          unitPrice: toMoney(patch.unitPrice),
          discount: toMoney(patch.discount),
        }
      : line,
  );

  return mergeLinesWithMatchingKey(next, lineId);
}

export function applyLineEdit(
  lines: CartLine[],
  lineId: string,
  input: CartLineEditInput & {
    initialUnitPrice: number;
    initialDiscount: number;
  },
): SetLinePriceResult & { changed: boolean } {
  const line = lines.find((entry) => entry.id === lineId);
  if (!line) {
    return { lines, merged: false, changed: false };
  }

  const priceChanged =
    toMoney(input.unitPrice) !== toMoney(input.initialUnitPrice);
  const discountChanged =
    toMoney(input.discount) !== toMoney(input.initialDiscount);
  const qtyChanged = Math.floor(input.quantity) !== line.quantity;

  if (!priceChanged && !discountChanged && !qtyChanged) {
    return { lines, merged: false, changed: false };
  }

  const result = setLinePrice(lines, lineId, {
    quantity: input.quantity,
    unitPrice: input.unitPrice,
    discount: input.discount,
  });
  return { ...result, changed: true };
}

export function removeLine(lines: CartLine[], lineId: string): CartLine[] {
  return lines.filter((line) => line.id !== lineId);
}

export function toCheckoutItems(lines: CartLine[]): CartCheckoutItem[] {
  return lines.map((line) => ({
    productId: line.product.productId,
    quantity: line.quantity,
    unitPrice: toMoney(line.unitPrice),
    discount: toMoney(line.discount),
  }));
}

function isPosProduct(value: unknown): value is PosProduct {
  if (!value || typeof value !== "object") return false;
  const record = value as Record<string, unknown>;
  return (
    typeof record.productId === "string" &&
    typeof record.name === "string" &&
    typeof record.sellingPrice === "number"
  );
}

type LegacySegment = {
  quantity: number;
  unitPrice: number;
  discount: number;
};

function normalizeLegacySegment(raw: unknown): LegacySegment | null {
  if (!raw || typeof raw !== "object") return null;
  const record = raw as Record<string, unknown>;
  const quantity = Math.floor(Number(record.quantity));
  if (!Number.isFinite(quantity) || quantity < 1) return null;
  const unitPrice = Number(record.unitPrice);
  const discount = Number(record.discount);
  if (!Number.isFinite(unitPrice) || unitPrice < 0) return null;
  if (!Number.isFinite(discount) || discount < 0) return null;
  return {
    quantity,
    unitPrice: toMoney(unitPrice),
    discount: toMoney(discount),
  };
}

function migrateLegacySingleLine(
  record: Record<string, unknown>,
  product: PosProduct,
): CartLine | null {
  const legacyQty = Math.floor(Number(record.quantity));
  if (!Number.isFinite(legacyQty) || legacyQty < 1) return null;

  const hasUnitOverride = record.unitPrice != null && record.unitPrice !== "";
  const hasDiscountOverride = record.discount != null && record.discount !== "";
  let unitPrice = getCatalogUnitPrice(product);
  let discount = getCatalogDiscount(product);
  if (hasUnitOverride) {
    const parsed = Number(record.unitPrice);
    if (!Number.isFinite(parsed) || parsed < 0) {
      return null;
    }
    unitPrice = toMoney(parsed);
  }
  if (hasDiscountOverride) {
    const parsed = Number(record.discount);
    if (!Number.isFinite(parsed) || parsed < 0) {
      return null;
    }
    discount = toMoney(parsed);
  }

  return {
    id: typeof record.id === "string" ? record.id : createCartLineId(),
    product,
    quantity: legacyQty,
    unitPrice,
    discount,
  };
}

export function mergeCartLinesByMatchKey(lines: CartLine[]): CartLine[] {
  const byKey = new Map<string, CartLine>();
  const order: string[] = [];
  for (const line of lines) {
    const key = cartLineMatchKey(
      line.product.productId,
      line.unitPrice,
      line.discount,
    );
    const existing = byKey.get(key);
    if (existing) {
      byKey.set(key, {
        ...existing,
        quantity: existing.quantity + line.quantity,
      });
    } else {
      byKey.set(key, line);
      order.push(key);
    }
  }
  return order.map((key) => byKey.get(key)!);
}

/** One persisted record may expand to multiple lines (legacy segments). */
export function migrateCartLine(raw: unknown): CartLine[] {
  if (!raw || typeof raw !== "object") return [];
  const record = raw as Record<string, unknown>;
  if (!isPosProduct(record.product)) return [];
  const product = record.product;

  if (Array.isArray(record.segments)) {
    const expanded: CartLine[] = [];
    for (const segmentRaw of record.segments) {
      const segment = normalizeLegacySegment(segmentRaw);
      if (!segment) continue;
      expanded.push(
        createCartLine(
          product,
          segment.quantity,
          segment.unitPrice,
          segment.discount,
        ),
      );
    }
    if (expanded.length > 0) {
      return expanded;
    }
  }

  const single = migrateLegacySingleLine(record, product);
  return single ? [single] : [];
}

export function normalizeCartLines(raw: unknown): CartLine[] {
  if (!Array.isArray(raw)) return [];
  return mergeCartLinesByMatchKey(
    raw.flatMap((entry) => migrateCartLine(entry)),
  );
}

export type ProductStockOverage = {
  productId: string;
  cartQty: number;
  stockQty: number;
  projectedStock: number;
};

export function getProductStockOverages(lines: CartLine[]): ProductStockOverage[] {
  const totals = new Map<string, { cartQty: number; stockQty: number }>();
  for (const line of lines) {
    const productId = line.product.productId;
    const prev = totals.get(productId);
    totals.set(productId, {
      cartQty: (prev?.cartQty ?? 0) + line.quantity,
      stockQty: line.product.stockQty,
    });
  }
  const overages: ProductStockOverage[] = [];
  for (const [productId, { cartQty, stockQty }] of totals) {
    if (cartQty > stockQty) {
      overages.push({
        productId,
        cartQty,
        stockQty,
        projectedStock: stockQty - cartQty,
      });
    }
  }
  return overages;
}

export function cartLineShowsStockWarning(
  line: CartLine,
  lines: CartLine[],
): boolean {
  return getProductStockOverages(lines).some(
    (entry) => entry.productId === line.product.productId,
  );
}

export function getCartLineStockWarning(
  line: CartLine,
  lines: CartLine[],
): ProductStockOverage | null {
  return (
    getProductStockOverages(lines).find(
      (entry) => entry.productId === line.product.productId,
    ) ?? null
  );
}

export type LineEditInput = CartLineEditInput & {
  initialUnitPrice: number;
  initialDiscount: number;
};

/** Product ids that newly exceed stock after a cart update (for one-time info toasts). */
export function findNewlyOverStockProductIds(
  previousLines: CartLine[],
  nextLines: CartLine[],
): string[] {
  const prevIds = new Set(
    getProductStockOverages(previousLines).map((entry) => entry.productId),
  );
  return getProductStockOverages(nextLines)
    .map((entry) => entry.productId)
    .filter((productId) => !prevIds.has(productId));
}