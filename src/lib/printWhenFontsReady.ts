import { printReceiptInIframe } from "@/lib/receipt/printReceiptInIframe";

/**
 * Prints `#receipt-print` in an isolated iframe (styles/fonts/images capped at 800ms).
 */
export async function printWhenFontsReady(): Promise<void> {
  const root = document.getElementById("receipt-print");
  if (!root) {
    return;
  }

  const printRequestedAt = import.meta.env.DEV ? performance.now() : undefined;
  await printReceiptInIframe(root, { printRequestedAt });
}