import { printReceiptInIframe } from "@/lib/receipt/printReceiptInIframe";

const DEFAULT_TIMEOUT_MS = 1800;

/**
 * Prints `#receipt-print` in an isolated iframe after fonts and logo are ready.
 */
export async function printWhenFontsReady(
  timeoutMs = DEFAULT_TIMEOUT_MS,
): Promise<void> {
  const root = document.getElementById("receipt-print");
  if (!root) {
    return;
  }

  await printReceiptInIframe(root, { timeoutMs });
}