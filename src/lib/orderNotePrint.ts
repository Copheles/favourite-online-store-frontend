/** Max length for new checkout notes (POST /api/checkout). */
export const ORDER_NOTES_MAX_LENGTH = 500;

/** Max length for exchange/edit order notes (existing orders may be up to 1000). */
export const ORDER_EDIT_NOTES_MAX_LENGTH = 1000;

/**
 * Normalises order notes for thermal receipt and invoice PDF (plain text only).
 */
export function formatOrderNoteForPrint(
  notes: string | null | undefined,
): string | null {
  if (notes == null) {
    return null;
  }
  const trimmed = notes.trim();
  if (!trimmed) {
    return null;
  }
  const normalized = trimmed.replace(/\r\n/g, "\n").replace(/\r/g, "\n");
  return normalized.replace(/\n{3,}/g, "\n\n");
}

/** Short notes can stay on one print fragment; longer notes may span pages. */
export function isShortReceiptOrderNote(text: string): boolean {
  const lineCount = text.split("\n").length;
  return text.length <= 120 && lineCount <= 3;
}