import assert from "node:assert/strict";
import { describe, it } from "node:test";

import type { PosProduct } from "@/types/api";
import { normalizeCartLines } from "@/lib/cart";
import {
  buildDraftsStoragePayload,
  evaluateDraftsPersist,
  normalizeDraftCheckout,
  partitionDraftStorageEntries,
  type SaleDraft,
} from "@/lib/sale";

function product(): PosProduct {
  return {
    productId: "p1",
    name: "Product A",
    code: "A1",
    sellingPrice: 10_000,
    discount: 0,
    finalPrice: 10_000,
    stockQty: 10,
    stockStatus: "IN_STOCK",
  };
}

describe("sale draft line migration", () => {
  it("normalizes legacy single-line draft rows", () => {
    const lines = normalizeCartLines([
      {
        product: product(),
        quantity: 2,
        unitPrice: 10_000,
        discount: 0,
      },
    ]);
    assert.equal(lines.length, 1);
    assert.equal(lines[0]!.quantity, 2);
  });

  it("skips null draft entries when normalizing arrays", () => {
    const lines = normalizeCartLines([
      null,
      {
        product: product(),
        quantity: 1,
      },
    ]);
    assert.equal(lines.length, 1);
  });

  it("normalizeDraftCheckout defaults unknown paymentType to CASH", () => {
    const checkout = normalizeDraftCheckout({
      paymentType: "INVALID",
      paidAmount: 0,
      orderDiscount: 0,
      deliveryFee: 0,
      orderDate: "2026-01-01",
    });
    assert.ok(checkout);
    assert.equal(checkout!.paymentType, "CASH");
  });

  it("partitionDraftStorageEntries keeps rejected raw entries", () => {
    const validLine = {
      product: product(),
      quantity: 1,
    };
    const validEntry = {
      id: "d1",
      label: "Hold",
      createdAt: 1,
      lines: [validLine],
      checkout: {
        customerId: "",
        paymentType: "CASH",
        paidAmount: 0,
        orderDiscount: 0,
        deliveryFee: 0,
        orderDate: "2026-01-01",
        notes: "",
      },
    };
    const orphan = { broken: true };
    const { drafts, orphanEntries } = partitionDraftStorageEntries([
      validEntry,
      orphan,
      null,
    ]);
    assert.equal(drafts.length, 1);
    assert.equal(orphanEntries.length, 2);
  });

  it("buildDraftsStoragePayload appends orphan entries after drafts", () => {
    const draft = {
      id: "d1",
      label: "A",
      createdAt: 1,
      lines: normalizeCartLines([
        { product: product(), quantity: 1 },
      ]),
      checkout: normalizeDraftCheckout({
        paymentType: "CASH",
        paidAmount: 0,
        orderDiscount: 0,
        deliveryFee: 0,
        orderDate: "2026-01-01",
      })!,
    };
    const payload = buildDraftsStoragePayload([draft], [{ orphan: 1 }]);
    assert.equal(payload.length, 2);
    assert.deepEqual(payload[1], { orphan: 1 });
  });

  it("evaluateDraftsPersist skips duplicate effect runs (StrictMode)", () => {
    const drafts: SaleDraft[] = [];
    let marker = { kind: "initial" as const };
    const first = evaluateDraftsPersist(drafts, marker);
    assert.equal(first.shouldPersist, false);
    marker = first.marker;
    const second = evaluateDraftsPersist(drafts, marker);
    assert.equal(second.shouldPersist, false);
  });

  it("evaluateDraftsPersist saves when drafts reference changes", () => {
    const a: SaleDraft[] = [];
    const afterInit = evaluateDraftsPersist(a, { kind: "initial" });
    const updated: SaleDraft[] = [
      {
        id: "d1",
        label: "x",
        createdAt: 1,
        lines: normalizeCartLines([{ product: product(), quantity: 1 }]),
        checkout: normalizeDraftCheckout({
          paymentType: "CASH",
          paidAmount: 0,
          orderDiscount: 0,
          deliveryFee: 0,
          orderDate: "2026-01-01",
        })!,
      },
    ];
    const save = evaluateDraftsPersist(updated, afterInit.marker);
    assert.equal(save.shouldPersist, true);
  });
});