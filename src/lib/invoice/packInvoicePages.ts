import {
  INVOICE_A4_HEIGHT_PX,
  INVOICE_PAGE_FOOTER_OFFSET_MM,
  INVOICE_PAGE_PADDING_BOTTOM_MM,
  INVOICE_PAGE_PADDING_TOP_MM,
  mmToCssPx,
} from "@/lib/invoice/invoicePageLayout";

export const INVOICE_PAGE_HEIGHT_PX = INVOICE_A4_HEIGHT_PX;
/** Matches `.invoice-page` padding in invoice-document.css. */
export const INVOICE_PAGE_PADDING_TOP_PX = mmToCssPx(
  INVOICE_PAGE_PADDING_TOP_MM,
);
export const INVOICE_PAGE_PADDING_BOTTOM_PX = mmToCssPx(
  INVOICE_PAGE_PADDING_BOTTOM_MM,
);
/** Footer text band above `bottom: 12mm`. */
export const INVOICE_PAGE_FOOTER_HEIGHT_PX = 14;
export const INVOICE_PAGE_FOOTER_OFFSET_PX = mmToCssPx(
  INVOICE_PAGE_FOOTER_OFFSET_MM,
);
/** Minimum clear space between the last body line and `.invoice-page-footer`. */
export const INVOICE_PAGE_FOOTER_GAP_PX = 12;
/** Absorbs sub-pixel rounding and collapsed table borders. */
export const INVOICE_PAGE_SAFETY_BUFFER_PX = 12;
/** Gap from meta block to table (meta `margin-bottom`). */
export const INVOICE_TABLE_MARGIN_TOP_PX = 0;

export type InvoicePageType = "first" | "continuation";

export type InvoicePackMetrics = {
  pageHeight: number;
  pagePaddingTop: number;
  pagePaddingBottom: number;
  pageFooterHeight: number;
  footerGap: number;
  safetyBuffer: number;
  /** Full header block (page 1 only). */
  pageHeaderHeight: number;
  /** Compact "shop name + Invoice N (continued)" header (pages 2..N). */
  continuationHeaderHeight: number;
  tableMarginTop: number;
  tableHeaderHeight: number;
  /** Summary rows + footer note + signatures (below item rows, last page). */
  closingBlockHeight: number;
};

export type PackedInvoicePage = {
  rowIndexes: number[];
  pageType: InvoicePageType;
  showSummary: boolean;
  showClosingSections: boolean;
  /** True when content cannot fit even after repacking (e.g. closing taller than a page). */
  overflows: boolean;
};

export const DEFAULT_INVOICE_PACK_METRICS: InvoicePackMetrics = {
  pageHeight: INVOICE_PAGE_HEIGHT_PX,
  pagePaddingTop: INVOICE_PAGE_PADDING_TOP_PX,
  pagePaddingBottom: INVOICE_PAGE_PADDING_BOTTOM_PX,
  pageFooterHeight: INVOICE_PAGE_FOOTER_HEIGHT_PX,
  footerGap: INVOICE_PAGE_FOOTER_GAP_PX,
  safetyBuffer: INVOICE_PAGE_SAFETY_BUFFER_PX,
  pageHeaderHeight: 340,
  continuationHeaderHeight: 64,
  tableMarginTop: INVOICE_TABLE_MARGIN_TOP_PX,
  tableHeaderHeight: 32,
  closingBlockHeight: 240,
};

/** Page height available to header + table + closing, above the footer. */
export function computeInvoiceUsableBodyHeight(
  metrics: InvoicePackMetrics,
): number {
  return (
    metrics.pageHeight -
    metrics.pagePaddingTop -
    metrics.pagePaddingBottom -
    INVOICE_PAGE_FOOTER_OFFSET_PX -
    metrics.pageFooterHeight -
    metrics.footerGap -
    metrics.safetyBuffer
  );
}

/** Height available to item rows on a page. May be ≤ 0 when the closing block alone overflows. */
export function computeInvoiceRowBodyCapacity(
  pageType: InvoicePageType,
  includeClosing: boolean,
  metrics: InvoicePackMetrics,
): number {
  const headerHeight =
    pageType === "first"
      ? metrics.pageHeaderHeight
      : metrics.continuationHeaderHeight;
  let capacity =
    computeInvoiceUsableBodyHeight(metrics) -
    headerHeight -
    metrics.tableMarginTop -
    metrics.tableHeaderHeight;
  if (includeClosing) {
    capacity -= metrics.closingBlockHeight;
  }
  return capacity;
}

function pageTypeAt(pageIndex: number): InvoicePageType {
  return pageIndex === 0 ? "first" : "continuation";
}

function sumRowHeights(rowHeights: number[], indexes: number[]): number {
  return indexes.reduce((sum, index) => sum + rowHeights[index]!, 0);
}

function pageFits(
  rowHeights: number[],
  rows: number[],
  pageIndex: number,
  includeClosing: boolean,
  metrics: InvoicePackMetrics,
): boolean {
  const capacity = computeInvoiceRowBodyCapacity(
    pageTypeAt(pageIndex),
    includeClosing,
    metrics,
  );
  return sumRowHeights(rowHeights, rows) <= capacity;
}

function packRowsWithoutClosing(
  rowHeights: number[],
  metrics: InvoicePackMetrics,
): number[][] {
  const pages: number[][] = [];
  let index = 0;

  while (index < rowHeights.length) {
    const capacity = computeInvoiceRowBodyCapacity(
      pageTypeAt(pages.length),
      false,
      metrics,
    );
    const page: number[] = [];
    let used = 0;

    while (index < rowHeights.length) {
      const rowHeight = rowHeights[index]!;
      // A row taller than an empty page is placed alone; it is flagged as overflowing later.
      if (page.length > 0 && used + rowHeight > capacity) {
        break;
      }
      page.push(index);
      used += rowHeight;
      index += 1;
    }

    pages.push(page);
  }

  return pages;
}

/**
 * Makes room for the closing block (summary + note + signatures) on the last page.
 * Every page produced here satisfies its capacity unless a single row or the closing block
 * alone is taller than a page; `verifyPackedPages` flags those.
 */
function ensureClosingFitsOnLastPage(
  rowHeights: number[],
  pages: number[][],
  metrics: InvoicePackMetrics,
): number[][] {
  const nextPages = pages.map((page) => [...page]);
  const lastIndex = nextPages.length - 1;
  const lastPage = nextPages[lastIndex]!;

  if (pageFits(rowHeights, lastPage, lastIndex, true, metrics)) {
    return nextPages;
  }

  // Move the trailing row to a new continuation page together with the closing block.
  // The rows left behind fit because they are a subset of a page that fit without closing.
  if (lastPage.length >= 2) {
    const moved = [lastPage[lastPage.length - 1]!];
    if (pageFits(rowHeights, moved, lastIndex + 1, true, metrics)) {
      lastPage.pop();
      nextPages.push(moved);
      return nextPages;
    }
  }

  // Not even one row fits beside the closing block: give the closing block its own page.
  nextPages.push([]);
  return nextPages;
}

function verifyPackedPages(
  rowHeights: number[],
  pages: number[][],
  metrics: InvoicePackMetrics,
): PackedInvoicePage[] {
  const lastIndex = pages.length - 1;
  return pages.map((rowIndexes, pageIndex) => {
    const isLast = pageIndex === lastIndex;
    return {
      rowIndexes,
      pageType: pageTypeAt(pageIndex),
      showSummary: isLast,
      showClosingSections: isLast,
      overflows: !pageFits(rowHeights, rowIndexes, pageIndex, isLast, metrics),
    };
  });
}

export function packInvoiceRowsIntoPages(
  rowHeights: number[],
  metrics: InvoicePackMetrics = DEFAULT_INVOICE_PACK_METRICS,
): PackedInvoicePage[] {
  if (rowHeights.length === 0) {
    return verifyPackedPages(rowHeights, [[]], metrics);
  }

  const rawPages = packRowsWithoutClosing(rowHeights, metrics);
  const pages = ensureClosingFitsOnLastPage(rowHeights, rawPages, metrics);
  return verifyPackedPages(rowHeights, pages, metrics);
}
