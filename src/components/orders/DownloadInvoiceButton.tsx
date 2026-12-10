import { useTranslation } from "react-i18next";
import { FileDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { ComponentProps } from "react";
import { useDownloadInvoice } from "@/hooks/useDownloadInvoice";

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
  const { download, downloading, canDownload } = useDownloadInvoice({
    onError,
    onSuccess,
    onFontLoadWarning,
  });

  return (
    <Button
      type="button"
      variant="outline"
      {...props}
      disabled={disabled || downloading || !canDownload}
      onClick={() => void download(orderId)}
      title={t("pos.orders.downloadInvoice")}
    >
      <FileDown className="size-4 shrink-0" aria-hidden />
      {children !== undefined ? children : t("pos.orders.downloadInvoice")}
    </Button>
  );
}
