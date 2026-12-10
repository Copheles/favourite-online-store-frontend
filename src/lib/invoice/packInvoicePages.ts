export type InvoicePackMetrics = {
  pageHeight: number;
  pageFooterHeight: number;
  firstPageHeaderHeight: number;
  compactHeaderHeight: number;
  tableHeaderHeight: number;
  /** Summary rows + footer note + signatures (below the table). */
  closingBlockHeight: number;
};

export type PackedInvoicePage = {
  rowIndexes: number[];
  pageType: "first" | "continuation";
  showSummary: boolean;
  showClosingSections: boolean;
};

export const DEFAULT_INVOICE_PACK_METRICS: InvoicePackMetrics = {
  pageHeight: 1123,
  pageFooterHeight: 40,
  firstPageHeaderHeight: 300,
  compactHeaderHeight: 72,
  tableHeaderHeight: 34,
  closingBlockHeight: 220,
};

function rowBodyCapacity(
  pageType: "first" | "continuation",
  includeClosing: boolean,
  metrics: InvoicePackMetrics,
): number {
  const header =
    pageType === "first"
      ? metrics.firstPageHeaderHeight
      : metrics.compactHeaderHeight;
  let capacity =
    metrics.pageHeight -
    metrics.pageFooterHeight -
    header -
    metrics.tableHeaderHeight;
  if (includeClosing) {
    capacity -= metrics.closingBlockHeight;
  }
  return Math.max(capacity, 40);
}

function sumRowHeights(
  rowHeights: number[],
  indexes: number[],
): number {
  return indexes.reduce((sum, index) => sum + rowHeights[index]!, 0);
}

function packRowsWithoutClosing(
  rowHeights: number[],
  metrics: InvoicePackMetrics,
): number[][] {
  const pages: number[][] = [];
  let index = 0;

  while (index < rowHeights.length) {
    const pageType: "first" | "continuation" =
      pages.length === 0 ? "first" : "continuation";
    const capacity = rowBodyCapacity(pageType, false, metrics);
    const page: number[] = [];
    let used = 0;

    while (index < rowHeights.length) {
      const rowHeight = rowHeights[index]!;
      if (page.length > 0 && used + rowHeight > capacity) {
        break;
      }
      page.push(index);
      used += rowHeight;
      index += 1;
      if (used >= capacity) {
        break;
      }
    }

    pages.push(page);
  }

  return pages;
}

function ensureClosingFitsOnLastPage(
  rowHeights: number[],
  pages: number[][],
  metrics: InvoicePackMetrics,
): number[][] {
  const nextPages = pages.map((page) => [...page]);
  if (nextPages.length === 0) {
    return [[]];
  }

  let lastIndex = nextPages.length - 1;

  const fits = () => {
    const pageType: "first" | "continuation" =
      lastIndex === 0 ? "first" : "continuation";
    const capacity = rowBodyCapacity(pageType, true, metrics);
    const used = sumRowHeights(rowHeights, nextPages[lastIndex]!);
    return used <= capacity;
  };

  while (!fits()) {
    const lastPage = nextPages[lastIndex]!;
    if (lastPage.length > 1) {
      const moved = lastPage.pop()!;
      if (!nextPages[lastIndex + 1]) {
        nextPages.push([]);
      }
      nextPages[lastIndex + 1]!.unshift(moved);
      continue;
    }

    if (lastPage.length === 1 && lastIndex > 0) {
      const loneRow = lastPage[0]!;
      lastPage.length = 0;
      if (!nextPages[lastIndex + 1]) {
        nextPages.push([]);
      }
      nextPages[lastIndex + 1]!.unshift(loneRow);
      lastIndex += 1;
      continue;
    }

    break;
  }

  return nextPages.filter(
    (page, index) => page.length > 0 || index === nextPages.length - 1,
  );
}

export function packInvoiceRowsIntoPages(
  rowHeights: number[],
  metrics: InvoicePackMetrics = DEFAULT_INVOICE_PACK_METRICS,
): PackedInvoicePage[] {
  if (rowHeights.length === 0) {
    return [
      {
        rowIndexes: [],
        pageType: "first",
        showSummary: true,
        showClosingSections: true,
      },
    ];
  }

  const rawPages = packRowsWithoutClosing(rowHeights, metrics);
  const adjusted = ensureClosingFitsOnLastPage(rowHeights, rawPages, metrics);

  return adjusted.map((rowIndexes, pageIndex) => ({
    rowIndexes,
    pageType: pageIndex === 0 ? "first" : "continuation",
    showSummary: pageIndex === adjusted.length - 1,
    showClosingSections: pageIndex === adjusted.length - 1,
  }));
}