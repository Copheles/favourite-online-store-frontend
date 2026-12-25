import { useMemo, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { Form } from "@/components/ui/form";
import { FormTextField } from "@/components/forms/FormTextField";
import { FormTextareaField } from "@/components/forms/FormTextareaField";
import { ApiErrorAlert } from "@/components/forms/ApiErrorAlert";
import { PosModal } from "@/components/shared/pos/PosModal";
import { useStockMovementBuyPriceMutation } from "@/hooks/useStock";
import { formatMoney } from "@/lib/format";
import type { StockMovement } from "@/apis/stockMovement.api";
import {
  getStockMovementBuyPriceSchema,
  type StockMovementBuyPriceFormInput,
  type StockMovementBuyPriceFormValues,
} from "@/validation/stock.validation";

type StockMovementBuyPriceDialogProps = {
  movement: StockMovement;
  mode: "add" | "edit";
  onClose: () => void;
  onSuccess?: (summary: {
    orderItemsUpdated: number;
    oldTotalCost: number;
    newTotalCost: number;
  }) => void;
};

function defaultBuyPriceValue(movement: StockMovement): number | undefined {
  return movement.buyPrice == null ? undefined : Number(movement.buyPrice);
}

export function StockMovementBuyPriceDialog({
  movement,
  mode,
  onClose,
  onSuccess,
}: StockMovementBuyPriceDialogProps) {
  const { t } = useTranslation();
  const mutation = useStockMovementBuyPriceMutation();
  const [step, setStep] = useState<"form" | "confirm">("form");
  const [confirmError, setConfirmError] = useState<unknown>(null);

  const schema = useMemo(() => getStockMovementBuyPriceSchema(t), [t]);
  const form = useForm<
    StockMovementBuyPriceFormInput,
    unknown,
    StockMovementBuyPriceFormValues
  >({
    resolver: zodResolver(schema),
    defaultValues: {
      buyPrice: defaultBuyPriceValue(movement),
      reason: "",
    },
  });
  const watchedBuyPrice = useWatch({ control: form.control, name: "buyPrice" });

  function submitForm(values: StockMovementBuyPriceFormValues) {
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
        reason: values.reason,
      });
      onSuccess?.(result.summary);
      onClose();
    } catch (error) {
      setConfirmError(error);
    }
  }

  const title =
    mode === "add"
      ? t("pos.stock.buyPriceAddTitle")
      : t("pos.stock.buyPriceEditTitle");

  const buyPricePreview =
    typeof watchedBuyPrice === "number" && Number.isFinite(watchedBuyPrice)
      ? formatMoney(watchedBuyPrice)
      : null;

  if (step === "confirm") {
    const buyPrice = form.getValues("buyPrice");
    return (
      <PosModal
        title={t("pos.stock.buyPriceConfirmTitle")}
        description={t("pos.stock.buyPriceConfirmBody")}
        onClose={() => setStep("form")}
        closeLabel={t("pos.common.back")}
      >
        <p className="text-sm text-muted-foreground">
          {t("pos.stock.buyPriceConfirmPrice", {
            price: formatMoney(buyPrice),
          })}
        </p>
        <div className="mt-4 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button type="button" variant="outline" onClick={() => setStep("form")}>
            {t("pos.common.back")}
          </Button>
          <Button
            type="button"
            disabled={mutation.isPending}
            onClick={() => void confirmSave()}
          >
            {t("pos.stock.buyPriceConfirmSave")}
          </Button>
        </div>
        <ApiErrorAlert error={confirmError ?? mutation.error} className="mt-3" />
      </PosModal>
    );
  }

  return (
    <PosModal title={title} onClose={onClose} closeLabel={t("pos.common.close")}>
      <Form {...form}>
        <form
          onSubmit={form.handleSubmit(submitForm)}
          className="space-y-3"
        >
          <FormTextField
            control={form.control}
            name="buyPrice"
            label={t("pos.stock.buyPrice")}
            type="number"
            min={0}
            placeholder="0"
          />
          {buyPricePreview ? (
            <p className="text-sm text-muted-foreground">
              {t("pos.stock.buyPricePreview", { price: buyPricePreview })}
            </p>
          ) : null}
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
              {t("pos.stock.buyPriceReview")}
            </Button>
          </div>
        </form>
      </Form>
    </PosModal>
  );
}