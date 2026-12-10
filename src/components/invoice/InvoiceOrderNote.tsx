import { useTranslation } from "react-i18next";
import { formatOrderNoteForPrint } from "@/lib/orderNotePrint";

type InvoiceOrderNoteProps = {
  notes: string | null | undefined;
};

export function InvoiceOrderNote({ notes }: InvoiceOrderNoteProps) {
  const { t } = useTranslation();
  const text = formatOrderNoteForPrint(notes);
  if (!text) {
    return null;
  }

  const label = `${t("pos.receipt.note")} :`;

  return (
    <div className="invoice-order-note" role="note" aria-label={label}>
      <p className="invoice-order-note-label">{label}</p>
      <p className="invoice-order-note-text">{text}</p>
    </div>
  );
}