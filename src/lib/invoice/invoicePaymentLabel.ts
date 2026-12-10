import type { OrderReceipt } from "@/types/api";

function uniquePaymentTypes(receipt: OrderReceipt): string[] {
  const fromPayments =
    receipt.payments
      ?.map((payment) => payment.paymentType)
      .filter((type): type is NonNullable<typeof type> => Boolean(type)) ?? [];
  if (fromPayments.length > 0) {
    return [...new Set(fromPayments)];
  }
  return [];
}

/** Uppercase payment label for the invoice meta block (e.g. CASH, CASH + KBZPAY). */
export function resolveInvoicePaymentTypeLabel(receipt: OrderReceipt): string {
  const fromLabel = receipt.paymentTypeLabel?.trim();
  if (fromLabel) {
    return fromLabel.toUpperCase();
  }

  const types = uniquePaymentTypes(receipt);
  if (types.length === 0) {
    return "-";
  }

  return types.join(" + ").toUpperCase();
}