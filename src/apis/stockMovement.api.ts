import { axiosClient } from "@/lib/axios";
import { toQueryString } from "@/lib/queryParams";
import type { PaginatedResponse } from "@/types/api";

export type StockMovementType = "IN" | "OUT" | "OUT_RETURN" | "REPACK";

export interface StockMovementProductRef {
  id: string;
  name: string;
  code: string;
  barcode: string | null;
}

export interface StockMovementUserRef {
  id: string;
  username: string;
  role: string;
}

export interface StockMovementPriceAudit {
  id: string;
  stockMovementId: string;
  productId: string;
  branchId: string;
  oldBuyPrice: number | null;
  newBuyPrice: number;
  reason: string | null;
  changedAt: string;
  changedBy?: StockMovementUserRef | null;
}

export interface StockMovement {
  id: string;
  productId: string;
  branchId: string;
  productName?: string;
  productCode?: string;
  type: StockMovementType;
  quantity: number;
  buyPrice: number | null;
  note: string | null;
  purchaseDate: string;
  createdAt: string;
  currentStockQty?: number;
  product?: StockMovementProductRef;
  createdBy?: StockMovementUserRef | null;
  priceAudits?: StockMovementPriceAudit[];
  _count?: {
    priceAudits: number;
  };
}

export interface CreateStockMovementInput {
  productId: string;
  branchId?: string;
  type: StockMovementType;
  quantity: number;
  buyPrice?: number | null;
  purchaseDate?: string | null;
  note?: string | null;
}

export type ListMovementTypeFilter = "IN" | "OUT" | "OUT_RETURN" | "ALL";

export interface ListStockMovementsParams {
  branchId?: string;
  productId?: string;
  type?: ListMovementTypeFilter;
  missingBuyPriceOnly?: boolean;
  includeSaleOut?: boolean;
  fromDate?: string;
  toDate?: string;
  search?: string;
  page?: number;
  limit?: number;
}

export interface UpdateStockMovementBuyPriceInput {
  buyPrice: number;
  reason?: string;
  branchId?: string;
}

export interface BuyPriceRecalculationSummary {
  orderItemsUpdated: number;
  oldTotalCost: number;
  newTotalCost: number;
}

export interface UpdateStockMovementBuyPriceResponse {
  movement: StockMovement;
  summary: BuyPriceRecalculationSummary;
}

export async function listStockMovements(
  params: ListStockMovementsParams = {},
): Promise<PaginatedResponse<StockMovement>> {
  const { data } = await axiosClient.get<PaginatedResponse<StockMovement>>(
    `/api/stock-movements${toQueryString(params)}`,
  );
  return data;
}

export async function createStockMovement(
  input: CreateStockMovementInput,
): Promise<StockMovement> {
  const { data } = await axiosClient.post<StockMovement>(
    "/api/stock-movements",
    input,
  );
  return data;
}

export async function getStockMovement(id: string): Promise<StockMovement> {
  const { data } = await axiosClient.get<StockMovement>(
    `/api/stock-movements/${id}`,
  );
  return data;
}

export async function patchStockMovementBuyPrice(
  movementId: string,
  input: UpdateStockMovementBuyPriceInput,
): Promise<UpdateStockMovementBuyPriceResponse> {
  const { data } = await axiosClient.patch<UpdateStockMovementBuyPriceResponse>(
    `/api/stock-movements/${movementId}/buy-price`,
    input,
  );
  return data;
}

export interface UpdateManualStockOutAdjustmentInput {
  buyPrice: number | null;
  quantity: number;
  purchaseDate: string;
  note?: string | null;
  reason?: string;
  branchId?: string;
}

export async function patchManualStockOutAdjustment(
  movementId: string,
  input: UpdateManualStockOutAdjustmentInput,
): Promise<UpdateStockMovementBuyPriceResponse> {
  const { data } = await axiosClient.patch<UpdateStockMovementBuyPriceResponse>(
    `/api/stock-movements/${movementId}/manual-out-adjustment`,
    input,
  );
  return data;
}
