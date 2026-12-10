/** CSS reference pixel density (96dpi) used for mm conversion. */
export const CSS_PIXELS_PER_MM = 96 / 25.4;

export const RECEIPT_THERMAL_PAGE_HEIGHT_PADDING_MM = 3;
/** Extra slack for sub-pixel layout differences between measuring and printing. */
export const RECEIPT_THERMAL_PAGE_HEIGHT_SAFETY_MM = 1;
/** Shortest roll page we emit, so an empty/failed measurement still prints something sane. */
export const RECEIPT_THERMAL_MIN_PAGE_HEIGHT_MM = 40;

export type ReceiptPrintPageCssInput = {
  isA4: boolean;
  paperWidthMm: number;
  /** Measured content height in mm (thermal only). */
  contentHeightMm?: number;
  heightPaddingMm?: number;
};

export function cssPixelsToMm(px: number): number {
  if (!Number.isFinite(px) || px < 0) {
    return 0;
  }
  return (px * 25.4) / 96;
}

export function roundReceiptPageHeightMm(heightMm: number): number {
  return Math.ceil(heightMm * 10) / 10;
}

export function thermalPageHeightMm(
  contentHeightMm: number,
  paddingMm = RECEIPT_THERMAL_PAGE_HEIGHT_PADDING_MM,
): number {
  const content =
    Number.isFinite(contentHeightMm) && contentHeightMm > 0 ? contentHeightMm : 0;
  return Math.max(
    roundReceiptPageHeightMm(
      content + paddingMm + RECEIPT_THERMAL_PAGE_HEIGHT_SAFETY_MM,
    ),
    RECEIPT_THERMAL_MIN_PAGE_HEIGHT_MM,
  );
}

/** `@page` rule only (no `@media` wrapper). */
export function buildReceiptAtPageRule(input: ReceiptPrintPageCssInput): string {
  if (input.isA4) {
    return "@page { size: A4 portrait; margin: 10mm; }";
  }

  const widthMm = Math.round(input.paperWidthMm);
  const pad = input.heightPaddingMm ?? RECEIPT_THERMAL_PAGE_HEIGHT_PADDING_MM;
  const content = input.contentHeightMm ?? 1;
  const heightMm = thermalPageHeightMm(content, pad);
  return `@page { size: ${widthMm}mm ${heightMm}mm; margin: 0; }`;
}

export function buildReceiptPrintPageCss(input: ReceiptPrintPageCssInput): string {
  return `@media print {
  ${buildReceiptAtPageRule(input)}
}`;
}

/** Reset + break rules injected into the print iframe document. */
export function buildReceiptIframePrintLayoutCss(
  paperWidthMm: number,
  isA4: boolean,
): string {
  const widthRule = isA4
    ? "width: auto; max-width: 100%;"
    : `width: ${Math.round(paperWidthMm)}mm; max-width: ${Math.round(paperWidthMm)}mm;`;

  return `
html, body {
  margin: 0;
  padding: 0;
  background: #fff;
  ${isA4 ? "" : `width: ${Math.round(paperWidthMm)}mm; max-width: ${Math.round(paperWidthMm)}mm;`}
}

.receipt-print-root {
  position: static !important;
  display: block !important;
  border: none !important;
  border-radius: 0 !important;
  box-shadow: none !important;
  padding: 0 !important;
  margin: 0 auto !important;
  ${widthRule}
}

.receipt-ticket {
  box-sizing: border-box;
}

@media print {
  .receipt-ticket {
    padding: 1mm 1.25mm 2mm;
  }

  .receipt-logo {
    filter: none;
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
  }

  .receipt-divider {
    border-top-width: 1.5px;
  }

  .receipt-items thead {
    display: table-header-group;
  }

  .receipt-items tr {
    break-inside: avoid;
    page-break-inside: avoid;
  }

  .receipt-totals-table,
  .receipt-pay-block,
  .receipt-print-closing {
    break-inside: avoid;
    page-break-inside: avoid;
  }
}
`;
}