export type SaleReportPeriod =
  | "today"
  | "this_month"
  | "last_month"
  | "this_year"
  | "last_year"
  | "custom";

export const SALE_REPORT_PERIODS = [
  "today",
  "this_month",
  "last_month",
  "this_year",
  "last_year",
  "custom",
] as const satisfies readonly SaleReportPeriod[];

export const SALE_REPORT_VIEWS = ["product", "category"] as const;
export type SaleReportView = (typeof SALE_REPORT_VIEWS)[number];

export const SALE_REPORT_SORT_FIELDS = [
  "netAmount",
  "soldQty",
  "grossAmount",
  "totalCost",
  "estimatedProfit",
  "productName",
  "categoryName",
] as const;
export type SaleReportSortBy = (typeof SALE_REPORT_SORT_FIELDS)[number];

function toISODateString(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function startOfMonth(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), 1);
}

function startOfYear(date: Date): Date {
  return new Date(date.getFullYear(), 0, 1);
}

function endOfMonth(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth() + 1, 0);
}

/** Resolve a preset period to inclusive from/to ISO dates (local calendar). */
export function resolveSaleReportPeriodRange(
  period: SaleReportPeriod,
  today = new Date(),
): { fromDate: string; toDate: string } {
  const todayIso = toISODateString(today);

  switch (period) {
    case "today":
      return { fromDate: todayIso, toDate: todayIso };
    case "this_month":
      return {
        fromDate: toISODateString(startOfMonth(today)),
        toDate: todayIso,
      };
    case "last_month": {
      const lastMonth = new Date(today.getFullYear(), today.getMonth() - 1, 1);
      return {
        fromDate: toISODateString(startOfMonth(lastMonth)),
        toDate: toISODateString(endOfMonth(lastMonth)),
      };
    }
    case "this_year":
      return {
        fromDate: toISODateString(startOfYear(today)),
        toDate: todayIso,
      };
    case "last_year": {
      const year = today.getFullYear() - 1;
      return {
        fromDate: toISODateString(new Date(year, 0, 1)),
        toDate: toISODateString(new Date(year, 11, 31)),
      };
    }
    case "custom":
      return { fromDate: todayIso, toDate: todayIso };
  }
}

export function isSaleReportPeriod(value: string): value is SaleReportPeriod {
  return (SALE_REPORT_PERIODS as readonly string[]).includes(value);
}

export function isSaleReportView(value: string): value is SaleReportView {
  return (SALE_REPORT_VIEWS as readonly string[]).includes(value);
}

export function isSaleReportSortBy(value: string): value is SaleReportSortBy {
  return (SALE_REPORT_SORT_FIELDS as readonly string[]).includes(value);
}
