import { RECEIPT_FONT_SPECS } from "@/lib/receipt/preloadReceiptFonts";
import {
  receiptPrintRootPresent,
  waitForReceiptIframeDocument,
} from "@/lib/receipt/waitForReceiptIframeDocument";

export const RECEIPT_PRINT_PREPARE_TIMEOUT_MS = 800;
/** Max time from `srcdoc` assignment until print (includes the 800ms prepare budget). */
export const RECEIPT_IFRAME_MAX_TOTAL_WAIT_MS = 3000;

/** Thrown when the print iframe never receives `.receipt-print-root`. */
export const RECEIPT_PRINT_NOT_READY = "RECEIPT_PRINT_NOT_READY";

export function delay(ms: number): Promise<void> {
  return new Promise((resolve) => {
    globalThis.setTimeout(resolve, ms);
  });
}

/**
 * Resolves when all promises settle or when `timeoutMs` elapses, whichever comes first.
 * The sleep timer is cleared when the race completes.
 */
export async function runWithOverallTimeout(
  tasks: Promise<unknown>[],
  timeoutMs: number,
): Promise<void> {
  let timeoutId: ReturnType<typeof globalThis.setTimeout> | undefined;
  const timeout = new Promise<void>((resolve) => {
    timeoutId = globalThis.setTimeout(resolve, timeoutMs);
  });
  try {
    await Promise.race([Promise.allSettled(tasks), timeout]);
  } finally {
    if (timeoutId !== undefined) {
      globalThis.clearTimeout(timeoutId);
    }
  }
}

function waitForStylesheetLinks(doc: Document): Promise<void> {
  const links = [...doc.querySelectorAll('link[rel="stylesheet"]')];
  if (links.length === 0) {
    return Promise.resolve();
  }
  return Promise.all(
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
  ).then(() => undefined);
}

function waitForReceiptFonts(doc: Document): Promise<void> {
  const fonts = doc.fonts;
  if (!fonts) {
    return Promise.resolve();
  }
  const ready = fonts.ready.then(() =>
    Promise.allSettled(RECEIPT_FONT_SPECS.map((spec) => fonts.load(spec))),
  );
  return ready.then(() => undefined);
}

function waitForImages(root: ParentNode): Promise<void> {
  const images = [...root.querySelectorAll("img")];
  if (images.length === 0) {
    return Promise.resolve();
  }
  return Promise.all(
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
  ).then(() => undefined);
}

async function waitForReceiptResources(doc: Document): Promise<Document> {
  await Promise.all([
    waitForStylesheetLinks(doc),
    waitForReceiptFonts(doc),
    waitForImages(doc.body),
  ]);
  return doc;
}

/**
 * Call `waitForReceiptIframeDocument` first, then set `iframe.srcdoc`, then await this.
 * `prepareStartedAt` should be recorded immediately after assigning `srcdoc`.
 */
export async function finishReceiptIframePrepare(
  iframe: HTMLIFrameElement,
  docReadyPromise: Promise<Document>,
  prepareStartedAt: number,
  prepareTimeoutMs: number = RECEIPT_PRINT_PREPARE_TIMEOUT_MS,
  maxTotalWaitMs: number = RECEIPT_IFRAME_MAX_TOTAL_WAIT_MS,
): Promise<Document> {
  const pipeline = docReadyPromise.then((doc) => waitForReceiptResources(doc));

  await runWithOverallTimeout([pipeline], prepareTimeoutMs);

  let doc = iframe.contentDocument;
  if (doc && receiptPrintRootPresent(doc)) {
    return doc;
  }

  const remaining = maxTotalWaitMs - (performance.now() - prepareStartedAt);
  if (remaining > 0) {
    doc = await waitForReceiptIframeDocument(
      iframe,
      receiptPrintRootPresent,
      remaining,
    );
    if (receiptPrintRootPresent(doc)) {
      return doc;
    }
  }

  throw new Error(RECEIPT_PRINT_NOT_READY);
}