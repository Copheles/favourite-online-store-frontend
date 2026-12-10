import type { InvoiceLayoutMeasurements } from "@/components/invoice/InvoiceLayoutMeasurer";
import type { InvoicePackMetrics } from "@/lib/invoice/packInvoicePages";

const PAGE_HEIGHT = 1123;

export function collectInvoiceLayoutMeasurements(
  root: ParentNode,
): InvoiceLayoutMeasurements {
  const rowElements = root.querySelectorAll<HTMLElement>(
    "[data-invoice-measure-row]",
  );
  const rowHeights = [...rowElements].map((element) => element.offsetHeight);

  const firstHeader = root.querySelector<HTMLElement>(
    "[data-invoice-measure-first-header]",
  );
  const compactHeader = root.querySelector<HTMLElement>(
    "[data-invoice-measure-compact-header]",
  );
  const tableHeader = root.querySelector<HTMLElement>(
    "[data-invoice-measure-table-header]",
  );
  const closingBlock = root.querySelector<HTMLElement>(
    "[data-invoice-measure-closing]",
  );
  const footer = root.querySelector<HTMLElement>(
    "[data-invoice-measure-footer]",
  );

  const metrics: InvoicePackMetrics = {
    pageHeight: PAGE_HEIGHT,
    pageFooterHeight: footer?.offsetHeight ?? 40,
    firstPageHeaderHeight: firstHeader?.offsetHeight ?? 300,
    compactHeaderHeight: compactHeader?.offsetHeight ?? 72,
    tableHeaderHeight: tableHeader?.offsetHeight ?? 34,
    closingBlockHeight: closingBlock?.offsetHeight ?? 220,
  };

  return { rowHeights, metrics };
}