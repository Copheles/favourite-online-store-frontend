import type { OrderReceipt } from "@/types/api";
import { formatInvoiceDate } from "@/lib/invoice/invoiceFormat";
import { resolveInvoicePaymentTypeLabel } from "@/lib/invoice/invoicePaymentLabel";

type InvoicePageHeaderProps = {
  receipt: OrderReceipt;
};

export function InvoicePageHeader({ receipt }: InvoicePageHeaderProps) {
  const { shopInfo } = receipt;

  return (
    <div className="invoice-page-header">
      <header className="invoice-store-header">
        <h1 className="invoice-store-name">{shopInfo.name}</h1>
        <div className="invoice-rule" />
      </header>

      <div className="invoice-shop-info">
        <div className="invoice-shop-info-left">
          {shopInfo.address ? <p>{shopInfo.address}</p> : null}
        </div>
        <div className="invoice-shop-info-right">
          {shopInfo.phone ? <p>Tel : {shopInfo.phone}</p> : null}
          {shopInfo.invoiceFacebook ? (
            <p>Facebook : {shopInfo.invoiceFacebook}</p>
          ) : null}
          {shopInfo.invoicePaymentInfo ? (
            <p>{shopInfo.invoicePaymentInfo}</p>
          ) : null}
        </div>
      </div>

      <h2 className="invoice-title">INVOICE</h2>

      <div className="invoice-meta">
        <div className="invoice-meta-row">
          <span className="invoice-meta-label">Date :</span>
          <span className="invoice-meta-value">
            {formatInvoiceDate(receipt.orderDate ?? receipt.date)}
          </span>
        </div>
        <div className="invoice-meta-row">
          <span className="invoice-meta-label">No. :</span>
          <span className="invoice-meta-value">
            {receipt.orderNumber ?? receipt.orderId}
          </span>
        </div>
        <div className="invoice-meta-row">
          <span className="invoice-meta-label">Serial :</span>
          <span className="invoice-meta-value">{receipt.dailySerial ?? "-"}</span>
        </div>
        <div className="invoice-meta-row">
          <span className="invoice-meta-label">Payment Type :</span>
          <span className="invoice-meta-value">
            {resolveInvoicePaymentTypeLabel(receipt)}
          </span>
        </div>
        <div className="invoice-meta-row">
          <span className="invoice-meta-label">Currency Type :</span>
          <span className="invoice-meta-value">MMK</span>
        </div>
      </div>
    </div>
  );
}