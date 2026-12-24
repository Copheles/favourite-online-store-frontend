export type ReceiptPrintPageCssInput = {
  isA4: boolean;
  paperWidthMm: number;
};

const THERMAL_PRINTABLE_WIDTH_MM: Readonly<Record<number, number>> = {
  58: 48,
  80: 72,
};
/** Thermal drivers leave ~8mm unprintable (e.g. "80(72.1)"); never go below this. */
const THERMAL_UNPRINTABLE_MM = 8;
const MIN_PRINTABLE_WIDTH_MM = 40;

/**
 * Width the driver can actually print on a thermal roll (thermal only).
 * 58mm -> 48mm, 80mm -> 72mm, other widths -> paper - 8mm (min 40mm).
 */
export function getPrintableWidthMm(paperWidthMm: number): number {
  const paper = Math.round(paperWidthMm);
  return (
    THERMAL_PRINTABLE_WIDTH_MM[paper] ??
    Math.max(paper - THERMAL_UNPRINTABLE_MM, MIN_PRINTABLE_WIDTH_MM)
  );
}

/** `@page` rule only (no `@media` wrapper). */
export function buildReceiptAtPageRule(input: ReceiptPrintPageCssInput): string {
  if (input.isA4) {
    return "@page { size: A4 portrait; margin: 10mm; }";
  }
  // Thermal: paper WIDTH only, height stays `auto`. A numeric height makes ESC/POS drivers
  // feed the max roll length (long blank paper). Without a width the driver's default paper
  // is used and the right edge is cropped.
  return `@page { size: ${Math.round(input.paperWidthMm)}mm auto; margin: 0; }`;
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
  scalePercent = 100,
): string {
  // Thermal content is laid out at the printable width, left aligned, so the driver
  // never crops the right-most (Amount) column. `!important` beats the inline
  // `max-width: <paper>mm` that ReceiptTicket sets for the on-screen preview.
  const printable = `${getPrintableWidthMm(paperWidthMm)}mm`;
  const bodyWidthRule = isA4 ? "" : `width: ${printable}; max-width: ${printable};`;
  const rootLayoutRule = isA4
    ? "margin: 0 auto !important; width: auto; max-width: 100%;"
    : `margin: 0 !important; width: ${printable} !important; max-width: ${printable} !important;`;
  const ticketWidthRule = isA4
    ? ""
    : `width: 100%; max-width: ${printable} !important; margin: 0 !important;`;

  const roundedScale = Math.round(scalePercent);
  const printZoomRule =
    roundedScale === 100
      ? ""
      : `
  .receipt-print-root {
    zoom: ${roundedScale}%;
  }`;

  return `
html, body {
  margin: 0;
  padding: 0;
  background: #fff;
  ${bodyWidthRule}
}

.receipt-print-root {
  position: static !important;
  display: block !important;
  border: none !important;
  border-radius: 0 !important;
  box-shadow: none !important;
  padding: 0 !important;
  box-sizing: border-box;
  ${rootLayoutRule}
}

.receipt-ticket {
  box-sizing: border-box;
  ${ticketWidthRule}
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
  .receipt-print-closing-totals,
  .receipt-print-closing-footer,
  .receipt-order-note--avoid-break {
    break-inside: avoid;
    page-break-inside: avoid;
  }${printZoomRule}
}
`;
}