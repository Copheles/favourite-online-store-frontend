import { useTranslation } from "react-i18next";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

export type CancelOrderDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  orderNumber: string;
  busy?: boolean;
  onConfirm: () => void;
};

export function CancelOrderDialog({
  open,
  onOpenChange,
  orderNumber,
  busy = false,
  onConfirm,
}: CancelOrderDialogProps) {
  const { t } = useTranslation();

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>
            {t("pos.orders.rowActions.cancelTitle", { number: orderNumber })}
          </AlertDialogTitle>
          <AlertDialogDescription>
            {t("pos.orders.cancelConfirm")}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel className="h-9">
            {t("pos.orders.rowActions.keepOrder")}
          </AlertDialogCancel>
          <AlertDialogAction
            className="h-9 bg-destructive text-white hover:bg-destructive/90"
            disabled={busy}
            onClick={onConfirm}
          >
            {t("pos.orders.rowActions.confirmCancel")}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
