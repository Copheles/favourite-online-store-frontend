import assert from "node:assert/strict";
import { describe, it } from "node:test";

import type { OrderReceipt } from "@/types/api";
import {
  assertInvoiceTotalsConsistency,
  computeInvoiceDisplayTotals,
  countVisibleInvoiceSummaryRows,
  expectedInvoiceNetTotal,
  isInvoiceTotalsConsistent,
} from "@/lib/invoice/invoiceTotals";

function receipt(overrides: Partial<OrderReceipt["totals"]> = {}): OrderReceipt {
  return {
    orderId: "o1",
    orderNumber: "1001",
    invoiceNumber: "INV-1",
    date: "2026-01-01",
    shopInfo: {
      name: "Shop",
      address: null,
      phone: null,
    },
    customer: { id: null, name: "Customer", phone: null },
    items: [
      {
        productCode: "P1",
        productName: "Item",
        quantity: 2,
        unitPrice: 500,
        discount: 50,
        unitPriceAfterDiscount: 450,
        totalAmount: 900,
      },
    ],
    payments: [],
    notes: null,
    totals: {
      subtotal: 1000,
      itemDiscount: 100,
      orderDiscount: 50,
      deliveryFee: 0,
      taxAmount: 0,
      netTotal: 850,
      ...overrides,
    },
    paidTotal: 850,
    balanceDue: 0,
  };
}

describe("invoiceTotals", () => {
  it("uses order discount only in display totals", () => {
    const totals = computeInvoiceDisplayTotals(receipt());
    assert.equal(totals.totalAmount, 900);
    assert.equal(totals.orderDiscount, 50);
  });

  it("checks net total arithmetic", () => {
    const totals = computeInvoiceDisplayTotals(
      receipt({ orderDiscount: 50, deliveryFee: 100, taxAmount: 25, netTotal: 975 }),
    );
    assert.equal(
      expectedInvoiceNetTotal({
        lineTotalSum: totals.totalAmount,
        orderDiscount: totals.orderDiscount,
        deliveryFee: totals.deliveryFee,
        taxAmount: totals.taxAmount,
      }),
      975,
    );
    assert.equal(isInvoiceTotalsConsistent(totals), true);
    assert.doesNotThrow(() => assertInvoiceTotalsConsistency(totals));
  });

  it("flags inconsistent totals", () => {
    const totals = computeInvoiceDisplayTotals(receipt({ netTotal: 1 }));
    assert.equal(isInvoiceTotalsConsistent(totals), false);
  });

  it("counts visible summary rows (discount and balance only when > 0)", () => {
    const base = computeInvoiceDisplayTotals(receipt());
    assert.equal(countVisibleInvoiceSummaryRows(base), 4);

    const withBalance = computeInvoiceDisplayTotals(
      receipt({ orderDiscount: 0, deliveryFee: 0, taxAmount: 0 }),
    );
    withBalance.balanceDue = 100;
    assert.equal(countVisibleInvoiceSummaryRows(withBalance), 4);

    const minimal = computeInvoiceDisplayTotals(
      receipt({ orderDiscount: 0, deliveryFee: 0, taxAmount: 0 }),
    );
    assert.equal(countVisibleInvoiceSummaryRows(minimal), 3);
  });
});