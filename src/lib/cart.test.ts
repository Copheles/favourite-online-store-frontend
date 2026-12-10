import assert from "node:assert/strict";
import { describe, it } from "node:test";

import type { PosProduct } from "@/types/api";
import {
  addUnit,
  applyLineEdit,
  changeLineQuantityByDelta,
  createCartLine,
  findNewlyOverStockProductIds,
  getProductStockOverages,
  mergeCartLinesByMatchKey,
  mergeResumeCartProductRefresh,
  migrateCartLine,
  normalizeCartLines,
  removeLine,
  setLinePrice,
  toCheckoutItems,
  productDetailToPosProduct,
  refreshCartLinesWithProductCatalog,
  totalProductQty,
  type CartLine,
} from "./cart";

function product(overrides: Partial<PosProduct> = {}): PosProduct {
  return {
    productId: "p1",
    name: "Product A",
    code: "A1",
    sellingPrice: 10_000,
    discount: 0,
    finalPrice: 10_000,
    stockQty: 10,
    stockStatus: "IN_STOCK",
    ...overrides,
  };
}

describe("sale cart lines (productId + unit price)", () => {
  it("scenario 1: two clicks merge at catalog price", () => {
    const p = product();
    const lines = addUnit(addUnit([], p), p);
    assert.equal(lines.length, 1);
    assert.equal(lines[0]!.quantity, 2);
    assert.equal(lines[0]!.unitPrice, 10_000);
    assert.equal(toCheckoutItems(lines).length, 1);
  });

  it("scenario 2: edit line unit price updates same line only", () => {
    const p = product();
    const lines = addUnit(addUnit([], p), p);
    const lineId = lines[0]!.id;
    const edited = setLinePrice(lines, lineId, {
      quantity: 2,
      unitPrice: 8_000,
      discount: 0,
    });
    assert.equal(edited.merged, false);
    assert.equal(edited.lines.length, 1);
    assert.equal(edited.lines[0]!.unitPrice, 8_000);
  });

  it("scenario 3: add after edit creates catalog-priced line", () => {
    const p = product();
    let lines = addUnit(addUnit([], p), p);
    const editedId = lines[0]!.id;
    lines = setLinePrice(lines, editedId, {
      quantity: 2,
      unitPrice: 8_000,
      discount: 0,
    }).lines;
    lines = addUnit(lines, p);
    assert.equal(lines.length, 2);
    const catalog = lines.find((l) => l.unitPrice === 10_000);
    assert.equal(catalog?.quantity, 1);
    lines = addUnit(lines, p);
    assert.equal(lines.find((l) => l.id === catalog!.id)?.quantity, 2);
  });

  it("+/- changes only that line quantity", () => {
    const p = product();
    const custom = createCartLine(p, 2, 8_000, 0);
    const catalog = createCartLine(p, 1, 10_000, 0);
    const lines = changeLineQuantityByDelta([custom, catalog], custom.id, 1);
    assert.equal(lines.find((l) => l.id === custom.id)?.quantity, 3);
    assert.equal(lines.find((l) => l.id === catalog.id)?.quantity, 1);
    const decreased = changeLineQuantityByDelta(lines, custom.id, -3);
    assert.equal(decreased.find((l) => l.id === custom.id), undefined);
    assert.equal(decreased.length, 1);
  });

  it("stock overage helper (warning only, never blocks)", () => {
    const p = product({ stockQty: 3 });
    const lines = [
      createCartLine(p, 2, 8_000, 0),
      createCartLine(p, 2, 10_000, 0),
    ];
    const overages = getProductStockOverages(lines);
    assert.equal(overages.length, 1);
    assert.equal(overages[0]!.cartQty, 4);
    assert.equal(overages[0]!.projectedStock, -1);
    assert.deepEqual(findNewlyOverStockProductIds([], lines), ["p1"]);
    assert.deepEqual(findNewlyOverStockProductIds(lines, lines), []);
  });

  it("merge keeps earlier line id when editing the later line", () => {
    const p = product();
    const earlier = createCartLine(p, 1, 10_000, 0);
    const later = createCartLine(p, 2, 8_000, 0);
    const result = setLinePrice([earlier, later], later.id, {
      quantity: 2,
      unitPrice: 10_000,
      discount: 0,
    });
    assert.equal(result.lines[0]!.id, earlier.id);
    assert.equal(result.lines[0]!.quantity, 3);
  });

  it("draft migration expands legacy segments and merges keys", () => {
    const p = product();
    const migrated = normalizeCartLines([
      {
        product: p,
        segments: [
          { quantity: 1, unitPrice: 10_000, discount: 0 },
          { quantity: 1, unitPrice: 10_000, discount: 0 },
        ],
      },
    ]);
    assert.equal(migrated.length, 1);
    assert.equal(migrated[0]!.quantity, 2);
  });

  it("drops legacy line with invalid unit price", () => {
    const p = product();
    const lines = migrateCartLine({
      product: p,
      quantity: 2,
      unitPrice: Number.NaN,
    });
    assert.equal(lines.length, 0);
  });

  it("applyLineEdit reports unchanged on price-only preview path", () => {
    const p = product();
    const line = createCartLine(p, 2);
    const result = applyLineEdit([line], line.id, {
      quantity: 2,
      unitPrice: 10_000,
      discount: 0,
      initialUnitPrice: 10_000,
      initialDiscount: 0,
    });
    assert.equal(result.changed, false);
  });

  it("same unit price different discount stays separate", () => {
    const p = product();
    const a = createCartLine(p, 1, 10_000, 0);
    const b = createCartLine(p, 1, 10_000, 500);
    const result = setLinePrice([a, b], b.id, {
      quantity: 1,
      unitPrice: 10_000,
      discount: 500,
    });
    assert.equal(result.merged, false);
    assert.equal(result.lines.length, 2);
  });

  it("remove by line id leaves other lines", () => {
    const p = product();
    const a = createCartLine(p, 1, 8_000, 0);
    const b = createCartLine(p, 1, 10_000, 0);
    const next = removeLine([a, b], a.id);
    assert.equal(next.length, 1);
    assert.equal(next[0]!.id, b.id);
  });

  it("mergeCartLinesByMatchKey sums qty", () => {
    const p = product();
    const merged = mergeCartLinesByMatchKey([
      createCartLine(p, 1, 10_000, 0),
      createCartLine(p, 2, 10_000, 0),
    ]);
    assert.equal(merged.length, 1);
    assert.equal(merged[0]!.quantity, 3);
  });

  it("mergeResumeCartProductRefresh replaces cart when unchanged", () => {
    const p = product({ stockQty: 3 });
    const before = [createCartLine(p, 2)];
    const freshProduct = product({ stockQty: 99 });
    const refreshed = [{ ...before[0]!, product: freshProduct }];
    const next = mergeResumeCartProductRefresh(before, before, refreshed);
    assert.equal(next, refreshed);
    assert.equal(next[0]!.product.stockQty, 99);
  });

  it("mergeResumeCartProductRefresh syncs products only when cart changed", () => {
    const p = product({ stockQty: 3 });
    const before = createCartLine(p, 2);
    const freshProduct = product({ stockQty: 99 });
    const refreshed = [{ ...before, product: freshProduct }];
    const mutatedCart = changeLineQuantityByDelta([before], before.id, 1);
    assert.notEqual(mutatedCart, before);
    const next = mergeResumeCartProductRefresh(before, mutatedCart, refreshed);
    assert.notEqual(next, refreshed);
    assert.equal(next[0]!.quantity, 3);
    assert.equal(next[0]!.product.stockQty, 99);
  });

  it("refreshCartLinesWithProductCatalog fetches missing products", async () => {
    const fresh = product({ productId: "p1", stockQty: 7 });
    const stale = createCartLine(product({ stockQty: 1 }), 1);
    const refreshed = await refreshCartLinesWithProductCatalog(
      [stale],
      new Map([[fresh.productId, fresh]]),
      async (productId) => {
        assert.equal(productId, "p1");
        return null;
      },
    );
    assert.equal(refreshed[0]!.product.stockQty, 7);
  });

  it("productDetailToPosProduct maps stock status", () => {
    const mapped = productDetailToPosProduct({
      id: "p1",
      name: "A",
      code: "C",
      barcode: null,
      sellingPrice: 1000,
      discount: 0,
      unit: null,
      description: null,
      type: "STOCK_CONTROL",
      availability: "AVAILABLE",
      topCategoryId: "t1",
      subCategoryId: null,
      saleOrder: 0,
      stockQty: 0,
      isActive: true,
    });
    assert.equal(mapped.stockStatus, "OUT_OF_STOCK");
    assert.equal(mapped.productId, "p1");
  });

  it("totalProductQty sums all lines", () => {
    const p = product();
    const lines: CartLine[] = [
      createCartLine(p, 2, 8_000, 0),
      createCartLine(p, 1, 10_000, 0),
    ];
    assert.equal(totalProductQty(lines, "p1"), 3);
  });
});