import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  computeInvoiceRowBodyCapacity,
  computeInvoiceUsableBodyHeight,
  DEFAULT_INVOICE_PACK_METRICS,
  INVOICE_PAGE_FOOTER_GAP_PX,
  INVOICE_PAGE_FOOTER_OFFSET_PX,
  INVOICE_PAGE_HEIGHT_PX,
  INVOICE_PAGE_PADDING_BOTTOM_PX,
  INVOICE_PAGE_PADDING_TOP_PX,
  INVOICE_PAGE_SAFETY_BUFFER_PX,
  packInvoiceRowsIntoPages,
  type InvoicePackMetrics,
  type PackedInvoicePage,
} from "@/lib/invoice/packInvoicePages";

const ROW = 28;
const M = DEFAULT_INVOICE_PACK_METRICS;

function metrics(overrides: Partial<InvoicePackMetrics> = {}): InvoicePackMetrics {
  return { ...M, ...overrides };
}

function uniformHeights(count: number, height = ROW): number[] {
  return Array.from({ length: count }, () => height);
}

/** Rows whose heights sum to exactly `total` (28px rows + one remainder row). */
function heightsSummingTo(total: number): number[] {
  const heights = uniformHeights(Math.floor(total / ROW));
  const remainder = total - heights.length * ROW;
  if (remainder > 0) {
    heights.push(remainder);
  }
  return heights;
}

function sum(rowHeights: number[], indexes: number[]): number {
  return indexes.reduce((total, index) => total + rowHeights[index]!, 0);
}

type ExpectOptions = {
  pageCount?: number;
  /** Page indexes allowed (and required) to report `overflows`. */
  overflowingPages?: number[];
};

function assertValidPacking(
  pages: PackedInvoicePage[],
  rowHeights: number[],
  m: InvoicePackMetrics,
  options: ExpectOptions = {},
): void {
  const overflowing = new Set(options.overflowingPages ?? []);
  const lastIndex = pages.length - 1;

  if (options.pageCount !== undefined) {
    assert.equal(pages.length, options.pageCount, "page count");
  }

  pages.forEach((page, pageIndex) => {
    const isLast = pageIndex === lastIndex;
    assert.equal(page.pageType, pageIndex === 0 ? "first" : "continuation");
    assert.equal(page.showSummary, isLast, `showSummary on page ${pageIndex}`);
    assert.equal(
      page.showClosingSections,
      isLast,
      `showClosingSections on page ${pageIndex}`,
    );

    const capacity = computeInvoiceRowBodyCapacity(page.pageType, isLast, m);
    const used = sum(rowHeights, page.rowIndexes);
    if (overflowing.has(pageIndex)) {
      assert.equal(page.overflows, true, `page ${pageIndex} should overflow`);
    } else {
      assert.equal(page.overflows, false, `page ${pageIndex} overflows`);
      assert.ok(
        used <= capacity,
        `page ${pageIndex}: rows ${used}px exceed capacity ${capacity}px`,
      );
    }
  });

  assert.deepEqual(
    pages.flatMap((page) => page.rowIndexes),
    rowHeights.map((_, index) => index),
    "every row index exactly once, in order",
  );
}

describe("invoice capacity", () => {
  it("subtracts padding, footer offset, footer, gap and safety buffer from the page height", () => {
    assert.equal(
      computeInvoiceUsableBodyHeight(M),
      INVOICE_PAGE_HEIGHT_PX -
        INVOICE_PAGE_PADDING_TOP_PX -
        INVOICE_PAGE_PADDING_BOTTOM_PX -
        INVOICE_PAGE_FOOTER_OFFSET_PX -
        M.pageFooterHeight -
        INVOICE_PAGE_FOOTER_GAP_PX -
        INVOICE_PAGE_SAFETY_BUFFER_PX,
    );
  });

  it("uses the full header on page 1 and the compact header on continuation pages", () => {
    const usable = computeInvoiceUsableBodyHeight(M);
    assert.equal(
      computeInvoiceRowBodyCapacity("first", false, M),
      usable - M.pageHeaderHeight - M.tableMarginTop - M.tableHeaderHeight,
    );
    assert.equal(
      computeInvoiceRowBodyCapacity("continuation", false, M),
      usable -
        M.continuationHeaderHeight -
        M.tableMarginTop -
        M.tableHeaderHeight,
    );
    assert.equal(
      computeInvoiceRowBodyCapacity("continuation", true, M),
      computeInvoiceRowBodyCapacity("continuation", false, M) -
        M.closingBlockHeight,
    );
  });
});

describe("packInvoiceRowsIntoPages", () => {
  it("renders a single summary page for empty items", () => {
    const pages = packInvoiceRowsIntoPages([]);
    assertValidPacking(pages, [], M, { pageCount: 1 });
    assert.deepEqual(pages[0]!.rowIndexes, []);
  });

  it("packs a few rows on a single first page", () => {
    const rowHeights = uniformHeights(3);
    assertValidPacking(packInvoiceRowsIntoPages(rowHeights), rowHeights, M, {
      pageCount: 1,
    });
  });

  it("keeps everything on one page when rows + closing fit exactly", () => {
    const rowHeights = heightsSummingTo(
      computeInvoiceRowBodyCapacity("first", true, M),
    );
    assertValidPacking(packInvoiceRowsIntoPages(rowHeights), rowHeights, M, {
      pageCount: 1,
    });
  });

  it("moves exactly one row to page 2 when an exact fit overflows by one row", () => {
    const exact = heightsSummingTo(
      computeInvoiceRowBodyCapacity("first", true, M),
    );
    const rowHeights = [...exact, ROW];
    const pages = packInvoiceRowsIntoPages(rowHeights);
    assertValidPacking(pages, rowHeights, M, { pageCount: 2 });
    assert.equal(pages[0]!.rowIndexes.length, exact.length);
    assert.deepEqual(pages[1]!.rowIndexes, [exact.length]);
  });

  it("moves the trailing row next to the summary when the closing block needs its own page", () => {
    const firstCapacity = computeInvoiceRowBodyCapacity("first", false, M);
    const count = Math.floor(firstCapacity / ROW);
    const rowHeights = uniformHeights(count);
    const pages = packInvoiceRowsIntoPages(rowHeights);
    assertValidPacking(pages, rowHeights, M, { pageCount: 2 });
    assert.equal(pages[0]!.rowIndexes.length, count - 1);
    assert.deepEqual(pages[1]!.rowIndexes, [count - 1]);
    assert.equal(pages[1]!.showSummary, true);
  });

  it("gives the closing block its own page when no row fits beside it", () => {
    const continuationCapacity = computeInvoiceRowBodyCapacity(
      "continuation",
      false,
      M,
    );
    const m = metrics({ closingBlockHeight: continuationCapacity - 10 });
    const count = Math.floor(computeInvoiceRowBodyCapacity("first", false, m) / ROW);
    const rowHeights = uniformHeights(count);
    const pages = packInvoiceRowsIntoPages(rowHeights, m);
    assertValidPacking(pages, rowHeights, m, { pageCount: 2 });
    assert.deepEqual(pages[1]!.rowIndexes, []);
  });

  it("moves closing to a new page when a tall order note inflates the closing block", () => {
    const tallNoteClosingHeight = 320;
    const m = metrics({ closingBlockHeight: tallNoteClosingHeight });
    const firstCapacity = computeInvoiceRowBodyCapacity("first", false, m);
    const count = Math.floor(firstCapacity / ROW);
    const rowHeights = uniformHeights(count);
    const pages = packInvoiceRowsIntoPages(rowHeights, m);
    assertValidPacking(pages, rowHeights, m, { pageCount: 2 });
    assert.equal(pages[0]!.rowIndexes.length, count - 1);
    assert.deepEqual(pages[1]!.rowIndexes, [count - 1]);
    assert.equal(pages[1]!.showSummary, true);
    assert.equal(pages[1]!.showClosingSections, true);
  });

  it("flags the closing page when the closing block alone is taller than a page", () => {
    const m = metrics({ closingBlockHeight: INVOICE_PAGE_HEIGHT_PX + 100 });
    const rowHeights = uniformHeights(5);
    const pages = packInvoiceRowsIntoPages(rowHeights, m);
    assertValidPacking(pages, rowHeights, m, {
      pageCount: 2,
      overflowingPages: [1],
    });
    assert.equal(pages[0]!.rowIndexes.length, 5);
    assert.deepEqual(pages[1]!.rowIndexes, []);
  });

  it("packs 65 items across three pages using the compact continuation header", () => {
    const rowHeights = uniformHeights(65);
    const pages = packInvoiceRowsIntoPages(rowHeights);
    assertValidPacking(pages, rowHeights, M, { pageCount: 3 });
    assert.ok(
      pages[1]!.rowIndexes.length > pages[0]!.rowIndexes.length,
      "continuation pages hold more rows than page 1",
    );
  });

  it("packs 80 items without exceeding any page capacity", () => {
    const rowHeights = uniformHeights(80);
    assertValidPacking(packInvoiceRowsIntoPages(rowHeights), rowHeights, M, {
      pageCount: 4,
    });
  });

  it("packs very tall wrapped rows (120px)", () => {
    const rowHeights = uniformHeights(12, 120);
    assertValidPacking(packInvoiceRowsIntoPages(rowHeights), rowHeights, M, {
      pageCount: 3,
    });
  });

  it("packs uneven row heights in order", () => {
    const rowHeights = [ROW, 90, ROW, 120, ROW, 64, ROW, 200, ROW, 150];
    assertValidPacking(packInvoiceRowsIntoPages(rowHeights), rowHeights, M);
  });

  it("flags a single row taller than an empty page instead of dropping it", () => {
    const rowHeights = [ROW, INVOICE_PAGE_HEIGHT_PX, ROW];
    const pages = packInvoiceRowsIntoPages(rowHeights);
    assert.deepEqual(
      pages.flatMap((page) => page.rowIndexes),
      [0, 1, 2],
    );
    assert.ok(pages.some((page) => page.overflows));
  });
});
