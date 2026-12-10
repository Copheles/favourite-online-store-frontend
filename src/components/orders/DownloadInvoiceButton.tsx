import { useState } from "react";
import { useTranslation } from "react-i18next";
import { FileDown } from "lucide-react";
import axios from "axios";
import { Button } from "@/components/ui/button";
import type { ComponentProps } from "react";
import { getOrderReceipt } from "@/apis/order.api";
import { useBranch } from "@/hooks/useBranch";
import { downloadOrderInvoicePdf } from "@/lib/invoice/downloadOrderInvoicePdf";

type DownloadInvoiceButtonProps = Omit<
  ComponentProps<typeof Button>,
  "onClick" | "onError"
> & {
  orderId: string;
  onError: (message: string) => void;
  onSuccess?: () => void;
  onFontLoadWarning?: (message: string) => void;
};

export function DownloadInvoiceButton({
  orderId,
  children,
  disabled,
  onError,
  onSuccess,
  onFontLoadWarning,
  ...props
}: DownloadInvoiceButtonProps) {
  const { t } = useTranslation();
  const { currentBranchId } = useBranch();
  const [downloading, setDownloading] = useState(false);

  async function handleDownload() {
    if (!currentBranchId || downloading) return;
    setDownloading(true);
    try {
      const receipt = await getOrderReceipt(orderId, currentBranchId);
      await downloadOrderInvoicePdf(receipt, {
        onFontLoadWarning,
        fontWarningMessage: t("pos.orders.invoiceFontWarning"),
      });
      onSuccess?.();
    } catch (error) {
      if (axios.isAxiosError(error)) {
        onError(t("pos.orders.invoiceFetchFailed"));
      } else {
        onError(t("pos.orders.invoicePdfFailed"));
      }
    } finally {
      setDownloading(false);
    }
  }

  return (
    <Button
      type="button"
      variant="outline"
      {...props}
      disabled={disabled || downloading || !currentBranchId}
      onClick={() => void handleDownload()}
      title={t("pos.orders.downloadInvoice")}
    >
      <FileDown className="size-4 shrink-0" aria-hidden />
      {children !== undefined ? children : t("pos.orders.downloadInvoice")}
    </Button>
  );
}