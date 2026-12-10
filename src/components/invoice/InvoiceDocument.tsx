import { useMemo } from "react";
import type { OrderReceipt } from "@/types/api";
import {
  computeInvoiceDisplayTotals,
  devAssertInvoiceTotalsConsistency,
} from "@/lib/invoice/invoiceTotals";
import type { PackedInvoicePage } from "@/lib/invoice/packInvoicePages";
import {
  formatInvoiceMoney,
  formatInvoicePrintTimestamp,
} from "@/lib/invoice/invoiceFormat";
import { InvoiceCell } from "@/components/invoice/InvoiceCell";
import { InvoiceClosingSections } from "@/components/invoice/InvoiceClosingSections";
import { InvoiceContinuationHeader } from "@/components/invoice/InvoiceContinuationHeader";
import { InvoicePageHeader } from "@/components/invoice/InvoicePageHeader";
import { InvoiceSummaryRows } from "@/components/invoice/InvoiceSummaryRows";
import {
  InvoiceTableColGroup,
  InvoiceTableHeadRow,
} from "@/components/invoice/invoice-table-parts";
import "./invoice-document.css";

type InvoiceDocumentProps = {
  receipt: OrderReceipt;
  generatedAt: Date;
  pages: PackedInvoicePage[];
  continuedLabel: string;
};

export function InvoiceDocument({
  receipt,
  generatedAt,
  pages,
  continuedLabel,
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

        return (
          <section
            key={pageIndex}
            className="invoice-page"
            data-invoice-page
            data-invoice-page-overflows={page.overflows ? "true" : undefined}
            aria-label={`Invoice page ${pageIndex + 1}`}
          >
            {receipt.status === "CANCELLED" && (
              <div className="invoice-cancelled-stamp">CANCELLED</div>
            )}

            <div className="invoice-page-main">
              {page.pageType === "first" ? (
                <InvoicePageHeader receipt={receipt} />
              ) : (
                <InvoiceContinuationHeader
                  receipt={receipt}
                  continuedLabel={continuedLabel}
                />
              )}

              <table className="invoice-table">
                <InvoiceTableColGroup />
                <thead>
                  <InvoiceTableHeadRow />
                </thead>
                <tbody>
                  {pageItems.map((item, index) => (
                    <tr key={`${item.productCode}-${pageStartSr + index}`}>
                      <InvoiceCell align="center">
                        {pageStartSr + index + 1}
                      </InvoiceCell>
                      <InvoiceCell align="center" wrap>
                        {item.productName}
                      </InvoiceCell>
                      <InvoiceCell align="center">{item.quantity}</InvoiceCell>
                      <InvoiceCell align="center" />
                      <InvoiceCell align="end">
                        {formatInvoiceMoney(item.unitPriceAfterDiscount)}
                      </InvoiceCell>
                      <InvoiceCell align="end">
                        {formatInvoiceMoney(item.totalAmount)}
                      </InvoiceCell>
                    </tr>
                  ))}

                  {page.showSummary && <InvoiceSummaryRows totals={totals} />}
                </tbody>
              </table>

              {page.showClosingSections && (
                <InvoiceClosingSections receipt={receipt} />
              )}
            </div>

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