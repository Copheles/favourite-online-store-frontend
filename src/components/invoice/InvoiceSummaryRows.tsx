import { InvoiceCell } from "@/components/invoice/InvoiceCell";
import type { InvoiceDisplayTotals } from "@/lib/invoice/invoiceTotals";
import {
  formatInvoiceDiscount,
  formatInvoiceMoney,
} from "@/lib/invoice/invoiceFormat";

type InvoiceSummaryRowsProps = {
  totals: InvoiceDisplayTotals;
};

export function InvoiceSummaryRows({ totals }: InvoiceSummaryRowsProps) {
  return (
    <>
      <tr className="invoice-summary">
        <InvoiceCell align="center" />
        <InvoiceCell
          align="center"
          wrap
          cellClassName="invoice-summary-emphasis"
        >
          Total
        </InvoiceCell>
        <InvoiceCell align="center" cellClassName="invoice-summary-emphasis">
          {totals.totalQty}
        </InvoiceCell>
        <InvoiceCell align="center" colSpan={2} />
        <InvoiceCell align="end" cellClassName="invoice-summary-emphasis">
          {formatInvoiceMoney(totals.totalAmount)}
        </InvoiceCell>
      </tr>
      {totals.orderDiscount > 0 && (
        <tr className="invoice-summary">
          <InvoiceCell align="center" />
          <InvoiceCell align="center" wrap>
            Discount
          </InvoiceCell>
          <InvoiceCell align="center" colSpan={3} />
          <InvoiceCell align="end">
            {formatInvoiceDiscount(totals.orderDiscount)}
          </InvoiceCell>
        </tr>
      )}
      <tr className="invoice-summary">
        <InvoiceCell align="center" />
        <InvoiceCell
          align="center"
          wrap
          cellClassName="invoice-summary-emphasis"
        >
          Net Total
        </InvoiceCell>
        <InvoiceCell align="center" colSpan={3} />
        <InvoiceCell align="end" cellClassName="invoice-summary-emphasis">
          {formatInvoiceMoney(totals.netTotal)}
        </InvoiceCell>
      </tr>
      <tr className="invoice-summary">
        <InvoiceCell align="center" />
        <InvoiceCell
          align="center"
          wrap
          cellClassName="invoice-summary-emphasis"
        >
          Pay Amount
        </InvoiceCell>
        <InvoiceCell align="center" colSpan={3} />
        <InvoiceCell align="end" cellClassName="invoice-summary-emphasis">
          {formatInvoiceMoney(totals.paidTotal)}
        </InvoiceCell>
      </tr>
      {totals.balanceDue > 0 && (
        <tr className="invoice-summary">
          <InvoiceCell align="center" />
          <InvoiceCell align="center" wrap>
            Balance
          </InvoiceCell>
          <InvoiceCell align="center" colSpan={3} />
          <InvoiceCell align="end">
            {formatInvoiceMoney(totals.balanceDue)}
          </InvoiceCell>
        </tr>
      )}
    </>
  );
}