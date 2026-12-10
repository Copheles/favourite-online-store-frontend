import { InvoiceCell } from "@/components/invoice/InvoiceCell";

export function InvoiceTableColGroup() {
  return (
    <colgroup>
      <col style={{ width: "6%" }} />
      <col style={{ width: "34%" }} />
      <col style={{ width: "9%" }} />
      <col style={{ width: "9%" }} />
      <col style={{ width: "19%" }} />
      <col style={{ width: "23%" }} />
    </colgroup>
  );
}

export function InvoiceTableHeadRow() {
  return (
    <tr>
      <InvoiceCell as="th" align="center">
        Sr
      </InvoiceCell>
      <InvoiceCell as="th" align="center" wrap>
        Description
      </InvoiceCell>
      <InvoiceCell as="th" align="center">
        Qty
      </InvoiceCell>
      <InvoiceCell as="th" align="center">
        Unit
      </InvoiceCell>
      <InvoiceCell as="th" align="end">
        Price
      </InvoiceCell>
      <InvoiceCell as="th" align="end">
        Amount
      </InvoiceCell>
    </tr>
  );
}