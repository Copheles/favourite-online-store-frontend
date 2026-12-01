const RECEIPT_FONT_PREP = [
  '400 11px "Noto Sans"',
  '500 11px "Noto Sans"',
  '700 11px "Noto Sans"',
  '400 11px "Pyidaungsu"',
  '700 11px "Pyidaungsu"',
  '400 11px "Noto Sans Myanmar"',
] as const;

const DEFAULT_TIMEOUT_MS = 1800;

/**
 * Waits for document fonts (with timeout), then opens the print dialog.
 */
export async function printWhenFontsReady(
  timeoutMs = DEFAULT_TIMEOUT_MS,
): Promise<void> {
  const timeout = new Promise<void>((resolve) => {
    window.setTimeout(resolve, timeoutMs);
  });

  const ready =
    typeof document !== "undefined" && document.fonts
      ? document.fonts.ready
      : Promise.resolve();

  await Promise.race([ready, timeout]);

  if (typeof document !== "undefined" && document.fonts) {
    await Promise.allSettled(
      RECEIPT_FONT_PREP.map((spec) => document.fonts.load(spec)),
    );
  }

  window.print();
}