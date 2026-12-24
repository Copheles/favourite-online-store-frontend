import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  buildReceiptAtPageRule,
  buildReceiptIframePrintLayoutCss,
  buildReceiptPrintPageCss,
  getPrintableWidthMm,
} from "@/lib/receipt/buildReceiptPrintPageCss";

describe("buildReceiptPrintPageCss", () => {
  it("emits A4 portrait @page with 10mm margin", () => {
    assert.equal(
      buildReceiptAtPageRule({ isA4: true, paperWidthMm: 210 }),
      "@page { size: A4 portrait; margin: 10mm; }",
    );
  });

  it("emits thermal @page with paper width and auto height", () => {
    assert.equal(
      buildReceiptAtPageRule({ isA4: false, paperWidthMm: 80 }),
      "@page { size: 80mm auto; margin: 0; }",
    );
    assert.equal(
      buildReceiptAtPageRule({ isA4: false, paperWidthMm: 58 }),
      "@page { size: 58mm auto; margin: 0; }",
    );
  });

  it("never emits a numeric page height for thermal paper", () => {
    for (const paperWidthMm of [58, 65, 80]) {
      const rule = buildReceiptAtPageRule({ isA4: false, paperWidthMm });
      assert.doesNotMatch(rule, /size:\s*\d+mm\s+\d/);
      assert.match(rule, /size: \d+mm auto;/);
    }
  });

  it("wraps @page in @media print for document injection", () => {
    const css = buildReceiptPrintPageCss({ isA4: false, paperWidthMm: 80 });
    assert.match(css, /^@media print \{/);
    assert.match(css, /size: 80mm auto/);
    assert.match(css, /margin: 0/);
  });
});

describe("getPrintableWidthMm", () => {
  it("maps 58mm to 48mm and 80mm to 72mm", () => {
    assert.equal(getPrintableWidthMm(58), 48);
    assert.equal(getPrintableWidthMm(80), 72);
  });

  it("subtracts 8mm for other thermal widths, minimum 40mm", () => {
    assert.equal(getPrintableWidthMm(65), 57);
    assert.equal(getPrintableWidthMm(50), 42);
    assert.equal(getPrintableWidthMm(40), 40);
  });
});

describe("buildReceiptIframePrintLayoutCss", () => {
  it("lays out thermal html/body, root and ticket at the printable width", () => {
    for (const [paper, printable] of [
      [58, 48],
      [65, 57],
      [80, 72],
    ] as const) {
      const css = buildReceiptIframePrintLayoutCss(paper, false);
      assert.match(css, new RegExp(`html, body \\{[^}]*width: ${printable}mm; max-width: ${printable}mm;`));
      assert.match(
        css,
        new RegExp(`\\.receipt-print-root \\{[^}]*width: ${printable}mm !important`),
      );
      assert.match(
        css,
        new RegExp(`\\.receipt-print-root \\{[^}]*max-width: ${printable}mm !important`),
      );
      assert.match(
        css,
        new RegExp(`\\.receipt-ticket \\{[^}]*max-width: ${printable}mm !important`),
      );
      assert.doesNotMatch(css, new RegExp(`width: ${paper}mm`));
      assert.match(css, /box-sizing: border-box/);
      assert.match(css, /margin: 0 !important/);
    }
  });

  it("keeps A4 fluid (no fixed mm width)", () => {
    const css = buildReceiptIframePrintLayoutCss(210, true);
    assert.doesNotMatch(css, /width: \d+mm/);
    assert.match(css, /max-width: 100%/);
  });

  it("keeps row/closing break-inside avoid rules", () => {
    const css = buildReceiptIframePrintLayoutCss(80, false);
    assert.match(css, /\.receipt-items tr \{\s*break-inside: avoid/);
    assert.match(css, /\.receipt-print-closing-totals/);
  });

  it("omits zoom when scalePercent is 100", () => {
    const css = buildReceiptIframePrintLayoutCss(80, false, 100);
    assert.doesNotMatch(css, /zoom:/);
  });

  it("emits zoom on receipt-print-root when scalePercent is 90", () => {
    const css = buildReceiptIframePrintLayoutCss(80, false, 90);
    assert.match(css, /@media print \{[\s\S]*\.receipt-print-root \{\s*zoom: 90%;\s*\}/);
  });
});