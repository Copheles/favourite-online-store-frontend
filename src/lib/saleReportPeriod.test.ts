import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { resolveSaleReportPeriodRange } from "./saleReportPeriod";

describe("resolveSaleReportPeriodRange", () => {
  it("resolves this_month from the 1st through today", () => {
    const today = new Date(2026, 11, 31);
    assert.deepEqual(resolveSaleReportPeriodRange("this_month", today), {
      fromDate: "2026-12-01",
      toDate: "2026-12-31",
    });
  });

  it("resolves last_month to the full previous month", () => {
    const today = new Date(2026, 11, 31);
    assert.deepEqual(resolveSaleReportPeriodRange("last_month", today), {
      fromDate: "2026-11-01",
      toDate: "2026-11-30",
    });
  });

  it("resolves this_year from Jan 1 through today", () => {
    const today = new Date(2026, 11, 31);
    assert.deepEqual(resolveSaleReportPeriodRange("this_year", today), {
      fromDate: "2026-01-01",
      toDate: "2026-12-31",
    });
  });

  it("resolves last_year to the full previous calendar year", () => {
    const today = new Date(2026, 5, 15);
    assert.deepEqual(resolveSaleReportPeriodRange("last_year", today), {
      fromDate: "2025-01-01",
      toDate: "2025-12-31",
    });
  });
});
