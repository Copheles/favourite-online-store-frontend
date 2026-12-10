import { useCallback, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import axios from "axios";
import { getOrderReceipt } from "@/apis/order.api";
import { useBranch } from "@/hooks/useBranch";
import { downloadOrderInvoicePdf } from "@/lib/invoice/downloadOrderInvoicePdf";

export type UseDownloadInvoiceOptions = {
  onError: (message: string) => void;
  onSuccess?: () => void;
  onFontLoadWarning?: (message: string) => void;
};

export function useDownloadInvoice({
  onError,
  onSuccess,
  onFontLoadWarning,
}: UseDownloadInvoiceOptions) {
  const { t } = useTranslation();
  const { currentBranchId } = useBranch();
  const [downloading, setDownloading] = useState(false);
  const inFlightRef = useRef(false);

  const download = useCallback(
    async (orderId: string) => {
      if (!currentBranchId || inFlightRef.current) return;
      inFlightRef.current = true;
      setDownloading(true);
      try {
        const receipt = await getOrderReceipt(orderId, currentBranchId);
        await downloadOrderInvoicePdf(receipt, {
          onFontLoadWarning,
          fontWarningMessage: t("pos.orders.invoiceFontWarning"),
          continuedLabel: t("pos.orders.invoiceContinued", {
            number: receipt.orderNumber ?? receipt.orderId,
          }),
        });
        onSuccess?.();
      } catch (error) {
        if (axios.isAxiosError(error)) {
          onError(t("pos.orders.invoiceFetchFailed"));
        } else {
          onError(t("pos.orders.invoicePdfFailed"));
        }
      } finally {
        inFlightRef.current = false;
        setDownloading(false);
      }
    },
    [currentBranchId, onError, onSuccess, onFontLoadWarning, t],
  );

  return { download, downloading, canDownload: Boolean(currentBranchId) };
}
