import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  formatOrderNoteForPrint,
  isShortReceiptOrderNote,
} from "@/lib/orderNotePrint";

describe("formatOrderNoteForPrint", () => {
  it("returns null for null, undefined, empty and whitespace", () => {
    assert.equal(formatOrderNoteForPrint(null), null);
    assert.equal(formatOrderNoteForPrint(undefined), null);
    assert.equal(formatOrderNoteForPrint(""), null);
    assert.equal(formatOrderNoteForPrint("   \n  "), null);
  });

  it("trims and keeps single-line text", () => {
    assert.equal(formatOrderNoteForPrint("  hello  "), "hello");
  });

  it("normalises CRLF and CR to LF", () => {
    assert.equal(formatOrderNoteForPrint("a\r\nb\rc"), "a\nb\nc");
  });

  it("collapses three or more blank lines to one blank line", () => {
    assert.equal(formatOrderNoteForPrint("line1\n\n\n\nline2"), "line1\n\nline2");
  });

  it("preserves intentional two-line breaks", () => {
    assert.equal(formatOrderNoteForPrint("မှတ်ချက်\nဒုတိယလိုင်း"), "မှတ်ချက်\nဒုတိယလိုင်း");
  });

  it("handles very long single-line text without truncation", () => {
    const long = "က".repeat(500);
    assert.equal(formatOrderNoteForPrint(long), long);
    assert.equal(formatOrderNoteForPrint(long)?.length, 500);
  });
});

describe("isShortReceiptOrderNote", () => {
  it("treats brief notes as short", () => {
    assert.equal(isShortReceiptOrderNote("abc"), true);
    assert.equal(isShortReceiptOrderNote("a\nb\nc"), true);
  });

  it("treats long or multi-line notes as not short", () => {
    assert.equal(isShortReceiptOrderNote("x".repeat(121)), false);
    assert.equal(isShortReceiptOrderNote("a\nb\nc\nd"), false);
  });
});