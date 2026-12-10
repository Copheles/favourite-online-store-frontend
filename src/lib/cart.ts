import type { PosProduct } from "@/types/api";
import { toMoney } from "@/lib/format";

export type CartPriceSegment = {
  quantity: number;
  unitPrice: number;
  discount: number;
};

export interface CartLine {
  product: PosProduct;
  segments: CartPriceSegment[];
}

export type CartCheckoutItem = {
  productId: string;
  quantity: number;
  unitPrice: number;
  discount: number;
};

export function getCatalogUnitPrice(product: PosProduct): number {
  return toMoney(product.sellingPrice);
}

export function getCatalogDiscount(product: PosProduct): number {
  return toMoney(product.discount);
}

function segmentFinalUnit(segment: CartPriceSegment): number {
  return Math.max(toMoney(segment.unitPrice) - toMoney(segment.discount), 0);
}

function segmentsMatchPrice(a: CartPriceSegment, b: CartPriceSegment): boolean {
  return (
    toMoney(a.unitPrice) === toMoney(b.unitPrice) &&
    toMoney(a.discount) === toMoney(b.discount)
  );
}

export function mergeAdjacentSegments(
  segments: CartPriceSegment[],
): CartPriceSegment[] {
  const merged: CartPriceSegment[] = [];
  for (const segment of segments) {
    const qty = Math.floor(segment.quantity);
    if (qty < 1) continue;
    const normalized: CartPriceSegment = {
      quantity: qty,
      unitPrice: toMoney(segment.unitPrice),
      discount: toMoney(segment.discount),
    };
    const last = merged[merged.length - 1];
    if (last && segmentsMatchPrice(last, normalized)) {
      last.quantity += normalized.quantity;
    } else {
      merged.push({ ...normalized });
    }
  }
  return merged;
}

function catalogSegment(product: PosProduct, quantity = 1): CartPriceSegment {
  return {
    quantity: Math.max(1, Math.floor(quantity)),
    unitPrice: getCatalogUnitPrice(product),
    discount: getCatalogDiscount(product),
  };
}

export function lineQuantity(line: CartLine): number {
  return line.segments.reduce((sum, segment) => sum + segment.quantity, 0);
}

export function lineTotal(line: CartLine): number {
  return toMoney(
    line.segments.reduce(
      (sum, segment) => sum + segmentFinalUnit(segment) * segment.quantity,
      0,
    ),
  );
}

export function lineHasPriceBreakdown(line: CartLine): boolean {
  return line.segments.length > 1;
}

export function formatLinePriceBreakdown(
  line: CartLine,
  formatMoney: (value: number) => string,
): string {
  return line.segments
    .map((segment) => `${segment.quantity} × ${formatMoney(segmentFinalUnit(segment))}`)
    .join(" + ");
}

export function formatSegmentUnitLabel(
  segment: CartPriceSegment,
  formatMoney: (value: number) => string,
): string {
  return `${segment.quantity} × ${formatMoney(segmentFinalUnit(segment))}`;
}

export function getUnitPrice(line: CartLine): number {
  const qty = lineQuantity(line);
  if (qty <= 0) return getCatalogUnitPrice(line.product);
  const weighted = line.segments.reduce(
    (sum, segment) => sum + toMoney(segment.unitPrice) * segment.quantity,
    0,
  );
  return toMoney(weighted / qty);
}

export function getLineDiscount(line: CartLine): number {
  const qty = lineQuantity(line);
  if (qty <= 0) return getCatalogDiscount(line.product);
  const weighted = line.segments.reduce(
    (sum, segment) => sum + toMoney(segment.discount) * segment.quantity,
    0,
  );
  return toMoney(weighted / qty);
}

export function getLineFinalPrice(line: CartLine): number {
  const qty = lineQuantity(line);
  if (qty <= 0) {
    return Math.max(
      getCatalogUnitPrice(line.product) - getCatalogDiscount(line.product),
      0,
    );
  }
  return toMoney(lineTotal(line) / qty);
}

export function getLineEditPrefill(line: CartLine): {
  unitPrice: number;
  discount: number;
  multiSegment: boolean;
} {
  if (lineHasPriceBreakdown(line)) {
    return {
      unitPrice: getCatalogUnitPrice(line.product),
      discount: getCatalogDiscount(line.product),
      multiSegment: true,
    };
  }
  const segment = line.segments[0]!;
  return {
    unitPrice: toMoney(segment.unitPrice),
    discount: toMoney(segment.discount),
    multiSegment: false,
  };
}

export type LineEditInput = {
  quantity: number;
  unitPrice: number;
  discount: number;
  initialUnitPrice: number;
  initialDiscount: number;
};

export function applyLineEdit(
  line: CartLine,
  input: LineEditInput,
): { line: CartLine | null; changed: boolean } {
  const targetQty = Math.floor(input.quantity);
  if (targetQty < 1) {
    return { line: null, changed: true };
  }

  const priceChanged =
    toMoney(input.unitPrice) !== toMoney(input.initialUnitPrice);
  const discountChanged =
    toMoney(input.discount) !== toMoney(input.initialDiscount);
  const qtyChanged = targetQty !== lineQuantity(line);

  if (!priceChanged && !discountChanged && !qtyChanged) {
    return { line, changed: false };
  }

  if (priceChanged || discountChanged) {
    return {
      line: setLinePrice(line, {
        quantity: targetQty,
        unitPrice: input.unitPrice,
        discount: input.discount,
      }),
      changed: true,
    };
  }

  if (line.segments.length === 1) {
    return {
      line: setLinePrice(line, {
        quantity: targetQty,
        unitPrice: input.unitPrice,
        discount: input.discount,
      }),
      changed: true,
    };
  }

  const delta = targetQty - lineQuantity(line);
  return {
    line: changeLineQuantityByDelta(line, delta, line.product),
    changed: true,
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
    lines.reduce(
      (sum, line) =>
        sum +
        line.segments.reduce(
          (segSum, segment) => segSum + toMoney(segment.discount) * segment.quantity,
          0,
        ),
      0,
    ),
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

export function appendCatalogUnit(line: CartLine, product: PosProduct): CartLine {
  const incoming = catalogSegment(product, 1);
  const segments = [...line.segments];
  const last = segments[segments.length - 1];
  if (last && segmentsMatchPrice(last, incoming)) {
    segments[segments.length - 1] = {
      ...last,
      quantity: last.quantity + 1,
    };
  } else {
    segments.push(incoming);
  }
  return {
    product,
    segments: mergeAdjacentSegments(segments),
  };
}

export function addUnit(
  lines: CartLine[],
  product: PosProduct,
): CartLine[] {
  const index = lines.findIndex(
    (line) => line.product.productId === product.productId,
  );
  if (index < 0) {
    return [
      ...lines,
      { product, segments: mergeAdjacentSegments([catalogSegment(product, 1)]) },
    ];
  }
  const next = [...lines];
  next[index] = appendCatalogUnit(lines[index]!, product);
  return next;
}

export function setLinePrice(
  line: CartLine,
  patch: { quantity: number; unitPrice: number; discount: number },
): CartLine {
  const quantity = Math.floor(patch.quantity);
  const unitPrice = toMoney(patch.unitPrice);
  const discount = toMoney(patch.discount);
  return {
    product: line.product,
    segments: mergeAdjacentSegments([
      {
        quantity: Math.max(1, quantity),
        unitPrice,
        discount,
      },
    ]),
  };
}

export function decrementLineQuantity(
  line: CartLine,
  amount = 1,
): CartLine | null {
  let remaining = Math.max(1, Math.floor(amount));
  const segments = line.segments.map((segment) => ({ ...segment }));

  while (remaining > 0 && segments.length > 0) {
    const lastIndex = segments.length - 1;
    const last = segments[lastIndex]!;
    if (last.quantity <= remaining) {
      remaining -= last.quantity;
      segments.pop();
    } else {
      last.quantity -= remaining;
      remaining = 0;
    }
  }

  if (segments.length === 0) {
    return null;
  }

  return {
    ...line,
    segments: mergeAdjacentSegments(segments),
  };
}

export function changeLineQuantityByDelta(
  line: CartLine,
  delta: number,
  product: PosProduct,
): CartLine | null {
  if (delta === 0) return line;
  if (delta > 0) {
    let updated = line;
    for (let i = 0; i < delta; i += 1) {
      updated = appendCatalogUnit(updated, product);
    }
    return updated;
  }

  let updated: CartLine | null = line;
  for (let i = 0; i < -delta; i += 1) {
    if (!updated) break;
    updated = decrementLineQuantity(updated, 1);
  }
  return updated;
}

export function toCheckoutItems(lines: CartLine[]): CartCheckoutItem[] {
  const items: CartCheckoutItem[] = [];
  for (const line of lines) {
    for (const segment of line.segments) {
      const quantity = Math.floor(segment.quantity);
      if (quantity < 1) continue;
      items.push({
        productId: line.product.productId,
        quantity,
        unitPrice: toMoney(segment.unitPrice),
        discount: toMoney(segment.discount),
      });
    }
  }
  return items;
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

function normalizeSegment(raw: unknown): CartPriceSegment | null {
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

function migrateCartLineFromLegacyFields(
  record: Record<string, unknown>,
  product: PosProduct,
): CartLine | null {
  const legacyQty = Math.floor(Number(record.quantity));
  if (!Number.isFinite(legacyQty) || legacyQty < 1) return null;

  const hasUnitOverride = record.unitPrice != null && record.unitPrice !== "";
  const hasDiscountOverride = record.discount != null && record.discount !== "";
  const unitPrice = hasUnitOverride
    ? toMoney(Number(record.unitPrice))
    : getCatalogUnitPrice(product);
  const discount = hasDiscountOverride
    ? toMoney(Number(record.discount))
    : getCatalogDiscount(product);

  return {
    product,
    segments: mergeAdjacentSegments([
      {
        quantity: legacyQty,
        unitPrice: Number.isFinite(unitPrice) ? unitPrice : getCatalogUnitPrice(product),
        discount: Number.isFinite(discount) ? discount : getCatalogDiscount(product),
      },
    ]),
  };
}

export function migrateCartLine(raw: unknown): CartLine | null {
  if (!raw || typeof raw !== "object") return null;
  const record = raw as Record<string, unknown>;
  if (!isPosProduct(record.product)) return null;
  const product = record.product;

  if (Array.isArray(record.segments)) {
    const segments = record.segments
      .map(normalizeSegment)
      .filter((segment): segment is CartPriceSegment => segment !== null);
    const merged = mergeAdjacentSegments(segments);
    if (merged.length > 0) {
      return { product, segments: merged };
    }
  }

  return migrateCartLineFromLegacyFields(record, product);
}

export function normalizeCartLines(raw: unknown): CartLine[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .map(migrateCartLine)
    .filter((line): line is CartLine => line !== null);
}