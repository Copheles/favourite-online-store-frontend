import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  buildReceiptAtPageRule,
  buildReceiptPrintPageCss,
} from "@/lib/receipt/buildReceiptPrintPageCss";

describe("buildReceiptPrintPageCss", () => {
  it("emits A4 portrait @page with 10mm margin", () => {
    assert.equal(
      buildReceiptAtPageRule({ isA4: true, paperWidthMm: 210 }),
      "@page { size: A4 portrait; margin: 10mm; }",
    );
  });

  it("emits thermal @page with margin 0 only (no custom size height)", () => {
    const rule = buildReceiptAtPageRule({
      isA4: false,
      paperWidthMm: 58,
    });
    assert.equal(rule, "@page { margin: 0; }");
    assert.doesNotMatch(rule, /size:\s*\d+mm\s+\d+mm/);
    assert.doesNotMatch(rule, /size:\s*58mm/);
  });

  it("thermal @page is the same for all paper widths", () => {
    const rule80 = buildReceiptAtPageRule({
      isA4: false,
      paperWidthMm: 80,
    });
    assert.equal(rule80, "@page { margin: 0; }");
  });

  it("wraps @page in @media print for document injection", () => {
    const css = buildReceiptPrintPageCss({
      isA4: false,
      paperWidthMm: 80,
    });
    assert.match(css, /^@media print \{/);
    assert.match(css, /margin: 0/);
    assert.doesNotMatch(css, /size:\s*80mm/);
  });
});