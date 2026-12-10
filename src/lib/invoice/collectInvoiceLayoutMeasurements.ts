import type { InvoiceLayoutMeasurements } from "@/components/invoice/InvoiceLayoutMeasurer";
import {
  DEFAULT_INVOICE_PACK_METRICS,
  INVOICE_PAGE_FOOTER_GAP_PX,
  INVOICE_PAGE_HEIGHT_PX,
  INVOICE_PAGE_SAFETY_BUFFER_PX,
  type InvoicePackMetrics,
} from "@/lib/invoice/packInvoicePages";

function parsePx(value: string, fallback: number): number {
  const parsed = Number.parseFloat(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

/**
 * Border-box height plus the element's own vertical margins.
 * Measure wrappers use `display: flow-root` so child margins stay inside the box.
 */
function measureOuterHeight(element: Element | null, fallback: number): number {
  if (!element) {
    return fallback;
  }
  const style = getComputedStyle(element);
  return (
    element.getBoundingClientRect().height +
    parsePx(style.marginTop, 0) +
    parsePx(style.marginBottom, 0)
  );
}

function measureHeight(element: Element | null, fallback: number): number {
  return element ? element.getBoundingClientRect().height : fallback;
}

/**
 * Largest distance (px) any rendered page's body content extends past
 * `footer top − footerGap`. 0 when every page fits.
 */
export function measureRenderedInvoiceOverflow(
  root: ParentNode,
  footerGap: number = INVOICE_PAGE_FOOTER_GAP_PX,
): number {
  let worst = 0;
  root.querySelectorAll<HTMLElement>("[data-invoice-page]").forEach((page) => {
    const footer = page.querySelector<HTMLElement>(".invoice-page-footer");
    const limit = footer
      ? footer.getBoundingClientRect().top - footerGap
      : page.getBoundingClientRect().bottom;
    const main = page.querySelector<HTMLElement>(".invoice-page-main");
    const scopeChildren = main ? [...main.children] : [...page.children];
    for (const child of scopeChildren) {
      if (child.classList.contains("invoice-cancelled-stamp")) {
        continue;
      }
      const bottom =
        child.getBoundingClientRect().bottom +
        parsePx(getComputedStyle(child).marginBottom, 0);
      worst = Math.max(worst, bottom - limit);
    }
  });
  return Math.max(Math.ceil(worst), 0);
}

export function collectInvoiceLayoutMeasurements(
  root: ParentNode,
): InvoiceLayoutMeasurements {
  const defaults = DEFAULT_INVOICE_PACK_METRICS;
  const rowElements = root.querySelectorAll<HTMLElement>(
    "[data-invoice-measure-row]",
  );
  const rowHeights = [...rowElements].map((element) =>
    element.getBoundingClientRect().height,
  );

  const page = root.querySelector<HTMLElement>("[data-invoice-measure-page]");
  const pageStyle = page ? getComputedStyle(page) : null;
  const itemTable = root.querySelector<HTMLElement>(
    "[data-invoice-measure-item-table]",
  );

  const metrics: InvoicePackMetrics = {
    pageHeight: INVOICE_PAGE_HEIGHT_PX,
    pagePaddingTop: pageStyle
      ? parsePx(pageStyle.paddingTop, defaults.pagePaddingTop)
      : defaults.pagePaddingTop,
    pagePaddingBottom: pageStyle
      ? parsePx(pageStyle.paddingBottom, defaults.pagePaddingBottom)
      : defaults.pagePaddingBottom,
    pageFooterHeight: Math.max(
      measureHeight(
        root.querySelector("[data-invoice-measure-footer]"),
        defaults.pageFooterHeight,
      ),
      defaults.pageFooterHeight,
    ),
    footerGap: INVOICE_PAGE_FOOTER_GAP_PX,
    safetyBuffer: INVOICE_PAGE_SAFETY_BUFFER_PX,
    pageHeaderHeight: measureOuterHeight(
      root.querySelector("[data-invoice-measure-page-header]"),
      defaults.pageHeaderHeight,
    ),
    continuationHeaderHeight: measureOuterHeight(
      root.querySelector("[data-invoice-measure-continuation-header]"),
      defaults.continuationHeaderHeight,
    ),
    tableMarginTop: itemTable
      ? parsePx(getComputedStyle(itemTable).marginTop, defaults.tableMarginTop)
      : defaults.tableMarginTop,
    tableHeaderHeight: measureHeight(
      root.querySelector("[data-invoice-measure-table-header]"),
      defaults.tableHeaderHeight,
    ),
    closingBlockHeight: measureOuterHeight(
      root.querySelector("[data-invoice-measure-closing]"),
      defaults.closingBlockHeight,
    ),
  };

  return { rowHeights, metrics };
}
