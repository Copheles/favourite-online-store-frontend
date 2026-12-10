import { createRoot } from "react-dom/client";
import { flushSync } from "react-dom";

import { InvoiceDocument } from "@/components/invoice/InvoiceDocument";
import { InvoiceLayoutMeasurer } from "@/components/invoice/InvoiceLayoutMeasurer";
import type { OrderReceipt } from "@/types/api";
import { collectInvoiceLayoutMeasurements } from "@/lib/invoice/collectInvoiceLayoutMeasurements";
import { packInvoiceRowsIntoPages } from "@/lib/invoice/packInvoicePages";
import { waitForInvoiceFonts } from "@/lib/invoice/waitForInvoiceFonts";

const A4_WIDTH_MM = 210;
const A4_HEIGHT_MM = 297;

export type DownloadOrderInvoicePdfOptions = {
  onFontLoadWarning?: (message: string) => void;
  fontWarningMessage?: string;
};

function createOffscreenHost(): HTMLDivElement {
  const host = document.createElement("div");
  host.setAttribute("aria-hidden", "true");
  host.style.position = "fixed";
  host.style.left = "-10000px";
  host.style.top = "0";
  host.style.width = "794px";
  host.style.pointerEvents = "none";
  document.body.appendChild(host);
  return host;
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

export async function downloadOrderInvoicePdf(
  receipt: OrderReceipt,
  options?: DownloadOrderInvoicePdfOptions,
): Promise<void> {
  let fontWarningShown = false;
  const reportFontsOnce = () =>
    reportFontLoadStatus(options, () => {
      fontWarningShown = true;
    }, () => fontWarningShown);

  const measureHost = createOffscreenHost();
  const measureRoot = createRoot(measureHost);

  let pages = packInvoiceRowsIntoPages([]);

  try {
    flushSync(() => {
      measureRoot.render(<InvoiceLayoutMeasurer receipt={receipt} />);
    });

    await reportFontsOnce();

    const measurements = collectInvoiceLayoutMeasurements(measureHost);
    pages = packInvoiceRowsIntoPages(
      measurements.rowHeights,
      measurements.metrics,
    );
  } finally {
    measureRoot.unmount();
    measureHost.remove();
  }

  const renderHost = createOffscreenHost();
  const renderRoot = createRoot(renderHost);
  const generatedAt = new Date();

  try {
    flushSync(() => {
      renderRoot.render(
        <InvoiceDocument
          receipt={receipt}
          generatedAt={generatedAt}
          pages={pages}
        />,
      );
    });

    await reportFontsOnce();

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

    for (let index = 0; index < pageElements.length; index += 1) {
      const pageElement = pageElements[index]!;
      const canvas = await html2canvas(pageElement, {
        scale: 2,
        useCORS: true,
        backgroundColor: "#ffffff",
        logging: false,
      });
      const imageData = canvas.toDataURL("image/png");
      if (index > 0) {
        pdf.addPage();
      }
      pdf.addImage(imageData, "PNG", 0, 0, A4_WIDTH_MM, A4_HEIGHT_MM);
    }

    const orderNumber = receipt.orderNumber ?? receipt.orderId;
    pdf.save(`Invoice_${orderNumber}.pdf`);
  } finally {
    renderRoot.unmount();
    renderHost.remove();
  }
}