type ReceiptPrintStyleBundle = {
  stylesheetHrefs: string[];
  inlineCss: string[];
};

type ReceiptPrintStyleCache = ReceiptPrintStyleBundle & {
  styleSheetCount: number;
  usedFallback: boolean;
};

const RECEIPT_SELECTOR_PATTERN = /\.receipt[-_]/;
/** Covers "Noto Sans" and "Noto Sans Myanmar". */
const RECEIPT_FONT_FAMILY_PATTERN = /Noto Sans|Pyidaungsu/i;

function ruleIsReceiptRelated(rule: CSSRule): boolean {
  if (rule instanceof CSSStyleRule) {
    return RECEIPT_SELECTOR_PATTERN.test(rule.selectorText);
  }
  if (rule instanceof CSSFontFaceRule) {
    return RECEIPT_FONT_FAMILY_PATTERN.test(
      rule.style.getPropertyValue("font-family"),
    );
  }
  if (rule instanceof CSSImportRule) {
    return rule.styleSheet ? sheetIsReceiptRelated(rule.styleSheet) : false;
  }
  if (rule instanceof CSSGroupingRule) {
    return [...rule.cssRules].some(ruleIsReceiptRelated);
  }
  return false;
}

function sheetIsReceiptRelated(sheet: CSSStyleSheet): boolean {
  let rules: CSSRuleList;
  try {
    rules = sheet.cssRules;
  } catch {
    // Cross-origin sheet: rules are unreadable, so include it rather than risk missing fonts.
    return true;
  }
  return [...rules].some(ruleIsReceiptRelated);
}

/**
 * Whether the cached stylesheet bundle should be discarded and the DOM rescanned.
 * Exported for unit tests (no DOM required).
 */
export function shouldRescanReceiptPrintStylesCache(
  cache: Pick<ReceiptPrintStyleCache, "styleSheetCount" | "usedFallback"> | null,
  currentStyleSheetCount: number,
): boolean {
  if (!cache) {
    return true;
  }
  if (cache.usedFallback) {
    return true;
  }
  return cache.styleSheetCount !== currentStyleSheetCount;
}

/**
 * Collects stylesheet URLs and inline CSS needed to render a receipt in a print iframe.
 *
 * Selection is by content, not by file name:
 * - Vite dev injects each CSS module as `<style data-vite-dev-id>`; we copy the text of the
 *   ones that define `.receipt-*` selectors or the Noto Sans (Myanmar) / Pyidaungsu @font-face.
 * - Production bundles CSS into hashed `/assets/*.css` files whose names depend on chunking
 *   (index, a lazy route chunk, …), so we link every sheet whose rules contain the receipt CSS
 *   or those @font-face rules.
 * If nothing matches (e.g. unreadable sheets everywhere) every stylesheet is included.
 *
 * Cache invalidation: rescan when `document.styleSheets.length` changes, or when the last scan
 * used the “include everything” fallback (lazy `ReceiptTicket-*.css` may load later).
 */
let cachedReceiptPrintStyles: ReceiptPrintStyleCache | null = null;

/** Clears cached stylesheet list (tests / HMR). */
export function clearReceiptPrintStylesCache(): void {
  cachedReceiptPrintStyles = null;
}

type ScanResult = ReceiptPrintStyleBundle & { usedFallback: boolean };

function scanReceiptPrintStyles(): ScanResult {
  const stylesheetHrefs: string[] = [];
  const inlineCss: string[] = [];

  for (const sheet of document.styleSheets) {
    if (!sheetIsReceiptRelated(sheet)) {
      continue;
    }
    const owner = sheet.ownerNode;
    if (owner instanceof HTMLLinkElement && sheet.href) {
      stylesheetHrefs.push(sheet.href);
    } else if (owner instanceof HTMLStyleElement && owner.textContent) {
      inlineCss.push(owner.textContent);
    }
  }

  let usedFallback = false;
  if (stylesheetHrefs.length === 0 && inlineCss.length === 0) {
    usedFallback = true;
    document
      .querySelectorAll<HTMLLinkElement>('link[rel="stylesheet"]')
      .forEach((link) => {
        if (link.href) {
          stylesheetHrefs.push(link.href);
        }
      });
    document.querySelectorAll("style").forEach((style) => {
      if (style.textContent) {
        inlineCss.push(style.textContent);
      }
    });
  }

  return { stylesheetHrefs, inlineCss, usedFallback };
}

export function collectReceiptPrintStyles(): ReceiptPrintStyleBundle {
  const currentCount = document.styleSheets.length;
  const cache = cachedReceiptPrintStyles;
  if (cache && !shouldRescanReceiptPrintStylesCache(cache, currentCount)) {
    return cache;
  }

  const scanned = scanReceiptPrintStyles();
  cachedReceiptPrintStyles = {
    stylesheetHrefs: scanned.stylesheetHrefs,
    inlineCss: scanned.inlineCss,
    styleSheetCount: currentCount,
    usedFallback: scanned.usedFallback,
  };
  return cachedReceiptPrintStyles;
}