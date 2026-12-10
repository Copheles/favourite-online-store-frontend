import { useTranslation } from "react-i18next";
import {
  formatOrderNoteForPrint,
  isShortReceiptOrderNote,
} from "@/lib/orderNotePrint";
import { cn } from "@/lib/utils";

type ReceiptOrderNoteProps = {
  notes: string | null | undefined;
};

export function ReceiptOrderNote({ notes }: ReceiptOrderNoteProps) {
  const { t } = useTranslation();
  const text = formatOrderNoteForPrint(notes);
  if (!text) {
    return null;
  }

  return (
    <>
      <div className="receipt-divider" />
      <div
        className={cn(
          "receipt-order-note",
          isShortReceiptOrderNote(text) && "receipt-order-note--avoid-break",
        )}
      >
        <p className="receipt-order-note-label">{t("pos.receipt.note")} :</p>
        <p className="receipt-order-note-text">{text}</p>
      </div>
    </>
  );
}