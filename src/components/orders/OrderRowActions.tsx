import { useState } from "react";
import { useTranslation } from "react-i18next";
import {
  Check,
  Eye,
  FileDown,
  Loader2,
  MoreHorizontal,
  Pencil,
  Printer,
  XCircle,
} from "lucide-react";
import { CancelOrderDialog } from "@/components/orders/CancelOrderDialog";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { useDownloadInvoice } from "@/hooks/useDownloadInvoice";
import { cn } from "@/lib/utils";

export type OrderRowActionsProps = {
  orderId: string;
  orderNumber: string;
  canComplete?: boolean;
  canEdit?: boolean;
  canCancel?: boolean;
  statusBusy?: boolean;
  editBusy?: boolean;
  receiptLoading?: boolean;
  onView: () => void;
  onPrintReceipt: () => void;
  onComplete?: () => void;
  onEdit?: () => void;
  onCancel?: () => void;
  onInvoiceError: (message: string) => void;
  onInvoiceFontWarning?: (message: string) => void;
  className?: string;
};

export function OrderRowActions({
  orderId,
  orderNumber,
  canComplete = false,
  canEdit = false,
  canCancel = false,
  statusBusy = false,
  editBusy = false,
  receiptLoading = false,
  onView,
  onPrintReceipt,
  onComplete,
  onEdit,
  onCancel,
  onInvoiceError,
  onInvoiceFontWarning,
  className,
}: OrderRowActionsProps) {
  const { t } = useTranslation();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const { download, downloading, canDownload } = useDownloadInvoice({
    onError: onInvoiceError,
    onFontLoadWarning: onInvoiceFontWarning,
  });

  const showComplete = canComplete && Boolean(onComplete);
  const showEdit = canEdit && Boolean(onEdit);
  const showCancel = canCancel && Boolean(onCancel);
  const printLabel = t("pos.orders.rowActions.printReceipt");
  const moreLabel = t("pos.orders.rowActions.moreActions");

  return (
    <div
      className={cn(
        "flex items-center justify-end gap-1 whitespace-nowrap",
        className,
      )}
    >
      {showComplete && (
        <Button
          type="button"
          size="sm"
          className="h-8"
          disabled={statusBusy}
          onClick={onComplete}
        >
          <Check className="size-4" aria-hidden />
          {t("pos.orders.complete")}
        </Button>
      )}

      <Button
        type="button"
        variant="outline"
        size="sm"
        className="h-8"
        onClick={onView}
      >
        <Eye className="size-4" aria-hidden />
        {t("pos.orders.view")}
      </Button>

      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="hidden size-8 sm:inline-flex"
            aria-label={printLabel}
            aria-busy={receiptLoading}
            disabled={receiptLoading}
            onClick={onPrintReceipt}
          >
            {receiptLoading ? (
              <Loader2 className="size-4 animate-spin" aria-hidden />
            ) : (
              <Printer className="size-4" aria-hidden />
            )}
          </Button>
        </TooltipTrigger>
        <TooltipContent>{printLabel}</TooltipContent>
      </Tooltip>

      <DropdownMenu modal={false}>
        <Tooltip>
          <TooltipTrigger asChild>
            <DropdownMenuTrigger asChild>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="size-8"
                aria-label={moreLabel}
                aria-busy={downloading}
                disabled={downloading}
              >
                {downloading ? (
                  <Loader2 className="size-4 animate-spin" aria-hidden />
                ) : (
                  <MoreHorizontal className="size-4" aria-hidden />
                )}
              </Button>
            </DropdownMenuTrigger>
          </TooltipTrigger>
          <TooltipContent>
            {downloading
              ? t("pos.orders.rowActions.generatingPdf")
              : moreLabel}
          </TooltipContent>
        </Tooltip>
        <DropdownMenuContent align="end">
          {showEdit && (
            <DropdownMenuItem disabled={editBusy} onSelect={onEdit}>
              <Pencil className="size-4" aria-hidden />
              {t("pos.orders.rowActions.editOrder")}
            </DropdownMenuItem>
          )}
          <DropdownMenuItem disabled={receiptLoading} onSelect={onPrintReceipt}>
            {receiptLoading ? (
              <Loader2 className="size-4 animate-spin" aria-hidden />
            ) : (
              <Printer className="size-4" aria-hidden />
            )}
            {printLabel}
          </DropdownMenuItem>
          <DropdownMenuItem
            disabled={downloading || !canDownload}
            onSelect={() => void download(orderId)}
          >
            {downloading ? (
              <Loader2 className="size-4 animate-spin" aria-hidden />
            ) : (
              <FileDown className="size-4" aria-hidden />
            )}
            {downloading
              ? t("pos.orders.rowActions.generatingPdf")
              : t("pos.orders.rowActions.downloadInvoicePdf")}
          </DropdownMenuItem>
          {showCancel && (
            <>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                variant="destructive"
                disabled={statusBusy}
                onSelect={() => setConfirmOpen(true)}
              >
                <XCircle className="size-4" aria-hidden />
                {t("pos.orders.rowActions.cancelOrder")}
              </DropdownMenuItem>
            </>
          )}
        </DropdownMenuContent>
      </DropdownMenu>

      {showCancel && (
        <CancelOrderDialog
          open={confirmOpen}
          onOpenChange={setConfirmOpen}
          orderNumber={orderNumber}
          busy={statusBusy}
          onConfirm={() => onCancel?.()}
        />
      )}
    </div>
  );
}
