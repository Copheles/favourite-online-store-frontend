import type { OrderStatus, PosProduct, PaymentType } from "@/types/api";
import {
  addUnit,
  mergeCartLinesByMatchKey,
  migrateCartLine,
  normalizeCartLines,
  type CartLine,
} from "@/lib/cart";

export function tryAddToCart(
  lines: CartLine[],
  product: PosProduct,
): { lines: CartLine[] } {
  return {
    lines: addUnit(lines, product),
  };
}

export const SALE_CLEAR_CART_EVENT = "sale:clear-cart";
export const SALE_FOCUS_BARCODE_EVENT = "sale:focus-barcode";
/** Fired whenever the persisted sale cart changes, so the header can reflect cart state. */
export const SALE_CART_CHANGED_EVENT = "sale:cart-changed";

function notifySaleCartChanged() {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent(SALE_CART_CHANGED_EVENT));
}

export function dispatchSaleClearCart() {
  window.dispatchEvent(new CustomEvent(SALE_CLEAR_CART_EVENT));
}

export function dispatchSaleFocusBarcode() {
  window.dispatchEvent(new CustomEvent(SALE_FOCUS_BARCODE_EVENT));
}

const CART_STORAGE_KEY = "pos-sale-cart-v1";

export function loadPersistedCart(): CartLine[] {
  try {
    const raw = sessionStorage.getItem(CART_STORAGE_KEY);
    if (!raw) return [];
    return normalizeCartLines(JSON.parse(raw) as unknown);
  } catch {
    return [];
  }
}

export function persistCart(lines: CartLine[]) {
  try {
    if (lines.length === 0) {
      sessionStorage.removeItem(CART_STORAGE_KEY);
    } else {
      sessionStorage.setItem(CART_STORAGE_KEY, JSON.stringify(lines));
    }
  } catch {
    // ignore quota errors
  } finally {
    notifySaleCartChanged();
  }
}

export function clearPersistedCart() {
  sessionStorage.removeItem(CART_STORAGE_KEY);
  notifySaleCartChanged();
}

export interface SaleDraftCheckout {
  customerId: string;
  status?: Extract<OrderStatus, "COMPLETED" | "PROCESSING">;
  paymentType: PaymentType;
  paidAmount: number;
  orderDiscount: number;
  deliveryFee: number;
  orderDate: string;
  notes: string;
}

export interface SaleDraft {
  id: string;
  label: string;
  createdAt: number;
  lines: CartLine[];
  checkout: SaleDraftCheckout;
}

const DRAFTS_STORAGE_KEY = "pos-sale-drafts-v1";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function parseDraftPaymentType(raw: unknown): PaymentType {
  if (
    raw === "CASH" ||
    raw === "KBZPAY" ||
    raw === "WAVEPAY" ||
    raw === "AYAPAY" ||
    raw === "CARD" ||
    raw === "BANKING"
  ) {
    return raw;
  }
  return "CASH";
}

export function normalizeDraftCheckout(raw: unknown): SaleDraftCheckout | null {
  if (!isRecord(raw)) return null;
  const paymentType = parseDraftPaymentType(raw.paymentType);
  const status = raw.status;
  const statusValue =
    status === "PROCESSING" ? "PROCESSING" : ("COMPLETED" as const);
  const orderDate =
    typeof raw.orderDate === "string" && raw.orderDate
      ? raw.orderDate
      : new Date().toISOString().slice(0, 10);

  return {
    customerId: typeof raw.customerId === "string" ? raw.customerId : "",
    status: statusValue,
    paymentType,
    paidAmount: Number(raw.paidAmount) || 0,
    orderDiscount: Number(raw.orderDiscount) || 0,
    deliveryFee: Number(raw.deliveryFee) || 0,
    orderDate,
    notes: typeof raw.notes === "string" ? raw.notes : "",
  };
}

function normalizeDraftEntry(raw: unknown): SaleDraft | null {
  if (!isRecord(raw)) return null;
  if (typeof raw.id !== "string" || !raw.id) return null;
  if (typeof raw.label !== "string") return null;
  const createdAt = Number(raw.createdAt);
  if (!Number.isFinite(createdAt)) return null;
  if (!Array.isArray(raw.lines)) return null;

  const lines = mergeCartLinesByMatchKey(
    raw.lines.flatMap((entry) => migrateCartLine(entry)),
  );
  if (lines.length === 0) return null;

  const checkout = normalizeDraftCheckout(raw.checkout);
  if (!checkout) return null;

  return {
    id: raw.id,
    label: raw.label,
    createdAt,
    lines,
    checkout,
  };
}

export interface SaleDraftsSnapshot {
  drafts: SaleDraft[];
  /** Raw array elements that failed normalization — written back on save */
  orphanEntries: readonly unknown[];
  /** Exact localStorage string when JSON.parse fails — never auto-cleared */
  corruptRaw: string | null;
}

export function partitionDraftStorageEntries(entries: readonly unknown[]): {
  drafts: SaleDraft[];
  orphanEntries: unknown[];
} {
  const drafts: SaleDraft[] = [];
  const orphanEntries: unknown[] = [];
  for (const entry of entries) {
    const draft = normalizeDraftEntry(entry);
    if (draft) {
      drafts.push(draft);
    } else {
      orphanEntries.push(entry);
    }
  }
  return { drafts, orphanEntries };
}

export function loadSaleDraftsSnapshot(): SaleDraftsSnapshot {
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(DRAFTS_STORAGE_KEY);
    if (!raw) {
      return { drafts: [], orphanEntries: [], corruptRaw: null };
    }
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) {
      return { drafts: [], orphanEntries: [], corruptRaw: raw };
    }
    const { drafts, orphanEntries } = partitionDraftStorageEntries(parsed);
    return { drafts, orphanEntries, corruptRaw: null };
  } catch {
    return { drafts: [], orphanEntries: [], corruptRaw: raw };
  }
}

export function buildDraftsStoragePayload(
  drafts: SaleDraft[],
  orphanEntries: readonly unknown[],
): unknown[] {
  return [...drafts, ...orphanEntries];
}

export function persistSaleDraftsSnapshot(snapshot: SaleDraftsSnapshot): void {
  try {
    if (snapshot.corruptRaw !== null) {
      return;
    }
    const payload = buildDraftsStoragePayload(
      snapshot.drafts,
      snapshot.orphanEntries,
    );
    if (payload.length === 0) {
      localStorage.removeItem(DRAFTS_STORAGE_KEY);
      return;
    }
    localStorage.setItem(DRAFTS_STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // ignore quota errors
  }
}

export type DraftsPersistMarker =
  | { kind: "initial" }
  | { kind: "tracked"; lastPersisted: SaleDraft[] };

export function evaluateDraftsPersist(
  drafts: SaleDraft[],
  marker: DraftsPersistMarker,
): { marker: DraftsPersistMarker; shouldPersist: boolean } {
  if (marker.kind === "initial") {
    return {
      marker: { kind: "tracked", lastPersisted: drafts },
      shouldPersist: false,
    };
  }
  if (drafts === marker.lastPersisted) {
    return { marker, shouldPersist: false };
  }
  return {
    marker: { kind: "tracked", lastPersisted: drafts },
    shouldPersist: true,
  };
}

export function loadDrafts(): SaleDraft[] {
  return loadSaleDraftsSnapshot().drafts;
}

export function saveDrafts(drafts: SaleDraft[], orphanEntries: readonly unknown[] = []) {
  persistSaleDraftsSnapshot({
    drafts,
    orphanEntries,
    corruptRaw: null,
  });
}

export function createDraftId(): string {
  return `draft-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export const CART_LIST_RATIO_KEY = "pos-sale-cart-list-ratio-v1";
export const DEFAULT_CART_LIST_RATIO = 0.58;
export const MIN_CART_LIST_RATIO = 0.32;
export const MAX_CART_LIST_RATIO = 0.78;

export function clampCartListRatio(ratio: number): number {
  return Math.min(MAX_CART_LIST_RATIO, Math.max(MIN_CART_LIST_RATIO, ratio));
}

export function loadCartListRatio(): number {
  try {
    const raw = localStorage.getItem(CART_LIST_RATIO_KEY);
    if (!raw) return DEFAULT_CART_LIST_RATIO;
    const parsed = Number(raw);
    if (!Number.isFinite(parsed)) return DEFAULT_CART_LIST_RATIO;
    return clampCartListRatio(parsed);
  } catch {
    return DEFAULT_CART_LIST_RATIO;
  }
}

export function persistCartListRatio(ratio: number) {
  try {
    localStorage.setItem(CART_LIST_RATIO_KEY, String(clampCartListRatio(ratio)));
  } catch {
    // ignore quota errors
  }
}

export const CART_WIDTH_RATIO_KEY = "pos-sale-cart-width-ratio-v1";
export const DEFAULT_CART_WIDTH_RATIO = 0.35;
export const MIN_CART_WIDTH_RATIO = 0.25;
export const MAX_CART_WIDTH_RATIO = 0.5;

export function clampCartWidthRatio(ratio: number): number {
  return Math.min(MAX_CART_WIDTH_RATIO, Math.max(MIN_CART_WIDTH_RATIO, ratio));
}

export function loadCartWidthRatio(): number {
  try {
    const raw = localStorage.getItem(CART_WIDTH_RATIO_KEY);
    if (!raw) return DEFAULT_CART_WIDTH_RATIO;
    const parsed = Number(raw);
    if (!Number.isFinite(parsed)) return DEFAULT_CART_WIDTH_RATIO;
    return clampCartWidthRatio(parsed);
  } catch {
    return DEFAULT_CART_WIDTH_RATIO;
  }
}

export function persistCartWidthRatio(ratio: number) {
  try {
    localStorage.setItem(CART_WIDTH_RATIO_KEY, String(clampCartWidthRatio(ratio)));
  } catch {
    // ignore quota errors
  }
}