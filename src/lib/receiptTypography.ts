import type { ReceiptFontSize } from "@/lib/printSettingsStorage";

const FONT_SIZE_MULTIPLIER: Record<ReceiptFontSize, number> = {
  small: 0.9,
  medium: 1,
  large: 1.175,
};

/** Interpolate 58mm → 80mm; below/above scale proportionally from anchor. */
function scaleByPaper(mm: number, at58: number, at80: number): number {
  if (mm <= 58) return (at58 * mm) / 58;
  if (mm >= 80) return (at80 * mm) / 80;
  const t = (mm - 58) / (80 - 58);
  return at58 + t * (at80 - at58);
}

function px(value: number): string {
  return `${(Math.round(value * 10) / 10).toFixed(1).replace(/\.0$/, "")}px`;
}

export function buildReceiptTypographyVars(
  paperWidthMm: number,
  fontSize: ReceiptFontSize = "medium",
): Record<string, string> {
  const mul = FONT_SIZE_MULTIPLIER[fontSize];

  const fontBase = scaleByPaper(paperWidthMm, 10.5, 13) * mul;
  const fontShopName = scaleByPaper(paperWidthMm, 11.5, 15) * mul;
  const fontShopLine = scaleByPaper(paperWidthMm, 8.5, 11) * mul;
  const fontMeta = scaleByPaper(paperWidthMm, 9.5, 12.5) * mul;
  const fontItems = scaleByPaper(paperWidthMm, 8.8, 12.5) * mul;
  const fontTotals = scaleByPaper(paperWidthMm, 11, 15) * mul;
  const fontTotalsStrong = scaleByPaper(paperWidthMm, 12, 16) * mul;
  const fontFooter = scaleByPaper(paperWidthMm, 9, 11) * mul;
  const fontOrderTime = scaleByPaper(paperWidthMm, 13, 16) * mul;
  const fontSerial = scaleByPaper(paperWidthMm, 17, 21) * mul;

  const lineHeight = scaleByPaper(paperWidthMm, 1.3, 1.45);
  const textLineHeight = Math.min(1.55, lineHeight + 0.12);

  // Percent of the printable table width; sized so 7-digit money (9,999,999) fits.
  const colName = scaleByPaper(paperWidthMm, 33, 37);
  const colQty = scaleByPaper(paperWidthMm, 11, 10);
  const colPrice = scaleByPaper(paperWidthMm, 28, 26.5);
  const colAmount = scaleByPaper(paperWidthMm, 28, 26.5);

  const logoMm = scaleByPaper(paperWidthMm, 14, 18);
  const blockGap = scaleByPaper(paperWidthMm, 1.5, 2.5);
  const valueColMin = scaleByPaper(paperWidthMm, 16, 24);

  return {
    "--receipt-font-base": px(fontBase),
    "--receipt-font-shop-name": px(fontShopName),
    "--receipt-font-shop-line": px(fontShopLine),
    "--receipt-font-meta": px(fontMeta),
    "--receipt-font-items": px(fontItems),
    "--receipt-font-totals": px(fontTotals),
    "--receipt-font-totals-strong": px(fontTotalsStrong),
    "--receipt-font-footer": px(fontFooter),
    "--receipt-font-order-time": px(fontOrderTime),
    "--receipt-font-serial": px(fontSerial),
    "--receipt-line-height": String(Math.round(lineHeight * 100) / 100),
    "--receipt-line-height-text": String(Math.round(textLineHeight * 100) / 100),
    "--receipt-col-name": `${colName.toFixed(1)}%`,
    "--receipt-col-qty": `${colQty.toFixed(1)}%`,
    "--receipt-col-price": `${colPrice.toFixed(1)}%`,
    "--receipt-col-amount": `${colAmount.toFixed(1)}%`,
    "--receipt-logo-size": `${logoMm.toFixed(1)}mm`,
    "--receipt-block-gap": `${blockGap.toFixed(1)}mm`,
    "--receipt-value-col-min": `${valueColMin.toFixed(1)}mm`,
  };
}