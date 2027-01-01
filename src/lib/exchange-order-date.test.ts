import assert from "node:assert/strict";
import { describe, it } from "node:test";

import type { OrderDetail } from "@/types/api";
import {
  createExchangeCartFromOrder,
  hasExchangeChanges,
  isValidOrderDateInput,
  toOrderDateInputValue,
} from "./exchange-order";

function order(overrides: Partial<OrderDetail> = {}): OrderDetail {
  return {
    id: "o1",
    orderNumber: "1",
    invoiceNumber: "7",
    dailySerial: 1,
    // Myanmar midnight of 2026-12-11 is 17:30 UTC on 2026-12-10.
    orderDate: "2026-12-10T17:30:00.000Z",
    customerId: null,
    customer: { id: null, name: "Walk-in", phone: null },
    status: "COMPLETED",
    notes: null,
    items: [
      {
        id: "i1",
        productId: "p1",
        productName: "A",
        productCode: "A1",
        unitPrice: 10_000,
        discount: 0,
        quantity: 2,
        lineTotal: 20_000,
      },
    ],
    payments: [
      {
        id: "pay1",
        paymentType: "CASH",
        paidAmount: 20_000,
        changeAmount: 0,
        createdAt: "2026-12-11T03:00:00.000Z",
      },
    ],
    paidTotal: 20_000,
    totals: {
      subtotal: 20_000,
      itemDiscount: 0,
      orderDiscount: 0,
      deliveryFee: 0,
      taxAmount: 0,
      netTotal: 20_000,
    },
    ...overrides,
  } as OrderDetail;
}

const baseForm = {
  customerId: "",
  orderDiscount: 0,
  deliveryFee: 0,
  taxAmount: 0,
  paidAmount: 20_000,
  notes: "",
};

describe("order date input value", () => {
  it("reads the Myanmar calendar day without a UTC off-by-one shift", () => {
    if (new Date().getTimezoneOffset() === -390) {
      assert.equal(toOrderDateInputValue(order()), "2026-12-11");
    }
  });

  it("keeps a plain YYYY-MM-DD value as is", () => {
    assert.equal(toOrderDateInputValue(order({ orderDate: "2026-12-11" })), "2026-12-11");
  });

  it("validates real calendar days only", () => {
    assert.equal(isValidOrderDateInput("2027-03-15"), true);
    assert.equal(isValidOrderDateInput("2028-02-29"), true);
    assert.equal(isValidOrderDateInput("2027-02-29"), false);
    assert.equal(isValidOrderDateInput("2027-02-30"), false);
    assert.equal(isValidOrderDateInput(""), false);
    assert.equal(isValidOrderDateInput("15/03/2027"), false);
  });
});

describe("hasExchangeChanges with order date", () => {
  it("treats a date-only change as a change (past and future)", () => {
    const o = order();
    const lines = createExchangeCartFromOrder(o);
    const current = toOrderDateInputValue(o);
    assert.equal(
      hasExchangeChanges(o, lines, { ...baseForm, orderDate: current }, false),
      false,
    );
    assert.equal(
      hasExchangeChanges(o, lines, { ...baseForm, orderDate: "2026-11-30" }, false),
      true,
    );
    assert.equal(
      hasExchangeChanges(o, lines, { ...baseForm, orderDate: "2027-03-15" }, false),
      true,
    );
  });

  it("ignores an empty date and forms without a date", () => {
    const o = order();
    const lines = createExchangeCartFromOrder(o);
    assert.equal(hasExchangeChanges(o, lines, { ...baseForm, orderDate: "" }, false), false);
    assert.equal(hasExchangeChanges(o, lines, baseForm, false), false);
  });
});
