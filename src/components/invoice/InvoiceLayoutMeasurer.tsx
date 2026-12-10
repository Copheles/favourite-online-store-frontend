import type { OrderReceipt } from "@/types/api";
import {
  computeInvoiceDisplayTotals,
  devAssertInvoiceTotalsConsistency,
} from "@/lib/invoice/invoiceTotals";
import { formatInvoiceMoney } from "@/lib/invoice/invoiceFormat";
import type { InvoicePackMetrics } from "@/lib/invoice/packInvoicePages";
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

export type InvoiceLayoutMeasurements = {
  rowHeights: number[];
  metrics: InvoicePackMetrics;
};

type InvoiceLayoutMeasurerProps = {
  receipt: OrderReceipt;
  continuedLabel: string;
};

export function InvoiceLayoutMeasurer({
  receipt,
  continuedLabel,
}: InvoiceLayoutMeasurerProps) {
  const totals = computeInvoiceDisplayTotals(receipt);
  devAssertInvoiceTotalsConsistency(totals);

  return (
    <div className="invoice-doc-root">
      <div
        className="invoice-page"
        style={{ height: "auto" }}
        data-invoice-measure-page
      >
        <div className="invoice-measure-block" data-invoice-measure-page-header>
          <InvoicePageHeader receipt={receipt} />
        </div>

        <div
          className="invoice-measure-block"
          data-invoice-measure-continuation-header
        >
          <InvoiceContinuationHeader
            receipt={receipt}
            continuedLabel={continuedLabel}
          />
        </div>

        <table className="invoice-table" data-invoice-measure-item-table>
          <InvoiceTableColGroup />
          <thead data-invoice-measure-table-header>
            <InvoiceTableHeadRow />
          </thead>
          <tbody>
            {receipt.items.map((item, index) => (
              <tr key={index} data-invoice-measure-row>
                <InvoiceCell align="center">{index + 1}</InvoiceCell>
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
          </tbody>
        </table>

        <div className="invoice-measure-block" data-invoice-measure-closing>
          <table className="invoice-table invoice-table--flush">
            <InvoiceTableColGroup />
            <tbody>
              <InvoiceSummaryRows totals={totals} />
            </tbody>
          </table>
          <InvoiceClosingSections receipt={receipt} />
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