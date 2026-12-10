const INVOICE_TIME_ZONE = "Asia/Yangon";

const invoiceDateFormatter = new Intl.DateTimeFormat("en-GB", {
  timeZone: INVOICE_TIME_ZONE,
  day: "2-digit",
  month: "2-digit",
  year: "2-digit",
});

const invoicePrintTimeFormatter = new Intl.DateTimeFormat("en-GB", {
  timeZone: INVOICE_TIME_ZONE,
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
  day: "2-digit",
  month: "2-digit",
  year: "2-digit",
});

function parseInvoiceDate(value: string | Date): Date {
  if (value instanceof Date) {
    return value;
  }
  return new Date(value);
}

export function formatInvoiceDate(value: string | Date): string {
  const parts = invoiceDateFormatter.formatToParts(parseInvoiceDate(value));
  const day = parts.find((part) => part.type === "day")?.value ?? "01";
  const month = parts.find((part) => part.type === "month")?.value ?? "01";
  const year = parts.find((part) => part.type === "year")?.value ?? "00";
  return `${day}-${month}-${year}`;
}

export function formatInvoicePrintTimestamp(date = new Date()): string {
  const parts = invoicePrintTimeFormatter.formatToParts(date);
  const hour = parts.find((part) => part.type === "hour")?.value ?? "00";
  const minute = parts.find((part) => part.type === "minute")?.value ?? "00";
  const day = parts.find((part) => part.type === "day")?.value ?? "01";
  const month = parts.find((part) => part.type === "month")?.value ?? "01";
  const year = parts.find((part) => part.type === "year")?.value ?? "00";
  return `${hour}:${minute} ${day}-${month}-${year}`;
}

export function formatInvoiceMoney(value: number): string {
  return new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 }).format(
    Math.round(value),
  );
}

export function formatInvoiceDiscount(value: number): string {
  if (value <= 0) {
    return formatInvoiceMoney(0);
  }
  return `-${formatInvoiceMoney(value)}`;
}

export const INVOICE_FORMAT_TIMEZONE = INVOICE_TIME_ZONE;