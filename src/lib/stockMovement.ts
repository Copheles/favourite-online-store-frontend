import type { StockMovementType } from "@/apis/stockMovement.api";

export function isSaleOutNote(note: string | null | undefined): boolean {
  return Boolean(note && note.trim().toLowerCase().startsWith("sale "));
}

export function isEditOrderSaleOutNote(note: string | null | undefined): boolean {
  return Boolean(note && note.trim().toLowerCase().startsWith("edit order "));
}

export function isManualStockOutMovement(
  type: StockMovementType,
  note: string | null | undefined,
): boolean {
  return (
    type === "OUT" && !isSaleOutNote(note) && !isEditOrderSaleOutNote(note)
  );
}