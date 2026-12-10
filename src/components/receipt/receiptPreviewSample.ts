import type { OrderReceipt } from "@/types/api";

/** Static sample for Settings receipt preview (Myanmar + long names). */
export const RECEIPT_PREVIEW_SAMPLE: OrderReceipt = {
  shopInfo: {
    name: "Favourite Mdy",
    address: "Mandalay",
    phone: "09-123-456",
  },
  orderId: "preview",
  orderNumber: "ORD-PREVIEW",
  invoiceNumber: "INV-001",
  dailySerial: 42,
  date: new Date().toISOString(),
  cashier: {
    id: "preview-cashier",
    username: "cashier",
    displayName: "Cashier",
    role: "STAFF",
  },
  customer: { id: null, name: "Walk-in", phone: null },
  items: [
    {
      productName: "Knock Box Steel ကော်ပီ",
      productCode: "K001",
      unitPrice: 779000,
      discount: 0,
      unitPriceAfterDiscount: 779000,
      quantity: 1,
      totalAmount: 779000,
    },
    {
      productName: "Tamper 58mm ဝုန်း့လက်",
      productCode: "T058",
      unitPrice: 160000,
      discount: 0,
      unitPriceAfterDiscount: 160000,
      quantity: 1,
      totalAmount: 160000,
    },
    {
      productName: "Towel",
      productCode: "TW01",
      unitPrice: 3500,
      discount: 0,
      unitPriceAfterDiscount: 3500,
      quantity: 2,
      totalAmount: 7000,
    },
  ],
  totals: {
    subtotal: 946000,
    itemDiscount: 0,
    orderDiscount: 0,
    deliveryFee: 0,
    taxAmount: 0,
    netTotal: 946000,
  },
  payments: [
    {
      id: "preview-pay",
      paymentType: "CASH",
      paidAmount: 1000000,
      changeAmount: 54000,
      createdAt: new Date().toISOString(),
    },
  ],
  notes:
    "ယာဉ်ရောက်ချိန် တိုက်ရိုက်ဖုန်း ဆက်သွယ်ပါ။\nအော်ဒါ မှတ်ချက် နမူနာ။",
};