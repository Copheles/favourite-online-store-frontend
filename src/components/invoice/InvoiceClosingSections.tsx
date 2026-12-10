import type { OrderReceipt } from "@/types/api";
import { InvoiceOrderNote } from "@/components/invoice/InvoiceOrderNote";
import { resolveInvoicePolicyNote } from "@/lib/invoice/invoicePolicyNote";

type InvoiceClosingSectionsProps = {
  receipt: OrderReceipt;
};

function buyerDetailText(customer: OrderReceipt["customer"]): string {
  const name = customer.name?.trim();
  const phone = customer.phone?.trim();
  if (name && phone) {
    return `${name}\n${phone}`;
  }
  return name ?? phone ?? "";
}

/** Policy note + Seller/Buyer signatures (last page only). */
export function InvoiceClosingSections({ receipt }: InvoiceClosingSectionsProps) {
  const policyNote = resolveInvoicePolicyNote(receipt);
  const buyerText = buyerDetailText(receipt.customer);

  return (
    <>
      <InvoiceOrderNote notes={receipt.notes} />
      {policyNote ? (
        <p className="invoice-footer-note">{policyNote}</p>
      ) : null}
      <div className="invoice-signatures">
        <div className="invoice-signature-col">
          <p className="invoice-signature-label">Seller</p>
          <div className="invoice-signature-party-slot" aria-hidden="true" />
          <div className="invoice-signature-gap" />
          <div className="invoice-signature-line" />
        </div>
        <div className="invoice-signature-col">
          <p className="invoice-signature-label">Buyer</p>
          <div className="invoice-signature-party-slot">
            {buyerText ? (
              <p className="invoice-buyer-details">{buyerText}</p>
            ) : null}
          </div>
          <div className="invoice-signature-gap" />
          <div className="invoice-signature-line" />
        </div>
      </div>
    </>
  );
}