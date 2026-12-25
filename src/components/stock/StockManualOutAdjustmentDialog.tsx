import { useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { Form } from "@/components/ui/form";
import { FormTextField } from "@/components/forms/FormTextField";
import { FormTextareaField } from "@/components/forms/FormTextareaField";
import { ApiErrorAlert } from "@/components/forms/ApiErrorAlert";
import { PosModal } from "@/components/shared/pos/PosModal";
import { useStockMovementManualOutMutation } from "@/hooks/useStock";
import { formatMoney } from "@/lib/format";
import type { StockMovement } from "@/apis/stockMovement.api";
import {
  getStockMovementManualOutSchema,
  type StockMovementManualOutFormInput,
  type StockMovementManualOutFormValues,
} from "@/validation/stock.validation";

type StockManualOutAdjustmentDialogProps = {
  movement: StockMovement;
  onClose: () => void;
  onSuccess?: (summary: {
    orderItemsUpdated: number;
    oldTotalCost: number;
    newTotalCost: number;
  }) => void;
};

function purchaseDateInputValue(iso: string): string {
  return iso.slice(0, 10);
}

export function StockManualOutAdjustmentDialog({
  movement,
  onClose,
  onSuccess,
}: StockManualOutAdjustmentDialogProps) {
  const { t } = useTranslation();
  const mutation = useStockMovementManualOutMutation();
  const [step, setStep] = useState<"form" | "confirm">("form");
  const [confirmError, setConfirmError] = useState<unknown>(null);

  const schema = useMemo(() => getStockMovementManualOutSchema(t), [t]);
  const form = useForm<
    StockMovementManualOutFormInput,
    unknown,
    StockMovementManualOutFormValues
  >({
    resolver: zodResolver(schema),
    defaultValues: {
      buyPrice: movement.buyPrice == null ? null : Number(movement.buyPrice),
      quantity: movement.quantity,
      purchaseDate: purchaseDateInputValue(movement.purchaseDate),
      note: movement.note ?? "",
      reason: "",
    },
  });

  function submitForm(values: StockMovementManualOutFormValues) {
    form.reset(values);
    setConfirmError(null);
    setStep("confirm");
  }

  async function confirmSave() {
    const parsed = schema.safeParse(form.getValues());
    if (!parsed.success) {
      setConfirmError(parsed.error);
      setStep("form");
      return;
    }
    const values = parsed.data;
    try {
      const result = await mutation.mutateAsync({
        movementId: movement.id,
        branchId: movement.branchId,
        buyPrice: values.buyPrice,
        quantity: values.quantity,
        purchaseDate: values.purchaseDate,
        note: values.note?.trim() || null,
        reason: values.reason?.trim() || undefined,
      });
      onSuccess?.(result.summary);
      onClose();
    } catch (error) {
      setConfirmError(error);
    }
  }

  if (step === "confirm") {
    const values = form.getValues();
    return (
      <PosModal
        title={t("pos.stock.manualOutConfirmTitle")}
        description={t("pos.stock.manualOutConfirmBody")}
        onClose={() => setStep("form")}
        closeLabel={t("pos.common.back")}
      >
        <ul className="space-y-1 text-sm text-muted-foreground">
          <li>
            {t("pos.stock.qty")}: {values.quantity}
          </li>
          <li>
            {t("pos.stock.buyPrice")}:{" "}
            {values.buyPrice == null
              ? t("pos.stock.buyPriceMissing")
              : formatMoney(values.buyPrice)}
          </li>
          <li>
            {t("pos.stock.purchaseDate")}: {values.purchaseDate}
          </li>
        </ul>
        <div className="mt-4 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button type="button" variant="outline" onClick={() => setStep("form")}>
            {t("pos.common.back")}
          </Button>
          <Button
            type="button"
            disabled={mutation.isPending}
            onClick={() => void confirmSave()}
          >
            {t("pos.stock.manualOutConfirmSave")}
          </Button>
        </div>
        <ApiErrorAlert error={confirmError ?? mutation.error} className="mt-3" />
      </PosModal>
    );
  }

  return (
    <PosModal
      title={t("pos.stock.manualOutEditTitle")}
      onClose={onClose}
      closeLabel={t("pos.common.close")}
    >
      <Form {...form}>
        <form onSubmit={form.handleSubmit(submitForm)} className="space-y-3">
          <FormTextField
            control={form.control}
            name="quantity"
            label={t("pos.stock.qty")}
            type="number"
            min={1}
          />
          <FormTextField
            control={form.control}
            name="buyPrice"
            label={t("pos.stock.buyPrice")}
            type="number"
            min={0}
            placeholder="0"
          />
          <FormTextField
            control={form.control}
            name="purchaseDate"
            label={t("pos.stock.purchaseDate")}
            type="date"
          />
          <FormTextareaField
            control={form.control}
            name="note"
            label={t("pos.members.note")}
            rows={2}
            maxLength={1000}
          />
          <FormTextareaField
            control={form.control}
            name="reason"
            label={t("pos.stock.buyPriceReason")}
            rows={2}
            placeholder={t("pos.stock.buyPriceReasonPlaceholder")}
          />
          <ApiErrorAlert error={mutation.error} />
          <div className="flex justify-end gap-2 pt-1">
            <Button type="button" variant="outline" onClick={onClose}>
              {t("pos.common.cancel")}
            </Button>
            <Button type="submit" disabled={mutation.isPending}>
              {t("pos.stock.manualOutReview")}
            </Button>
          </div>
        </form>
      </Form>
    </PosModal>
  );
}