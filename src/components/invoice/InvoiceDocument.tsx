import { useMemo } from "react";
import type { OrderReceipt } from "@/types/api";
import {
  computeInvoiceDisplayTotals,
  devAssertInvoiceTotalsConsistency,
} from "@/lib/invoice/invoiceTotals";
import type { PackedInvoicePage } from "@/lib/invoice/packInvoicePages";
import {
  formatInvoiceDate,
  formatInvoiceMoney,
  formatInvoicePrintTimestamp,
} from "@/lib/invoice/invoiceFormat";
import "./invoice-document.css";

type InvoiceDocumentProps = {
  receipt: OrderReceipt;
  generatedAt: Date;
  pages: PackedInvoicePage[];
};

export function InvoiceDocument({
  receipt,
  generatedAt,
  pages,
}: InvoiceDocumentProps) {
  const totals = useMemo(() => {
    const computed = computeInvoiceDisplayTotals(receipt);
    devAssertInvoiceTotalsConsistency(computed);
    return computed;
  }, [receipt]);

  const pageStartIndexes = useMemo(() => {
    const starts: number[] = [];
    let running = 0;
    for (const page of pages) {
      starts.push(running);
      running += page.rowIndexes.length;
    }
    return starts;
  }, [pages]);

  const printLabel = formatInvoicePrintTimestamp(generatedAt);
  const fileLabel = `Invoice_${receipt.orderNumber ?? receipt.orderId}`;
  const totalPages = pages.length;

  return (
    <div className="invoice-doc-root">
      {pages.map((page, pageIndex) => {
        const pageItems = page.rowIndexes.map((index) => receipt.items[index]!);
        const pageStartSr = pageStartIndexes[pageIndex] ?? 0;
        const compactHeader = page.pageType === "continuation";

        return (
          <section
            key={pageIndex}
            className="invoice-page"
            data-invoice-page
            aria-label={`Invoice page ${pageIndex + 1}`}
          >
            {receipt.status === "CANCELLED" && (
              <div className="invoice-cancelled-stamp">CANCELLED</div>
            )}

            <header className={compactHeader ? "invoice-compact-header" : undefined}>
              <h1 className="invoice-store-name">{receipt.shopInfo.name}</h1>
              <hr className="invoice-rule" />
            </header>

            {!compactHeader && (
              <>
                <div className="invoice-columns">
                  <div>
                    {receipt.shopInfo.address ? <p>{receipt.shopInfo.address}</p> : null}
                  </div>
                  <div>
                    {receipt.shopInfo.phone ? (
                      <p>Tel : {receipt.shopInfo.phone}</p>
                    ) : null}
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
                    <span>{formatInvoiceDate(receipt.orderDate ?? receipt.date)}</span>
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
              </>
            )}

            {compactHeader && (
              <div className="invoice-meta invoice-meta-compact">
                <div className="invoice-meta-row">
                  <span className="invoice-meta-label">No.</span>
                  <span>{receipt.orderNumber ?? receipt.orderId}</span>
                </div>
              </div>
            )}

            <table className="invoice-table">
              <thead>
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
                {pageItems.map((item, index) => (
                  <tr key={`${item.productCode}-${pageStartSr + index}`}>
                    <td className="center">{pageStartSr + index + 1}</td>
                    <td>{item.productName}</td>
                    <td className="center">{item.quantity}</td>
                    <td />
                    <td className="num">
                      {formatInvoiceMoney(item.unitPriceAfterDiscount)}
                    </td>
                    <td className="num">{formatInvoiceMoney(item.totalAmount)}</td>
                  </tr>
                ))}

                {page.showSummary && (
                  <>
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
                        <td className="num">
                          {formatInvoiceMoney(totals.deliveryFee)}
                        </td>
                      </tr>
                    )}
                    {totals.taxAmount > 0 && (
                      <tr className="invoice-summary">
                        <td colSpan={5} className="invoice-summary-label">
                          Tax
                        </td>
                        <td className="num">
                          {formatInvoiceMoney(totals.taxAmount)}
                        </td>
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
                        <td className="num">
                          {formatInvoiceMoney(totals.balanceDue)}
                        </td>
                      </tr>
                    )}
                  </>
                )}
              </tbody>
            </table>

            {page.showClosingSections && (
              <>
                <p className="invoice-footer-note">
                  {receipt.shopInfo.invoiceFooterNote}
                </p>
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
              </>
            )}

            <footer className="invoice-page-footer">
              <span>Print : {printLabel}</span>
              <span className="invoice-page-footer-center">{fileLabel}</span>
              <span className="invoice-page-footer-right">
                Page {pageIndex + 1} of {totalPages}
              </span>
            </footer>
          </section>
        );
      })}
    </div>
  );
}