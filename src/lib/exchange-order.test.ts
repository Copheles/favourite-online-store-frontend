import assert from "node:assert/strict";
import { describe, it } from "node:test";

import type { PosProduct } from "@/types/api";
import {
  addCatalogProductToExchange,
  buildFinalOrderItems,
  changeExchangeLineQuantityByDelta,
  createExchangeLineId,
  findNewlyOverStockExchangeProductIds,
  getExchangeStockOverages,
  patchExchangeLine,
  syncExchangeLineStock,
  type ExchangeCartLine,
} from "./exchange-order";

function product(): PosProduct {
  return {
    productId: "p1",
    name: "Product A",
    code: "A1",
    sellingPrice: 10_000,
    discount: 0,
    finalPrice: 10_000,
    stockQty: 5,
    stockStatus: "IN_STOCK",
  };
}

describe("exchange-order helpers", () => {
  it("merges into original line at catalog price", () => {
    const original: ExchangeCartLine = {
      kind: "original",
      key: "oi-1",
      orderItemId: "oi-1",
      productId: "p1",
      productName: "A",
      originalQty: 1,
      originalUnitPrice: 10_000,
      originalDiscount: 0,
      quantity: 1,
      unitPrice: 10_000,
      discount: 0,
      removed: false,
    };
    const next = addCatalogProductToExchange([original], product());
    assert.equal(next.length, 1);
    assert.equal(next[0]!.kind === "original" && next[0].quantity, 2);
  });

  it("creates new line with uuid key when no match", () => {
    const original: ExchangeCartLine = {
      kind: "original",
      key: "oi-1",
      orderItemId: "oi-1",
      productId: "p1",
      productName: "A",
      originalQty: 1,
      originalUnitPrice: 8_000,
      originalDiscount: 0,
      quantity: 1,
      unitPrice: 8_000,
      discount: 0,
      removed: false,
    };
    const next = addCatalogProductToExchange([original], product());
    assert.equal(next.length, 2);
    const added = next.find((line) => line.kind === "new");
    assert.ok(added);
    assert.notEqual(added!.key, `new-p1-${Date.now()}`);
  });

  it("merge on price edit", () => {
    const a: ExchangeCartLine = {
      kind: "new",
      key: createExchangeLineId(),
      productId: "p1",
      productName: "A",
      quantity: 1,
      unitPrice: 10_000,
      discount: 0,
    };
    const b: ExchangeCartLine = {
      kind: "new",
      key: createExchangeLineId(),
      productId: "p1",
      productName: "A",
      quantity: 2,
      unitPrice: 8_000,
      discount: 0,
    };
    const { lines, merged } = patchExchangeLine([a, b], b.key, {
      unitPrice: 10_000,
    });
    assert.equal(merged, true);
    assert.equal(lines.length, 1);
    assert.equal(lines[0]!.quantity, 3);
  });

  it("delta qty affects single line only", () => {
    const custom: ExchangeCartLine = {
      kind: "new",
      key: "k1",
      productId: "p1",
      productName: "A",
      quantity: 2,
      unitPrice: 8_000,
      discount: 0,
    };
    const catalog: ExchangeCartLine = {
      kind: "new",
      key: "k2",
      productId: "p1",
      productName: "A",
      quantity: 1,
      unitPrice: 10_000,
      discount: 0,
    };
    const next = changeExchangeLineQuantityByDelta([custom, catalog], custom.key, 1);
    assert.equal(next.find((l) => l.key === custom.key)?.quantity, 3);
    assert.equal(next.find((l) => l.key === catalog.key)?.quantity, 1);
  });

  it("no stock warning when order unchanged and stock below original qty", () => {
    const original: ExchangeCartLine = {
      kind: "original",
      key: "oi-1",
      orderItemId: "oi-1",
      productId: "p1",
      productName: "A",
      originalQty: 5,
      originalUnitPrice: 10_000,
      originalDiscount: 0,
      quantity: 5,
      unitPrice: 10_000,
      discount: 0,
      removed: false,
      stockQty: 2,
    };
    const display = syncExchangeLineStock(
      [original],
      new Map([["p1", 2]]),
    );
    assert.equal(getExchangeStockOverages(display).length, 0);
  });

  it("warns when net increase exceeds on-hand stock", () => {
    const original: ExchangeCartLine = {
      kind: "original",
      key: "oi-1",
      orderItemId: "oi-1",
      productId: "p1",
      productName: "A",
      originalQty: 2,
      originalUnitPrice: 10_000,
      originalDiscount: 0,
      quantity: 2,
      unitPrice: 10_000,
      discount: 0,
      removed: false,
      stockQty: 0,
    };
    let lines = syncExchangeLineStock([original], new Map([["p1", 0]]));
    lines = addCatalogProductToExchange(lines, { ...product(), stockQty: 0 });
    const display = syncExchangeLineStock(lines, new Map([["p1", 0]]));
    const overages = getExchangeStockOverages(display);
    assert.equal(overages.length, 1);
    assert.equal(overages[0]!.netIncrease, 1);
    assert.equal(overages[0]!.projectedStock, -1);
    assert.deepEqual(
      findNewlyOverStockExchangeProductIds(
        syncExchangeLineStock([original], new Map([["p1", 0]])),
        display,
      ),
      ["p1"],
    );
  });

  it("buildFinalOrderItems keeps one row per line", () => {
    const items = buildFinalOrderItems([
      {
        kind: "new",
        key: "a",
        productId: "p1",
        productName: "A",
        quantity: 1,
        unitPrice: 10_000,
        discount: 0,
      },
      {
        kind: "new",
        key: "b",
        productId: "p1",
        productName: "A",
        quantity: 2,
        unitPrice: 8_000,
        discount: 0,
      },
    ]);
    assert.equal(items.length, 2);
    assert.equal(items[0]!.unitPrice, 10_000);
    assert.equal(items[1]!.unitPrice, 8_000);
  });
});