/** Font specs used by receipt-print.css (Noto Sans + Myanmar stack). */
export const RECEIPT_FONT_SPECS = [
  '400 11px "Noto Sans"',
  '700 11px "Noto Sans"',
  '400 11px "Noto Sans Myanmar"',
  '400 11px "Pyidaungsu"',
] as const;

let preloadStarted = false;

/** Warm receipt fonts once so print does not wait on slow networks. */
export function preloadReceiptFonts(): void {
  if (preloadStarted || typeof document === "undefined") {
    return;
  }
  preloadStarted = true;
  const fonts = document.fonts;
  if (!fonts) {
    return;
  }
  void Promise.allSettled(
    RECEIPT_FONT_SPECS.map((spec) => fonts.load(spec)),
  );
}

/** Reset preload guard (tests only). */
export function resetReceiptFontPreloadForTests(): void {
  preloadStarted = false;
}