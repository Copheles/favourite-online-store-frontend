import {
  buildReceiptIframePrintLayoutCss,
  buildReceiptPrintPageCss,
  cssPixelsToMm,
} from "@/lib/receipt/buildReceiptPrintPageCss";
import { collectReceiptPrintStyles } from "@/lib/receipt/collectReceiptPrintStyles";

const RECEIPT_FONT_PREP = [
  '400 11px "Noto Sans"',
  '500 11px "Noto Sans"',
  '700 11px "Noto Sans"',
  '400 11px "Pyidaungsu"',
  '700 11px "Pyidaungsu"',
  '400 11px "Noto Sans Myanmar"',
] as const;

const DEFAULT_FONT_TIMEOUT_MS = 1800;

export type PrintReceiptInIframeOptions = {
  timeoutMs?: number;
};

type ReceiptPrintMeta = {
  paperWidthMm: number;
  isA4: boolean;
};

function readReceiptPrintMeta(root: HTMLElement): ReceiptPrintMeta {
  const paperWidthMm = Number(root.dataset.receiptPaperWidthMm);
  const isA4 = root.dataset.receiptIsA4 === "true";
  return {
    paperWidthMm:
      Number.isFinite(paperWidthMm) && paperWidthMm > 0 ? paperWidthMm : 58,
    isA4,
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
/** Tall enough that long receipts lay out fully instead of being clipped by the viewport. */
const PRINT_IFRAME_HEIGHT_PX = 10_000;

/**
 * Off-screen but rendered at real paper width, so layout and measurement match the print.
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

function waitForNextFrame(win: Window | null): Promise<void> {
  return new Promise((resolve) => {
    if (!win) {
      resolve();
      return;
    }
    win.requestAnimationFrame(() => resolve());
  });
}

async function waitForIframeDocument(iframe: HTMLIFrameElement): Promise<Document> {
  await new Promise<void>((resolve) => {
    if (iframe.contentDocument?.readyState === "complete") {
      resolve();
      return;
    }
    iframe.addEventListener("load", () => resolve(), { once: true });
  });

  const doc = iframe.contentDocument;
  if (!doc) {
    throw new Error("Receipt print iframe has no document");
  }

  const links = [...doc.querySelectorAll('link[rel="stylesheet"]')];
  await Promise.all(
    links.map(
      (link) =>
        new Promise<void>((resolve) => {
          if ((link as HTMLLinkElement).sheet) {
            resolve();
            return;
          }
          link.addEventListener("load", () => resolve(), { once: true });
          link.addEventListener("error", () => resolve(), { once: true });
        }),
    ),
  );

  return doc;
}

async function waitForDocumentFonts(
  doc: Document,
  timeoutMs: number,
): Promise<void> {
  const timeout = new Promise<void>((resolve) => {
    window.setTimeout(resolve, timeoutMs);
  });
  const fonts = doc.fonts;
  const ready = fonts ? fonts.ready : Promise.resolve();
  await Promise.race([ready, timeout]);

  if (fonts) {
    await Promise.allSettled(
      RECEIPT_FONT_PREP.map((spec) => fonts.load(spec)),
    );
  }
}

async function waitForImages(root: ParentNode): Promise<void> {
  const images = [...root.querySelectorAll("img")];
  await Promise.all(
    images.map(
      (img) =>
        new Promise<void>((resolve) => {
          if (img.complete) {
            resolve();
            return;
          }
          img.addEventListener("load", () => resolve(), { once: true });
          img.addEventListener("error", () => resolve(), { once: true });
        }),
    ),
  );
}

function measureReceiptHeightPx(doc: Document): number {
  const root =
    doc.querySelector<HTMLElement>(".receipt-print-root") ??
    doc.querySelector<HTMLElement>(".receipt-ticket");
  if (!root) {
    return doc.body.scrollHeight;
  }
  // Not body.scrollHeight: the iframe is intentionally tall, and app CSS may give body height:100%.
  return Math.max(root.getBoundingClientRect().height, root.scrollHeight);
}

function setFinalPageSizeStyle(doc: Document, css: string): void {
  const node = doc.getElementById("receipt-print-page-size");
  if (node) {
    node.textContent = css;
  }
}

function printIframeAndCleanup(iframe: HTMLIFrameElement): Promise<void> {
  return new Promise((resolve) => {
    const win = iframe.contentWindow;
    if (!win) {
      iframe.remove();
      resolve();
      return;
    }

    let finished = false;
    const finish = () => {
      if (finished) {
        return;
      }
      finished = true;
      win.removeEventListener("afterprint", finish);
      iframe.remove();
      resolve();
    };

    win.addEventListener("afterprint", finish);
    window.setTimeout(finish, 120_000);
    win.focus();
    win.print();
  });
}

export async function printReceiptInIframe(
  sourceRoot: HTMLElement,
  options?: PrintReceiptInIframeOptions,
): Promise<void> {
  const meta = readReceiptPrintMeta(sourceRoot);
  const timeoutMs = options?.timeoutMs ?? DEFAULT_FONT_TIMEOUT_MS;
  const styles = collectReceiptPrintStyles();
  const layoutCss = buildReceiptIframePrintLayoutCss(
    meta.paperWidthMm,
    meta.isA4,
  );

  const provisionalPageCss = buildReceiptPrintPageCss({
    isA4: meta.isA4,
    paperWidthMm: meta.paperWidthMm,
    contentHeightMm: meta.isA4 ? undefined : 400,
  });

  const receiptClone = cloneReceiptRoot(sourceRoot);
  const iframe = createHiddenPrintIframe(meta);

  try {
    const html = buildIframeDocumentHtml(
      receiptClone.outerHTML,
      provisionalPageCss,
      layoutCss,
      styles,
    );
    iframe.srcdoc = html;

    const doc = await waitForIframeDocument(iframe);
    await waitForDocumentFonts(doc, timeoutMs);
    await waitForImages(doc.body);

    if (!meta.isA4) {
      // Measure only after fonts + images, and after one layout frame.
      await waitForNextFrame(iframe.contentWindow);
      const heightPx = measureReceiptHeightPx(doc);
      const finalPageCss = buildReceiptPrintPageCss({
        isA4: false,
        paperWidthMm: meta.paperWidthMm,
        contentHeightMm: cssPixelsToMm(heightPx),
      });
      setFinalPageSizeStyle(doc, finalPageCss);
    }

    await printIframeAndCleanup(iframe);
  } catch (error) {
    iframe.remove();
    throw error;
  }
}