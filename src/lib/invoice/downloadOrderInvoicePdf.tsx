import { createRoot } from "react-dom/client";
import { flushSync } from "react-dom";

import { InvoiceDocument } from "@/components/invoice/InvoiceDocument";
import {
  InvoiceLayoutMeasurer,
  type InvoiceLayoutMeasurements,
} from "@/components/invoice/InvoiceLayoutMeasurer";
import type { OrderReceipt } from "@/types/api";
import {
  collectInvoiceLayoutMeasurements,
  measureRenderedInvoiceOverflow,
} from "@/lib/invoice/collectInvoiceLayoutMeasurements";
import {
  packInvoiceRowsIntoPages,
  type InvoicePackMetrics,
} from "@/lib/invoice/packInvoicePages";
import { waitForInvoiceFonts } from "@/lib/invoice/waitForInvoiceFonts";

const A4_WIDTH_MM = 210;
const A4_HEIGHT_MM = 297;
/** Repack attempts when the rendered pages still cross into the footer zone. */
const MAX_REPACK_ATTEMPTS = 3;
const REPACK_EXTRA_BUFFER_PX = 4;

export type DownloadOrderInvoicePdfOptions = {
  onFontLoadWarning?: (message: string) => void;
  fontWarningMessage?: string;
  /** Localised "Invoice <no> (continued)" title for pages 2..N. */
  continuedLabel?: string;
};

function createOffscreenHost(): HTMLDivElement {
  const host = document.createElement("div");
  host.setAttribute("aria-hidden", "true");
  host.style.position = "fixed";
  host.style.left = "-10000px";
  host.style.top = "0";
  host.style.width = "210mm";
  host.style.pointerEvents = "none";
  document.body.appendChild(host);
  return host;
}

function fitCanvasOnA4Page(canvas: HTMLCanvasElement): {
  x: number;
  y: number;
  width: number;
  height: number;
} {
  const pageAspect = A4_WIDTH_MM / A4_HEIGHT_MM;
  const imageAspect = canvas.width / canvas.height;
  if (Math.abs(imageAspect - pageAspect) < 0.002) {
    return { x: 0, y: 0, width: A4_WIDTH_MM, height: A4_HEIGHT_MM };
  }
  if (imageAspect > pageAspect) {
    const width = A4_WIDTH_MM;
    const height = width / imageAspect;
    return { x: 0, y: (A4_HEIGHT_MM - height) / 2, width, height };
  }
  const height = A4_HEIGHT_MM;
  const width = height * imageAspect;
  return { x: (A4_WIDTH_MM - width) / 2, y: 0, width, height };
}

async function reportFontLoadStatus(
  options: DownloadOrderInvoicePdfOptions | undefined,
  onWarn: () => void,
  alreadyWarned: () => boolean,
): Promise<void> {
  const fontStatus = await waitForInvoiceFonts();
  if (
    !alreadyWarned() &&
    options?.onFontLoadWarning &&
    options.fontWarningMessage &&
    (!fontStatus.fontsLoaded || fontStatus.timedOut)
  ) {
    onWarn();
    options.onFontLoadWarning(options.fontWarningMessage);
  }
}

async function measureInvoiceLayout(
  receipt: OrderReceipt,
  continuedLabel: string,
  waitForFonts: () => Promise<void>,
): Promise<InvoiceLayoutMeasurements> {
  const measureHost = createOffscreenHost();
  const measureRoot = createRoot(measureHost);
  try {
    flushSync(() => {
      measureRoot.render(
        <InvoiceLayoutMeasurer
          receipt={receipt}
          continuedLabel={continuedLabel}
        />,
      );
    });
    await waitForFonts();
    return collectInvoiceLayoutMeasurements(measureHost);
  } finally {
    measureRoot.unmount();
    measureHost.remove();
  }
}

export async function downloadOrderInvoicePdf(
  receipt: OrderReceipt,
  options?: DownloadOrderInvoicePdfOptions,
): Promise<void> {
  let fontWarningShown = false;
  const reportFontsOnce = () =>
    reportFontLoadStatus(options, () => {
      fontWarningShown = true;
    }, () => fontWarningShown);

  const orderNumber = receipt.orderNumber ?? receipt.orderId;
  const continuedLabel =
    options?.continuedLabel ?? `Invoice ${orderNumber} (continued)`;

  const measurements = await measureInvoiceLayout(
    receipt,
    continuedLabel,
    reportFontsOnce,
  );
  const { rowHeights } = measurements;
  let metrics: InvoicePackMetrics = measurements.metrics;

  const renderHost = createOffscreenHost();
  const renderRoot = createRoot(renderHost);
  const generatedAt = new Date();

  try {
    for (let attempt = 0; attempt < MAX_REPACK_ATTEMPTS; attempt += 1) {
      const pages = packInvoiceRowsIntoPages(rowHeights, metrics);
      flushSync(() => {
        renderRoot.render(
          <InvoiceDocument
            receipt={receipt}
            generatedAt={generatedAt}
            pages={pages}
            continuedLabel={continuedLabel}
          />,
        );
      });

      await reportFontsOnce();

      const overflowPx = measureRenderedInvoiceOverflow(
        renderHost,
        metrics.footerGap,
      );
      if (overflowPx === 0) {
        break;
      }
      if (attempt === MAX_REPACK_ATTEMPTS - 1) {
        if (import.meta.env.DEV) {
          console.warn(
            `[invoice] content still overflows the footer by ${overflowPx}px after repacking`,
          );
        }
        break;
      }
      metrics = {
        ...metrics,
        safetyBuffer:
          metrics.safetyBuffer + overflowPx + REPACK_EXTRA_BUFFER_PX,
      };
    }

    const [{ default: html2canvas }, { jsPDF }] = await Promise.all([
      import("html2canvas"),
      import("jspdf"),
    ]);

    const pageElements = renderHost.querySelectorAll<HTMLElement>(
      "[data-invoice-page]",
    );
    if (pageElements.length === 0) {
      throw new Error("Invoice pages were not rendered");
    }

    const pdf = new jsPDF({
      orientation: "portrait",
      unit: "mm",
      format: "a4",
    });

    renderHost.classList.add("invoice--capturing");
    try {
      for (let index = 0; index < pageElements.length; index += 1) {
        const pageElement = pageElements[index]!;
        const canvas = await html2canvas(pageElement, {
          scale: 2,
          useCORS: true,
          backgroundColor: "#ffffff",
          logging: false,
          height: pageElement.offsetHeight,
          width: pageElement.offsetWidth,
          windowHeight: pageElement.offsetHeight,
          windowWidth: pageElement.offsetWidth,
        });
        const imageData = canvas.toDataURL("image/jpeg", 0.92);
        const placement = fitCanvasOnA4Page(canvas);
        if (index > 0) {
          pdf.addPage();
        }
        pdf.addImage(
          imageData,
          "JPEG",
          placement.x,
          placement.y,
          placement.width,
          placement.height,
        );
      }

      pdf.save(`Invoice_${orderNumber}.pdf`);
    } finally {
      renderHost.classList.remove("invoice--capturing");
    }
  } finally {
    renderRoot.unmount();
    renderHost.remove();
  }
}
