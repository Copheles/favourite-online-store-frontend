import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  DEFAULT_INVOICE_PACK_METRICS,
  packInvoiceRowsIntoPages,
  type InvoicePackMetrics,
} from "@/lib/invoice/packInvoicePages";

const ROW = 28;

function metrics(overrides: Partial<InvoicePackMetrics> = {}): InvoicePackMetrics {
  return { ...DEFAULT_INVOICE_PACK_METRICS, ...overrides };
}

function uniformHeights(count: number, height = ROW): number[] {
  return Array.from({ length: count }, () => height);
}

describe("packInvoiceRowsIntoPages", () => {
  it("packs three rows on a single first page", () => {
    const pages = packInvoiceRowsIntoPages(uniformHeights(3));
    assert.equal(pages.length, 1);
    assert.equal(pages[0]!.rowIndexes.length, 3);
    assert.equal(pages[0]!.showSummary, true);
  });

  it("fits twelve rows on one page with default layout metrics", () => {
    const pages = packInvoiceRowsIntoPages(uniformHeights(12));
    assert.equal(pages[0]!.rowIndexes.length, 12);
    assert.equal(pages.length, 1);
  });

  it("adds a continuation page when the first page body is full", () => {
    const tightFirstPage = metrics({
      firstPageHeaderHeight: 712,
    });
    const pages = packInvoiceRowsIntoPages(uniformHeights(13), tightFirstPage);
    assert.equal(pages.length, 2);
    assert.equal(pages[0]!.pageType, "first");
    assert.equal(pages[1]!.pageType, "continuation");
    assert.equal(pages[1]!.showSummary, true);
    assert.equal(
      pages[0]!.rowIndexes.length + pages[1]!.rowIndexes.length,
      13,
    );
  });

  it("spreads forty rows across multiple pages", () => {
    const pages = packInvoiceRowsIntoPages(uniformHeights(40));
    const rows = pages.reduce((sum, page) => sum + page.rowIndexes.length, 0);
    assert.equal(rows, 40);
    assert.ok(pages.length >= 2);
    assert.equal(pages.at(-1)!.showSummary, true);
    assert.equal(pages.at(-1)!.showClosingSections, true);
  });

  it("never ends with summary only when closing block is tall", () => {
    const tallClosing = metrics({
      firstPageHeaderHeight: 300,
      compactHeaderHeight: 72,
      closingBlockHeight: 520,
    });
    const pages = packInvoiceRowsIntoPages(uniformHeights(8), tallClosing);
    const last = pages.at(-1)!;
    assert.ok(last.rowIndexes.length >= 1);
    assert.equal(last.showSummary, true);
  });

  it("packs uneven row heights", () => {
    const rowHeights = [ROW, 90, ROW, 120, ROW];
    const pages = packInvoiceRowsIntoPages(rowHeights);
    const packed = pages.flatMap((page) => page.rowIndexes);
    assert.deepEqual(packed, [0, 1, 2, 3, 4]);
  });
});