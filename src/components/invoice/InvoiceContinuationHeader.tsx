import type { OrderReceipt } from "@/types/api";

type InvoiceContinuationHeaderProps = {
  receipt: OrderReceipt;
  continuedLabel: string;
};

export function InvoiceContinuationHeader({
  receipt,
  continuedLabel,
}: InvoiceContinuationHeaderProps) {
  return (
    <header className="invoice-continuation-header">
      <p className="invoice-continuation-store-name">{receipt.shopInfo.name}</p>
      <p className="invoice-continuation-title">{continuedLabel}</p>
    </header>
  );
}
