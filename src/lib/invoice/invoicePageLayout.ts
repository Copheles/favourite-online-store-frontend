/** A4 at CSS 96dpi (794×1123 px ≈ 210×297 mm). */
export const INVOICE_A4_WIDTH_PX = 794;
export const INVOICE_A4_HEIGHT_PX = 1123;

export const INVOICE_PAGE_PADDING_TOP_MM = 14;
export const INVOICE_PAGE_PADDING_HORIZONTAL_MM = 15;
export const INVOICE_PAGE_PADDING_BOTTOM_MM = 20;
export const INVOICE_PAGE_FOOTER_OFFSET_MM = 12;

export function mmToCssPx(mm: number): number {
  return (mm * INVOICE_A4_WIDTH_PX) / 210;
}