import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { shouldRescanReceiptPrintStylesCache } from "@/lib/receipt/collectReceiptPrintStyles";

describe("shouldRescanReceiptPrintStylesCache", () => {
  it("rescans when there is no cache", () => {
    assert.equal(shouldRescanReceiptPrintStylesCache(null, 5), true);
  });

  it("rescans when document.styleSheets count changed", () => {
    assert.equal(
      shouldRescanReceiptPrintStylesCache(
        { styleSheetCount: 3, usedFallback: false },
        4,
      ),
      true,
    );
  });

  it("rescans when the cached scan used the include-everything fallback", () => {
    assert.equal(
      shouldRescanReceiptPrintStylesCache(
        { styleSheetCount: 3, usedFallback: true },
        3,
      ),
      true,
    );
  });

  it("reuses cache when count matches and fallback was not used", () => {
    assert.equal(
      shouldRescanReceiptPrintStylesCache(
        { styleSheetCount: 7, usedFallback: false },
        7,
      ),
      false,
    );
  });
});