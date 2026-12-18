import { z } from "zod";
import { isEditOrderSaleOutNote, isSaleOutNote } from "@/lib/stockMovement";
import { stockMovementTypeSchema } from "@/validation/common.validation";
import { optionalString } from "@/validation/common.validation";

function reservedSaleOutNoteRefinement(note: string | undefined): boolean {
  if (!note) {
    return true;
  }
  const trimmed = note.trim();
  if (!trimmed) {
    return true;
  }
  return !isSaleOutNote(trimmed) && !isEditOrderSaleOutNote(trimmed);
}

export const getStockMovementSchema = (t: (key: string) => string) =>
  z.object({
    productId: z.string().min(1, t("pos.validation.productRequired")),
    branchId: z.string().min(1, t("pos.validation.branchRequired")),
    type: stockMovementTypeSchema,
    quantity: z.number().min(1, t("pos.validation.quantityMin")),
    buyPrice: z.number().min(0, t("pos.validation.minZero")).nullable().optional(),
    purchaseDate: z.string().min(1, t("pos.validation.dateRequired")),
    note: optionalString(255).refine(
      (note) => reservedSaleOutNoteRefinement(note),
      { message: t("pos.stock.reservedOutNotePrefix") },
    ),
  });

export type StockMovementFormValues = z.infer<
  ReturnType<typeof getStockMovementSchema>
>;

export const getStockMovementBuyPriceSchema = (t: (key: string) => string) =>
  z.object({
    buyPrice: z
      .union([
        z.number({
          error: t("pos.validation.buyPriceRequired"),
        }),
        z.undefined(),
      ])
      .refine((value): value is number => value !== undefined, {
        message: t("pos.validation.buyPriceRequired"),
      })
      .pipe(
        z
          .number()
          .min(0, t("pos.validation.minZero"))
          .max(999_999_999.99, t("pos.validation.maxBuyPrice")),
      ),
    reason: z.string().max(255, t("pos.validation.max255")).optional().or(z.literal("")),
  });

export type StockMovementBuyPriceFormInput = z.input<
  ReturnType<typeof getStockMovementBuyPriceSchema>
>;

export type StockMovementBuyPriceFormValues = z.output<
  ReturnType<typeof getStockMovementBuyPriceSchema>
>;

export const getStockMovementManualOutSchema = (t: (key: string) => string) =>
  z.object({
    buyPrice: z.union([
      z.number().min(0, t("pos.validation.minZero")),
      z.null(),
    ]),
    quantity: z.number().int().min(1, t("pos.validation.quantityMin")),
    purchaseDate: z.string().min(1, t("pos.validation.dateRequired")),
    note: z
      .string()
      .trim()
      .max(1000, t("pos.validation.max255"))
      .optional()
      .or(z.literal(""))
      .refine((note) => reservedSaleOutNoteRefinement(note), {
        message: t("pos.stock.reservedOutNotePrefix"),
      }),
    reason: z.string().max(255, t("pos.validation.max255")).optional().or(z.literal("")),
  });

export type StockMovementManualOutFormInput = z.input<
  ReturnType<typeof getStockMovementManualOutSchema>
>;

export type StockMovementManualOutFormValues = z.output<
  ReturnType<typeof getStockMovementManualOutSchema>
>;
