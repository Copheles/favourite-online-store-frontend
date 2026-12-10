const INVOICE_FONT_PREP = [
  '400 13px "Noto Sans"',
  '700 13px "Noto Sans"',
  '400 13px "Pyidaungsu"',
  '700 13px "Pyidaungsu"',
  '400 13px "Noto Sans Myanmar"',
] as const;

const DEFAULT_TIMEOUT_MS = 2500;

export type WaitForInvoiceFontsResult = {
  fontsLoaded: boolean;
  timedOut: boolean;
};

export async function waitForInvoiceFonts(
  timeoutMs = DEFAULT_TIMEOUT_MS,
): Promise<WaitForInvoiceFontsResult> {
  let timedOut = false;
  const timeout = new Promise<void>((resolve) => {
    window.setTimeout(() => {
      timedOut = true;
      resolve();
    }, timeoutMs);
  });

  const ready =
    typeof document !== "undefined" && document.fonts
      ? document.fonts.ready
      : Promise.resolve();

  await Promise.race([ready, timeout]);

  let fontsLoaded = true;
  if (typeof document !== "undefined" && document.fonts) {
    const results = await Promise.allSettled(
      INVOICE_FONT_PREP.map((spec) => document.fonts.load(spec)),
    );
    fontsLoaded = results.every((result, index) => {
      if (result.status === "rejected") {
        return false;
      }
      const spec = INVOICE_FONT_PREP[index]!;
      return document.fonts.check(spec);
    });
  }

  return { fontsLoaded: fontsLoaded && !timedOut, timedOut };
}