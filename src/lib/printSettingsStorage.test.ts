import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it } from "node:test";

import {
  clampReceiptScalePercent,
  DEFAULT_RECEIPT_SCALE_PERCENT,
  getStoredReceiptPrintPreferences,
  saveReceiptPrintPreferences,
} from "@/lib/printSettingsStorage";

const STORAGE_KEY = "pos-receipt-paper-v1";

type StorageMock = Storage & { _data: Map<string, string> };

function createStorageMock(): StorageMock {
  const data = new Map<string, string>();
  return {
    _data: data,
    get length() {
      return data.size;
    },
    clear() {
      data.clear();
    },
    getItem(key: string) {
      return data.get(key) ?? null;
    },
    key(index: number) {
      return Array.from(data.keys())[index] ?? null;
    },
    removeItem(key: string) {
      data.delete(key);
    },
    setItem(key: string, value: string) {
      data.set(key, value);
    },
  };
}

describe("clampReceiptScalePercent", () => {
  it("defaults invalid values to 100", () => {
    assert.equal(clampReceiptScalePercent(Number.NaN), DEFAULT_RECEIPT_SCALE_PERCENT);
  });

  it("clamps below 70 to 70 and above 110 to 110", () => {
    assert.equal(clampReceiptScalePercent(50), 70);
    assert.equal(clampReceiptScalePercent(120), 110);
    assert.equal(clampReceiptScalePercent(89.6), 90);
  });
});

describe("getStoredReceiptPrintPreferences scalePercent", () => {
  const originalStorage = globalThis.localStorage;

  beforeEach(() => {
    Object.defineProperty(globalThis, "localStorage", {
      value: createStorageMock(),
      configurable: true,
    });
  });

  afterEach(() => {
    Object.defineProperty(globalThis, "localStorage", {
      value: originalStorage,
      configurable: true,
    });
  });

  it("defaults to 100 when nothing is stored", () => {
    assert.equal(getStoredReceiptPrintPreferences().scalePercent, 100);
  });

  it("defaults to 100 for legacy JSON without scalePercent", () => {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        paper: { kind: "thermal", widthMm: 80 },
        fontSize: "medium",
      }),
    );
    assert.equal(getStoredReceiptPrintPreferences().scalePercent, 100);
  });

  it("persists and clamps scalePercent on save", () => {
    saveReceiptPrintPreferences({
      paper: { kind: "shopDefault" },
      fontSize: "medium",
      scalePercent: 90,
    });
    assert.equal(getStoredReceiptPrintPreferences().scalePercent, 90);

    saveReceiptPrintPreferences({
      paper: { kind: "shopDefault" },
      fontSize: "medium",
      scalePercent: 65,
    });
    assert.equal(getStoredReceiptPrintPreferences().scalePercent, 70);
  });
});