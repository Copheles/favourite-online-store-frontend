import type { OrderReceipt } from "@/types/api";

export type InvoiceDisplayTotals = {
  totalQty: number;
  totalAmount: number;
  orderDiscount: number;
  deliveryFee: number;
  taxAmount: number;
  netTotal: number;
  paidTotal: number;
  balanceDue: number;
};

/** Visible summary rows in the items table (last page). */
export function countVisibleInvoiceSummaryRows(
  totals: InvoiceDisplayTotals,
): number {
  let count = 3;
  if (totals.orderDiscount > 0) {
    count += 1;
  }
  if (totals.balanceDue > 0) {
    count += 1;
  }
  return count;
}

export function computeInvoiceDisplayTotals(
  receipt: OrderReceipt,
): InvoiceDisplayTotals {
  const totalQty = receipt.items.reduce((sum, item) => sum + item.quantity, 0);
  const totalAmount = receipt.items.reduce(
    (sum, item) => sum + item.totalAmount,
    0,
  );

  return {
    totalQty,
    totalAmount,
    orderDiscount: receipt.totals.orderDiscount,
    deliveryFee: receipt.totals.deliveryFee,
    taxAmount: receipt.totals.taxAmount,
    netTotal: receipt.totals.netTotal,
    paidTotal: receipt.paidTotal ?? 0,
    balanceDue: receipt.balanceDue ?? 0,
  };
}

export function expectedInvoiceNetTotal(parts: {
  lineTotalSum: number;
  orderDiscount: number;
  deliveryFee: number;
  taxAmount: number;
}): number {
  return Math.max(
    Math.round(
      parts.lineTotalSum -
        parts.orderDiscount +
        parts.deliveryFee +
        parts.taxAmount,
    ),
    0,
  );
}

export function isInvoiceTotalsConsistent(
  totals: InvoiceDisplayTotals,
): boolean {
  return (
    expectedInvoiceNetTotal({
      lineTotalSum: totals.totalAmount,
      orderDiscount: totals.orderDiscount,
      deliveryFee: totals.deliveryFee,
      taxAmount: totals.taxAmount,
    }) === Math.round(totals.netTotal)
  );
}

export function assertInvoiceTotalsConsistency(
  totals: InvoiceDisplayTotals,
): void {
  if (!isInvoiceTotalsConsistent(totals)) {
    throw new Error(
      `Invoice totals inconsistent: ${totals.totalAmount} - ${totals.orderDiscount} + ${totals.deliveryFee} + ${totals.taxAmount} !== ${totals.netTotal}`,
    );
  }
}

export function devAssertInvoiceTotalsConsistency(
  totals: InvoiceDisplayTotals,
): void {
  if (import.meta.env.DEV) {
    assertInvoiceTotalsConsistency(totals);
  }
}