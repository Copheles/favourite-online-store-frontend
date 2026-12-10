/** True when the srcdoc receipt clone is in the iframe (id is stripped; class remains). */
export function receiptPrintRootPresent(doc: Document): boolean {
  return doc.querySelector(".receipt-print-root") !== null;
}

/**
 * Resolves when a `load` event fires and `isReady(doc)` is true.
 * Attach by calling this before assigning `iframe.srcdoc`.
 */
export function waitForReceiptIframeDocument(
  iframe: HTMLIFrameElement,
  isReady: (doc: Document) => boolean,
  maxWaitMs?: number,
): Promise<Document> {
  return new Promise((resolve, reject) => {
    let settled = false;
    let timeoutId: ReturnType<typeof globalThis.setTimeout> | undefined;

    const cleanup = () => {
      iframe.removeEventListener("load", onLoad);
      if (timeoutId !== undefined) {
        globalThis.clearTimeout(timeoutId);
      }
    };

    const tryResolve = () => {
      if (settled) {
        return;
      }
      const doc = iframe.contentDocument;
      if (doc && isReady(doc)) {
        settled = true;
        cleanup();
        resolve(doc);
      }
    };

    const onLoad = () => {
      tryResolve();
    };

    iframe.addEventListener("load", onLoad);
    tryResolve();

    if (maxWaitMs !== undefined && maxWaitMs > 0) {
      timeoutId = globalThis.setTimeout(() => {
        if (settled) {
          return;
        }
        settled = true;
        cleanup();
        const doc = iframe.contentDocument;
        if (doc) {
          resolve(doc);
          return;
        }
        reject(new Error("Receipt print iframe document timed out"));
      }, maxWaitMs);
    }
  });
}