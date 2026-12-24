const RECEIPT_PAPER_KEY = "pos-receipt-paper-v1";

export const RECEIPT_PAPER_LIMITS = {
  minWidthMm: 30,
  maxWidthMm: 120,
} as const;

export const A4_WIDTH_MM = 210;
export const FALLBACK_PAPER_WIDTH_MM = 58;

export type ReceiptFontSize = "small" | "medium" | "large";

export const RECEIPT_FONT_SIZES: ReceiptFontSize[] = [
  "small",
  "medium",
  "large",
];

export const DEFAULT_RECEIPT_FONT_SIZE: ReceiptFontSize = "medium";

export const RECEIPT_PRINT_SCALE_LIMITS = { min: 70, max: 110 } as const;
export const DEFAULT_RECEIPT_SCALE_PERCENT = 100;

export type ReceiptPaperSetting =
  | { kind: "shopDefault" }
  | { kind: "thermal"; widthMm: number }
  | { kind: "a4" };

export const DEFAULT_RECEIPT_PAPER_SETTING: ReceiptPaperSetting = {
  kind: "shopDefault",
};

export type ReceiptPrintPreferences = {
  paper: ReceiptPaperSetting;
  fontSize: ReceiptFontSize;
  scalePercent: number;
};

export const DEFAULT_RECEIPT_PRINT_PREFERENCES: ReceiptPrintPreferences = {
  paper: DEFAULT_RECEIPT_PAPER_SETTING,
  fontSize: DEFAULT_RECEIPT_FONT_SIZE,
  scalePercent: DEFAULT_RECEIPT_SCALE_PERCENT,
};

export function clampReceiptScalePercent(value: number): number {
  if (!Number.isFinite(value)) {
    return DEFAULT_RECEIPT_SCALE_PERCENT;
  }
  return Math.min(
    Math.max(Math.round(value), RECEIPT_PRINT_SCALE_LIMITS.min),
    RECEIPT_PRINT_SCALE_LIMITS.max,
  );
}

function parseScalePercent(raw: unknown): number {
  if (raw === undefined || raw === null) {
    return DEFAULT_RECEIPT_SCALE_PERCENT;
  }
  return clampReceiptScalePercent(Number(raw));
}

export function clampThermalWidthMm(value: number): number {
  return Math.min(
    Math.max(Math.round(value), RECEIPT_PAPER_LIMITS.minWidthMm),
    RECEIPT_PAPER_LIMITS.maxWidthMm,
  );
}

function parsePaperSetting(parsed: unknown): ReceiptPaperSetting | null {
  if (!parsed || typeof parsed !== "object") return null;
  const record = parsed as Partial<ReceiptPaperSetting>;
  if (record.kind === "shopDefault" || record.kind === "a4") {
    return { kind: record.kind };
  }
  if (record.kind === "thermal") {
    const widthMm = Number((parsed as { widthMm?: unknown }).widthMm);
    if (!Number.isFinite(widthMm)) return null;
    return { kind: "thermal", widthMm: clampThermalWidthMm(widthMm) };
  }
  return null;
}

function parseFontSize(raw: unknown): ReceiptFontSize {
  if (raw === "small" || raw === "medium" || raw === "large") return raw;
  return DEFAULT_RECEIPT_FONT_SIZE;
}

function parseStoredPayload(raw: string): ReceiptPrintPreferences | null {
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== "object") return null;

    if ("paper" in (parsed as object)) {
      const obj = parsed as {
        paper?: unknown;
        fontSize?: unknown;
        scalePercent?: unknown;
      };
      const paper = parsePaperSetting(obj.paper);
      if (!paper) return null;
      return {
        paper,
        fontSize: parseFontSize(obj.fontSize),
        scalePercent: parseScalePercent(obj.scalePercent),
      };
    }

    const paper = parsePaperSetting(parsed);
    if (!paper) return null;
    return {
      paper,
      fontSize: DEFAULT_RECEIPT_FONT_SIZE,
      scalePercent: DEFAULT_RECEIPT_SCALE_PERCENT,
    };
  } catch {
    return null;
  }
}

export function getStoredReceiptPrintPreferences(): ReceiptPrintPreferences {
  try {
    const raw = localStorage.getItem(RECEIPT_PAPER_KEY);
    if (!raw) return DEFAULT_RECEIPT_PRINT_PREFERENCES;
    return parseStoredPayload(raw) ?? DEFAULT_RECEIPT_PRINT_PREFERENCES;
  } catch {
    return DEFAULT_RECEIPT_PRINT_PREFERENCES;
  }
}

/** @deprecated use getStoredReceiptPrintPreferences */
export function getStoredReceiptPaper(): ReceiptPaperSetting {
  return getStoredReceiptPrintPreferences().paper;
}

export function saveReceiptPrintPreferences(prefs: ReceiptPrintPreferences) {
  const normalized: ReceiptPrintPreferences = {
    paper:
      prefs.paper.kind === "thermal"
        ? {
            kind: "thermal",
            widthMm: clampThermalWidthMm(prefs.paper.widthMm),
          }
        : prefs.paper,
    fontSize: parseFontSize(prefs.fontSize),
    scalePercent: clampReceiptScalePercent(prefs.scalePercent),
  };

  try {
    localStorage.setItem(RECEIPT_PAPER_KEY, JSON.stringify(normalized));
  } catch {
    // ignore quota errors
  }
}

export function saveReceiptPaper(value: ReceiptPaperSetting) {
  const current = getStoredReceiptPrintPreferences();
  saveReceiptPrintPreferences({ ...current, paper: value });
}

export function clearReceiptPaper() {
  try {
    localStorage.removeItem(RECEIPT_PAPER_KEY);
  } catch {
    // ignore quota errors
  }
}

export function resolvePaperWidthMm(
  setting: ReceiptPaperSetting,
  shopDefaultWidthMm: number | undefined,
): number {
  if (setting.kind === "a4") return A4_WIDTH_MM;
  if (setting.kind === "thermal") return clampThermalWidthMm(setting.widthMm);

  const shopDefault = Number(shopDefaultWidthMm);
  return Number.isFinite(shopDefault) && shopDefault > 0
    ? Math.round(shopDefault)
    : FALLBACK_PAPER_WIDTH_MM;
}
