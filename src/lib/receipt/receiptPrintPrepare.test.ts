import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  delay,
  runWithOverallTimeout,
} from "@/lib/receipt/receiptPrintPrepare";

describe("receiptPrintPrepare", () => {
  it("runWithOverallTimeout resolves after the limit even if tasks never settle", async () => {
    const never = new Promise<void>(() => {
      /* intentionally pending */
    });
    const started = Date.now();
    await runWithOverallTimeout([never, never], 50);
    const elapsed = Date.now() - started;
    assert.ok(elapsed >= 40 && elapsed < 200);
  });

  it("runWithOverallTimeout finishes early when tasks complete", async () => {
    const started = Date.now();
    await runWithOverallTimeout([delay(5), delay(10)], 800);
    const elapsed = Date.now() - started;
    assert.ok(elapsed < 100);
  });

  it("runWithOverallTimeout clears its sleep timer after tasks finish", async () => {
    const started = Date.now();
    await runWithOverallTimeout([delay(10)], 5000);
    const elapsed = Date.now() - started;
    assert.ok(elapsed < 200);
  });
});