import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  addUnit,
  applyLineEdit,
  changeLineQuantityByDelta,
  decrementLineQuantity,
  getLineEditPrefill,
  lineQuantity,
  lineTotal,
  migrateCartLine,
  setLinePrice,
  toCheckoutItems,
  type CartLine,
} from "./cart";
import type { PosProduct } from "../types/api";

const categoryRef = { id: "cat", name: "Cat", type: "TOP" as const };

function product(sellingPrice: number, discount = 0): PosProduct {
  return {
    productId: "p1",
    code: "C1",
    name: "Widget",
    sellingPrice,
    discount,
    finalPrice: Math.max(sellingPrice - discount, 0),
    stockQty: 10,
    stockStatus: "IN_STOCK",
    barcode: null,
    isSellable: true,
    topCategory: categoryRef,
    subCategory: { ...categoryRef, type: "SUB" },
  };
}

function mixedPriceLine(p: PosProduct): CartLine {
  return {
    product: p,
    segments: [
      { quantity: 1, unitPrice: 10000, discount: 0 },
      { quantity: 1, unitPrice: 8000, discount: 0 },
    ],
  };
}

describe("sale cart price segments", () => {
  it("example A: edit one unit then add again", () => {
    const p = product(8000);
    let lines = addUnit([], p);
    lines = lines.map((line) =>
      setLinePrice(line, { quantity: 1, unitPrice: 10000, discount: 0 }),
    );
    lines = addUnit(lines, p);

    const line = lines[0]!;
    assert.equal(lineQuantity(line), 2);
    assert.equal(lineTotal(line), 18000);
    assert.equal(line.segments.length, 2);
    assert.deepEqual(toCheckoutItems(lines), [
      { productId: "p1", quantity: 1, unitPrice: 10000, discount: 0 },
      { productId: "p1", quantity: 1, unitPrice: 8000, discount: 0 },
    ]);
  });

  it("example B: edit two units then add one catalog unit", () => {
    const p = product(8000);
    let lines = addUnit(addUnit([], p), p);
    lines = lines.map((line) =>
      setLinePrice(line, { quantity: 2, unitPrice: 10000, discount: 0 }),
    );
    lines = addUnit(lines, p);

    const line = lines[0]!;
    assert.equal(lineQuantity(line), 3);
    assert.equal(lineTotal(line), 28000);
  });

  it("decrement removes LIFO segments first", () => {
    const p = product(8000);
    let line = mixedPriceLine(p);
    line = decrementLineQuantity(line, 1)!;
    assert.equal(lineQuantity(line), 1);
    assert.equal(line.segments[0]!.unitPrice, 10000);

    const removed = changeLineQuantityByDelta(line, -1, p);
    assert.equal(removed, null);
  });

  it("mixed-row save without changes keeps segments", () => {
    const p = product(8000);
    const line = mixedPriceLine(p);
    const prefill = getLineEditPrefill(line);
    const result = applyLineEdit(line, {
      quantity: 2,
      unitPrice: prefill.unitPrice,
      discount: prefill.discount,
      initialUnitPrice: prefill.unitPrice,
      initialDiscount: prefill.discount,
    });
    assert.equal(result.changed, false);
    assert.equal(result.line!.segments.length, 2);
    assert.equal(lineTotal(result.line!), 18000);
  });

  it("mixed-row quantity-only increase adds catalog segment", () => {
    const p = product(8000);
    const line = mixedPriceLine(p);
    const prefill = getLineEditPrefill(line);
    const result = applyLineEdit(line, {
      quantity: 3,
      unitPrice: prefill.unitPrice,
      discount: prefill.discount,
      initialUnitPrice: prefill.unitPrice,
      initialDiscount: prefill.discount,
    });
    assert.equal(result.changed, true);
    assert.equal(lineQuantity(result.line!), 3);
    assert.equal(lineTotal(result.line!), 26000);
    assert.equal(result.line!.segments.length, 2);
  });

  it("mixed-row price change collapses to one segment", () => {
    const p = product(8000);
    const line = mixedPriceLine(p);
    const prefill = getLineEditPrefill(line);
    const result = applyLineEdit(line, {
      quantity: 2,
      unitPrice: 9000,
      discount: 0,
      initialUnitPrice: prefill.unitPrice,
      initialDiscount: prefill.discount,
    });
    assert.equal(result.changed, true);
    assert.equal(result.line!.segments.length, 1);
    assert.equal(result.line!.segments[0]!.unitPrice, 9000);
    assert.equal(lineTotal(result.line!), 18000);
  });

  it("migrates legacy sessionStorage cart lines", () => {
    const migrated = migrateCartLine({
      product: product(8000),
      quantity: 2,
      unitPrice: 10000,
    });
    assert.ok(migrated);
    assert.equal(migrated!.segments.length, 1);
    assert.equal(migrated!.segments[0]!.quantity, 2);
    assert.equal(migrated!.segments[0]!.unitPrice, 10000);
  });

  it("falls back when segments array is invalid", () => {
    const migrated = migrateCartLine({
      product: product(8000),
      segments: [{ quantity: 0, unitPrice: 10000, discount: 0 }],
      quantity: 2,
      unitPrice: 10000,
    });
    assert.ok(migrated);
    assert.equal(migrated!.segments[0]!.quantity, 2);
    assert.equal(migrated!.segments[0]!.unitPrice, 10000);
  });
});