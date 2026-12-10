import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export type InvoiceCellAlign = "start" | "center" | "end";

type InvoiceCellProps = {
  as?: "td" | "th";
  align?: InvoiceCellAlign;
  className?: string;
  cellClassName?: string;
  colSpan?: number;
  wrap?: boolean;
  children?: ReactNode;
};

export function InvoiceCell({
  as = "td",
  align = "center",
  className,
  cellClassName,
  colSpan,
  wrap = false,
  children,
}: InvoiceCellProps) {
  const Tag = as;
  const alignClass =
    align === "end"
      ? "invoice-cell--end"
      : align === "start"
        ? "invoice-cell--start"
        : "invoice-cell--center";

  return (
    <Tag className={className} colSpan={colSpan}>
      <div
        className={cn(
          "invoice-cell",
          alignClass,
          wrap && "invoice-cell--wrap",
          cellClassName,
        )}
      >
        {children ?? "\u00a0"}
      </div>
    </Tag>
  );
}