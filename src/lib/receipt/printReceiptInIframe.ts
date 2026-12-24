import {
  clampReceiptScalePercent,
  DEFAULT_RECEIPT_SCALE_PERCENT,
} from "@/lib/printSettingsStorage";
import {
  buildReceiptIframePrintLayoutCss,
  buildReceiptPrintPageCss,
} from "@/lib/receipt/buildReceiptPrintPageCss";
import { collectReceiptPrintStyles } from "@/lib/receipt/collectReceiptPrintStyles";
import {
  finishReceiptIframePrepare,
  RECEIPT_IFRAME_MAX_TOTAL_WAIT_MS,
  RECEIPT_PRINT_PREPARE_TIMEOUT_MS,
} from "@/lib/receipt/receiptPrintPrepare";
import {
  receiptPrintRootPresent,
  waitForReceiptIframeDocument,
} from "@/lib/receipt/waitForReceiptIframeDocument";

export type PrintReceiptInIframeOptions = {
  prepareTimeoutMs?: number;
  /** Dev timing: ms since user clicked Print (set by printWhenFontsReady). */
  printRequestedAt?: number;
};

type ReceiptPrintMeta = {
  paperWidthMm: number;
  isA4: boolean;
  scalePercent: number;
};

function readReceiptPrintMeta(root: HTMLElement): ReceiptPrintMeta {
  const paperWidthMm = Number(root.dataset.receiptPaperWidthMm);
  const isA4 = root.dataset.receiptIsA4 === "true";
  const scaleRaw = root.dataset.receiptScalePercent;
  const scalePercent =
    scaleRaw === undefined
      ? DEFAULT_RECEIPT_SCALE_PERCENT
      : clampReceiptScalePercent(Number(scaleRaw));
  return {
    paperWidthMm:
      Number.isFinite(paperWidthMm) && paperWidthMm > 0 ? paperWidthMm : 58,
    isA4,
    scalePercent,
  };
}

function cloneReceiptRoot(source: HTMLElement): HTMLElement {
  const clone = source.cloneNode(true) as HTMLElement;
  clone.querySelectorAll("style").forEach((node) => node.remove());
  clone.removeAttribute("id");
  return clone;
}

function escapeHtml(text: string): string {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function buildIframeDocumentHtml(
  receiptHtml: string,
  pageSizeStyle: string,
  layoutCss: string,
  styles: ReturnType<typeof collectReceiptPrintStyles>,
): string {
  const baseHref = escapeHtml(document.baseURI);
  const linkTags = styles.stylesheetHrefs
    .map((href) => `<link rel="stylesheet" href="${escapeHtml(href)}" />`)
    .join("\n");
  const inlineTags = styles.inlineCss
    .map((css) => `<style>${css}</style>`)
    .join("\n");

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8" />
<base href="${baseHref}" />
${linkTags}
${inlineTags}
<style id="receipt-print-page-size">${pageSizeStyle}</style>
<style id="receipt-print-layout">${layoutCss}</style>
</head>
<body class="receipt-print-iframe-body">
${receiptHtml}
</body>
</html>`;
}

const A4_IFRAME_WIDTH_MM = 210;
const PRINT_IFRAME_HEIGHT_PX = 1000;

/**
 * Off-screen but rendered at real paper width, so layout matches the print.
 * (A 0×0 / visibility:hidden frame lays out at the wrong width and can skip font loading.)
 */
function createHiddenPrintIframe(meta: ReceiptPrintMeta): HTMLIFrameElement {
  const widthMm = meta.isA4 ? A4_IFRAME_WIDTH_MM : Math.round(meta.paperWidthMm);
  const iframe = document.createElement("iframe");
  iframe.setAttribute("title", "receipt-print");
  iframe.setAttribute("aria-hidden", "true");
  iframe.tabIndex = -1;
  iframe.style.position = "fixed";
  iframe.style.left = "-10000px";
  iframe.style.top = "0";
  iframe.style.width = `${widthMm}mm`;
  iframe.style.height = `${PRINT_IFRAME_HEIGHT_PX}px`;
  iframe.style.border = "0";
  iframe.style.pointerEvents = "none";
  document.body.appendChild(iframe);
  return iframe;
}

function printIframeAndCleanup(
  iframe: HTMLIFrameElement,
  printRequestedAt?: number,
): Promise<void> {
  return new Promise((resolve) => {
    if (!iframe.contentWindow) {
      iframe.remove();
      resolve();
      return;
    }
    const printWindow: Window = iframe.contentWindow;

    let finished = false;
    const cleanupTimerId = globalThis.setTimeout(finish, 60_000);

    function finish() {
      if (finished) {
        return;
      }
      finished = true;
      printWindow.removeEventListener("afterprint", finish);
      globalThis.clearTimeout(cleanupTimerId);
      iframe.remove();
      resolve();
    }

    printWindow.addEventListener("afterprint", finish);

    if (import.meta.env.DEV && printRequestedAt !== undefined) {
      const elapsed = Math.round(performance.now() - printRequestedAt);
      console.info(`[receipt-print] click→print: ${elapsed}ms`);
    }

    printWindow.focus();
    printWindow.print();
  });
}

export async function printReceiptInIframe(
  sourceRoot: HTMLElement,
  options?: PrintReceiptInIframeOptions,
): Promise<void> {
  const meta = readReceiptPrintMeta(sourceRoot);
  const prepareTimeoutMs =
    options?.prepareTimeoutMs ?? RECEIPT_PRINT_PREPARE_TIMEOUT_MS;
  const styles = collectReceiptPrintStyles();
  const layoutCss = buildReceiptIframePrintLayoutCss(
    meta.paperWidthMm,
    meta.isA4,
    meta.scalePercent,
  );

  const pageCss = buildReceiptPrintPageCss({
    isA4: meta.isA4,
    paperWidthMm: meta.paperWidthMm,
  });

  const receiptClone = cloneReceiptRoot(sourceRoot);
  const iframe = createHiddenPrintIframe(meta);

  try {
    const html = buildIframeDocumentHtml(
      receiptClone.outerHTML,
      pageCss,
      layoutCss,
      styles,
    );

    const docReadyPromise = waitForReceiptIframeDocument(
      iframe,
      receiptPrintRootPresent,
      RECEIPT_IFRAME_MAX_TOTAL_WAIT_MS,
    );
    iframe.srcdoc = html;
    const prepareStartedAt = performance.now();

    await finishReceiptIframePrepare(
      iframe,
      docReadyPromise,
      prepareStartedAt,
      prepareTimeoutMs,
    );

    await printIframeAndCleanup(iframe, options?.printRequestedAt);
  } catch (error) {
    iframe.remove();
    throw error;
  }
}