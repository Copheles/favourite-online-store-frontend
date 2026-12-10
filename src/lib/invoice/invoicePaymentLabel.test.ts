import assert from "node:assert/strict";
import { describe, it } from "node:test";

import type { OrderReceipt } from "@/types/api";
import { resolveInvoicePaymentTypeLabel } from "@/lib/invoice/invoicePaymentLabel";

function minimalReceipt(
  overrides: Partial<OrderReceipt> = {},
): OrderReceipt {
  return {
    orderId: "o1",
    invoiceNumber: "INV-1",
    date: "2026-01-01",
    shopInfo: { name: "Shop", address: null, phone: null },
    customer: { id: null, name: "C", phone: null },
    items: [],
    payments: [],
    totals: {
      subtotal: 0,
      itemDiscount: 0,
      orderDiscount: 0,
      deliveryFee: 0,
      taxAmount: 0,
      netTotal: 0,
    },
    notes: null,
    ...overrides,
  };
}

describe("resolveInvoicePaymentTypeLabel", () => {
  it("uses paymentTypeLabel when set", () => {
    assert.equal(
      resolveInvoicePaymentTypeLabel(
        minimalReceipt({ paymentTypeLabel: "Cash" }),
      ),
      "CASH",
    );
  });

  it("falls back to payments on the receipt", () => {
    assert.equal(
      resolveInvoicePaymentTypeLabel(
        minimalReceipt({
          payments: [
            {
              id: "p1",
              paymentType: "KBZPAY",
              paidAmount: 100,
              changeAmount: 0,
              createdAt: "2026-01-01T00:00:00.000Z",
            },
          ],
        }),
      ),
      "KBZPAY",
    );
  });
});