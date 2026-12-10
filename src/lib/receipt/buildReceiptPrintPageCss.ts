export type ReceiptPrintPageCssInput = {
  isA4: boolean;
  paperWidthMm: number;
};

/** `@page` rule only (no `@media` wrapper). */
export function buildReceiptAtPageRule(input: ReceiptPrintPageCssInput): string {
  if (input.isA4) {
    return "@page { size: A4 portrait; margin: 10mm; }";
  }
  // Thermal: no custom `size` height — many ESC/POS drivers ignore it and feed max roll length.
  // Paper width is applied via buildReceiptIframePrintLayoutCss, not @page.
  return "@page { margin: 0; }";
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
  .receipt-print-closing-totals,
  .receipt-print-closing-footer,
  .receipt-order-note--avoid-break {
    break-inside: avoid;
    page-break-inside: avoid;
  }
}
`;
}