import type { ListStockMovementsParams } from "@/apis/stockMovement.api";

/** URL `showSales=true` sends `includeSaleOut: true` so sale OUT rows appear in the list. */
export function readShowSalesFromUrl(raw: string): boolean {
  const normalized = raw.trim().toLowerCase();
  return normalized === "true" || normalized === "1";
}

export function writeShowSalesToUrl(showSales: boolean): string {
  return showSales ? "true" : "";
}

export function buildProductMovementListParams(input: {
  productId: string;
  showSales: boolean;
  typeFilter: "IN" | "OUT" | "OUT_RETURN" | "ALL";
  missingPriceActive: boolean;
  page: number;
  limit: number;
}): ListStockMovementsParams {
  if (input.missingPriceActive) {
    return {
      productId: input.productId,
      type: "IN",
      missingBuyPriceOnly: true,
      page: input.page,
      limit: input.limit,
    };
  }

  return {
    productId: input.productId,
    type: input.typeFilter,
    missingBuyPriceOnly: false,
    includeSaleOut: input.showSales,
    page: input.page,
    limit: input.limit,
  };
}