import type { OrderReceipt } from "@/types/api";
import {
  computeInvoiceDisplayTotals,
  devAssertInvoiceTotalsConsistency,
} from "@/lib/invoice/invoiceTotals";
import { formatInvoiceMoney } from "@/lib/invoice/invoiceFormat";
import type { InvoicePackMetrics } from "@/lib/invoice/packInvoicePages";
import "./invoice-document.css";

export type InvoiceLayoutMeasurements = {
  rowHeights: number[];
  metrics: InvoicePackMetrics;
};

type InvoiceLayoutMeasurerProps = {
  receipt: OrderReceipt;
};

export function InvoiceLayoutMeasurer({ receipt }: InvoiceLayoutMeasurerProps) {
  const totals = computeInvoiceDisplayTotals(receipt);
  devAssertInvoiceTotalsConsistency(totals);

  return (
    <div className="invoice-doc-root">
      <div className="invoice-page" data-invoice-measure-page>
        <div data-invoice-measure-first-header>
          <header>
            <h1 className="invoice-store-name">{receipt.shopInfo.name}</h1>
            <hr className="invoice-rule" />
          </header>
          <div className="invoice-columns">
            <div>
              {receipt.shopInfo.address ? <p>{receipt.shopInfo.address}</p> : null}
            </div>
            <div>
              {receipt.shopInfo.phone ? <p>Tel : {receipt.shopInfo.phone}</p> : null}
              {receipt.shopInfo.invoiceFacebook ? (
                <p>Facebook : {receipt.shopInfo.invoiceFacebook}</p>
              ) : null}
              {receipt.shopInfo.invoicePaymentInfo ? (
                <p>{receipt.shopInfo.invoicePaymentInfo}</p>
              ) : null}
            </div>
          </div>
          <h2 className="invoice-title">INVOICE</h2>
          <div className="invoice-meta">
            <div className="invoice-meta-row">
              <span className="invoice-meta-label">Date</span>
              <span>01-01-26</span>
            </div>
            <div className="invoice-meta-row">
              <span className="invoice-meta-label">No.</span>
              <span>{receipt.orderNumber ?? receipt.orderId}</span>
            </div>
            <div className="invoice-meta-row">
              <span className="invoice-meta-label">Serial</span>
              <span>{receipt.dailySerial ?? "-"}</span>
            </div>
            <div className="invoice-meta-row">
              <span className="invoice-meta-label">Payment Type</span>
              <span>{receipt.paymentTypeLabel ?? "-"}</span>
            </div>
            <div className="invoice-meta-row">
              <span className="invoice-meta-label">Currency Type</span>
              <span>MMK</span>
            </div>
          </div>
        </div>

        <header className="invoice-compact-header" data-invoice-measure-compact-header>
          <h1 className="invoice-store-name">{receipt.shopInfo.name}</h1>
          <hr className="invoice-rule" />
          <div className="invoice-meta">
            <div className="invoice-meta-row">
              <span className="invoice-meta-label">No.</span>
              <span>{receipt.orderNumber ?? receipt.orderId}</span>
            </div>
          </div>
        </header>

        <table className="invoice-table">
          <thead data-invoice-measure-table-header>
            <tr>
              <th style={{ width: 48 }}>Sr</th>
              <th>Description</th>
              <th style={{ width: 56 }}>Qty</th>
              <th style={{ width: 56 }}>Unit</th>
              <th style={{ width: 96 }}>Price</th>
              <th style={{ width: 104 }}>Amount</th>
            </tr>
          </thead>
          <tbody>
            {receipt.items.map((item, index) => (
              <tr key={index} data-invoice-measure-row>
                <td className="center">{index + 1}</td>
                <td>{item.productName}</td>
                <td className="center">{item.quantity}</td>
                <td />
                <td className="num">
                  {formatInvoiceMoney(item.unitPriceAfterDiscount)}
                </td>
                <td className="num">{formatInvoiceMoney(item.totalAmount)}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <div data-invoice-measure-closing>
          <table className="invoice-table">
            <tbody>
              <tr className="invoice-summary">
                <td colSpan={2} className="invoice-summary-label">
                  Total
                </td>
                <td className="center">{totals.totalQty}</td>
                <td />
                <td />
                <td className="num">{formatInvoiceMoney(totals.totalAmount)}</td>
              </tr>
              {totals.orderDiscount > 0 && (
                <tr className="invoice-summary">
                  <td colSpan={5} className="invoice-summary-label">
                    Discount
                  </td>
                  <td className="num">
                    {formatInvoiceMoney(totals.orderDiscount)}
                  </td>
                </tr>
              )}
              {totals.deliveryFee > 0 && (
                <tr className="invoice-summary">
                  <td colSpan={5} className="invoice-summary-label">
                    Delivery fee
                  </td>
                  <td className="num">{formatInvoiceMoney(totals.deliveryFee)}</td>
                </tr>
              )}
              {totals.taxAmount > 0 && (
                <tr className="invoice-summary">
                  <td colSpan={5} className="invoice-summary-label">
                    Tax
                  </td>
                  <td className="num">{formatInvoiceMoney(totals.taxAmount)}</td>
                </tr>
              )}
              <tr className="invoice-summary">
                <td colSpan={5} className="invoice-summary-label">
                  Net Total
                </td>
                <td className="num">{formatInvoiceMoney(totals.netTotal)}</td>
              </tr>
              <tr className="invoice-summary">
                <td colSpan={5} className="invoice-summary-label">
                  Pay Amount
                </td>
                <td className="num">{formatInvoiceMoney(totals.paidTotal)}</td>
              </tr>
              {totals.balanceDue > 0 && (
                <tr className="invoice-summary">
                  <td colSpan={5} className="invoice-summary-label">
                    Balance due
                  </td>
                  <td className="num">{formatInvoiceMoney(totals.balanceDue)}</td>
                </tr>
              )}
            </tbody>
          </table>
          <p className="invoice-footer-note">{receipt.shopInfo.invoiceFooterNote}</p>
          <div className="invoice-signatures">
            <div>
              <p>Seller</p>
              <div className="invoice-signature-line" />
            </div>
            <div>
              <p>Buyer : {receipt.customer.name}</p>
              <div className="invoice-signature-line" />
            </div>
          </div>
        </div>

        <footer className="invoice-page-footer" data-invoice-measure-footer>
          <span>Print : 00:00 01-01-26</span>
          <span className="invoice-page-footer-center">Invoice_measure</span>
          <span className="invoice-page-footer-right">Page 1 of 1</span>
        </footer>
      </div>
    </div>
  );
}