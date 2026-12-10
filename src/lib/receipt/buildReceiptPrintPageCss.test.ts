import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  buildReceiptAtPageRule,
  buildReceiptPrintPageCss,
  cssPixelsToMm,
  CSS_PIXELS_PER_MM,
  RECEIPT_THERMAL_MIN_PAGE_HEIGHT_MM,
  RECEIPT_THERMAL_PAGE_HEIGHT_PADDING_MM,
  RECEIPT_THERMAL_PAGE_HEIGHT_SAFETY_MM,
  thermalPageHeightMm,
} from "@/lib/receipt/buildReceiptPrintPageCss";

describe("buildReceiptPrintPageCss", () => {
  it("converts CSS pixels to millimeters at 96dpi", () => {
    assert.ok(Math.abs(CSS_PIXELS_PER_MM - 3.779527559) < 0.0001);
    assert.ok(Math.abs(cssPixelsToMm(96) - 25.4) < 0.01);
    assert.ok(Math.abs(cssPixelsToMm(377.95) - 100) < 0.2);
  });

  it("emits A4 portrait @page with 10mm margin", () => {
    assert.equal(
      buildReceiptAtPageRule({ isA4: true, paperWidthMm: 210 }),
      "@page { size: A4 portrait; margin: 10mm; }",
    );
  });

  it("emits thermal @page with explicit width and measured height + padding", () => {
    const rule = buildReceiptAtPageRule({
      isA4: false,
      paperWidthMm: 58,
      contentHeightMm: 120.04,
    });
    const expectedHeight = thermalPageHeightMm(
      120.04,
      RECEIPT_THERMAL_PAGE_HEIGHT_PADDING_MM,
    );
    assert.equal(
      rule,
      `@page { size: 58mm ${expectedHeight}mm; margin: 0; }`,
    );
  });

  it("adds padding + safety margin and rounds up to 0.1mm", () => {
    assert.equal(
      thermalPageHeightMm(120.04, 3),
      Math.ceil((120.04 + 3 + RECEIPT_THERMAL_PAGE_HEIGHT_SAFETY_MM) * 10) / 10,
    );
    assert.ok(thermalPageHeightMm(120.04, 3) >= 120.04 + 3);
  });

  it("enforces a minimum thermal page height", () => {
    assert.equal(thermalPageHeightMm(0), RECEIPT_THERMAL_MIN_PAGE_HEIGHT_MM);
    assert.equal(thermalPageHeightMm(Number.NaN), RECEIPT_THERMAL_MIN_PAGE_HEIGHT_MM);
    assert.equal(thermalPageHeightMm(5), RECEIPT_THERMAL_MIN_PAGE_HEIGHT_MM);
  });

  it("wraps @page in @media print for document injection", () => {
    const css = buildReceiptPrintPageCss({
      isA4: false,
      paperWidthMm: 80,
      contentHeightMm: 200,
    });
    assert.match(css, /^@media print \{/);
    assert.match(css, /size: 80mm/);
  });
});