import { RECEIPT_POLICY_MY } from "@/components/receipt/receiptCopy";
import type { OrderReceipt } from "@/types/api";

/** Thank-you / policy line shown under the invoice table (matches thermal default). */
export function resolveInvoicePolicyNote(receipt: OrderReceipt): string | null {
  const branchNote = receipt.shopInfo.invoiceFooterNote?.trim();
  if (branchNote) {
    return branchNote;
  }
  return RECEIPT_POLICY_MY;
}