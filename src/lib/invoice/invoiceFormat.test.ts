import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  formatInvoiceDate,
  formatInvoiceDiscount,
  formatInvoiceMoney,
  formatInvoicePrintTimestamp,
  INVOICE_FORMAT_TIMEZONE,
} from "@/lib/invoice/invoiceFormat";

describe("invoiceFormat", () => {
  it("uses Asia/Yangon timezone constant", () => {
    assert.equal(INVOICE_FORMAT_TIMEZONE, "Asia/Yangon");
  });

  it("formats order dates in DD-MM-YY", () => {
    assert.equal(formatInvoiceDate("2026-03-15"), "15-03-26");
  });

  it("formats UTC midnight instants using Asia/Yangon calendar day", () => {
    assert.equal(formatInvoiceDate("2026-12-10T00:00:00.000Z"), "10-12-26");
  });

  it("formats evening UTC instants that are the next Yangon day", () => {
    assert.equal(formatInvoiceDate("2026-12-09T17:30:00.000Z"), "10-12-26");
  });

  it("formats print timestamp with time then date", () => {
    const formatted = formatInvoicePrintTimestamp(
      new Date("2026-06-01T18:30:00+06:30"),
    );
    assert.match(formatted, /^\d{2}:\d{2} \d{2}-\d{2}-\d{2}$/);
    assert.equal(formatted, "18:30 01-06-26");
  });

  it("formats money without decimals", () => {
    assert.equal(formatInvoiceMoney(12500.4), "12,500");
  });

  it("formats discount with a leading minus", () => {
    assert.equal(formatInvoiceDiscount(500), "-500");
    assert.equal(formatInvoiceDiscount(0), "0");
  });
});