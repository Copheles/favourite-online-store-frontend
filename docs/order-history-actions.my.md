# Order ဇယား — Actions ကော်လံ (အသစ်)

## အကျဉ်းချုပ်

Orders မျက်နှာစာ (`/orders`, `/orders/pending`, `/orders/completed`) ဇယား၏ ညာဘက်ဆုံး **Actions** ကော်လံကို တစ်ကြောင်းတည်း၊ ညာဘက်ကပ်၊ မပြတ်တောက်သော ပုံစံသို့ ပြောင်းထားပါသည်။ ယခင်က ခလုတ် ၅ ခု (Edit, Cancel, View, Receipt, PDF) သည် နှစ်ကြောင်း ပြတ်တောက်ပြီး အတန်း မြင့်နေခဲ့သည်။

Component: `src/components/orders/OrderRowActions.tsx` (ဇယားနှင့် mobile card နှစ်မျိုးလုံးတွင် အသုံးပြု)။

## အပြင်အဆင်

```text
[ Complete ]* [ 👁 View ] [ 🖨 ] [ ⋯ ]
```

| ခလုတ် | ပုံစံ | မှတ်ချက် |
| --- | --- | --- |
| **Complete** | Primary, စာသား + Check icon | `PROCESSING` order နှင့် store operator ဖြစ်မှသာ (Pending / Current tab) |
| **View** | Outline, Eye icon + စာသား | အမြဲ ပြ |
| **Print receipt** 🖨 | Icon သာ (ghost), tooltip + aria-label | `sm` အထက် မျက်နှာပြင်တွင်သာ ပြ |
| **⋯ More actions** | Icon သာ (ghost), dropdown | အမြဲ ပြ |

ခလုတ်အားလုံး အမြင့် `h-8`၊ icon `size-4`။ Header **Actions** (`လုပ်ဆောင်ချက်`) ကို ညာဘက်ကပ် ထားသည်။

## ⋯ Menu အတွင်း

1. ✏️ **အော်ဒါ ပြင်ရန်** — ယခင် **Edit** ခလုတ် (Exchange modal ဖွင့်)
2. 🖨 **ဘောင်ချာ ပရင့်ထုတ်ရန်** — ယခင် **Receipt** ခလုတ် (Receipt modal ဖွင့်ပြီး Print နှိပ်)
3. 📄 **Invoice ဒေါင်းလုဒ် (PDF)** — ယခင် PDF icon ခလုတ်
4. ——— (separator)
5. ⛔ **အော်ဒါ ပယ်ဖျက်ရန်** — ယခင် **Cancel** ခလုတ် (အနီရောင်)

## ခလုတ်များ ရွှေ့ပြောင်းမှု (ယခင် → ယခု)

| ယခင် | ယခု |
| --- | --- |
| Edit (secondary ခလုတ်) | ⋯ Menu → အော်ဒါ ပြင်ရန် |
| Cancel (destructive ခလုတ်) | ⋯ Menu → အော်ဒါ ပယ်ဖျက်ရန် (confirm dialog ပါ) |
| View | View (Eye icon ထပ်ထည့်) |
| Receipt (စာသား ခလုတ်) | 🖨 icon ခလုတ် + ⋯ Menu တွင်လည်း ရှိ |
| PDF icon | ⋯ Menu → Invoice ဒေါင်းလုဒ် (PDF) |
| Complete | မပြောင်းပါ (Pending order တွင် မြင်ရ) |

## ခွင့်ပြုချက် (မပြောင်းပါ)

- **အော်ဒါ ပြင်ရန်**: store operator + `COMPLETED` + Order History (`/orders/completed`) tab သာ။
- **အော်ဒါ ပယ်ဖျက်ရန်**: store operator + (`PROCESSING` သို့မဟုတ် History tab ရှိ `COMPLETED`)။
- `CANCELLED` order များတွင် Edit / Cancel / Complete မပြပါ။ View, Print, PDF သာ ကျန်သည်။

## ပယ်ဖျက်ခြင်း အတည်ပြု

ယခင် browser `confirm()` အစား dialog ဖြင့် မေးပါသည်:

- ခေါင်းစဉ်: `အော်ဒါ #<orderNumber> ကို ပယ်ဖျက်မလား?`
- ဖော်ပြချက်: ယခင် `cancelConfirm` စာသား (ပစ္စည်းများ stock သို့ ပြန်ထည့်မည်)
- ခလုတ်: **မပယ်ဖျက်ပါ** / **ပယ်ဖျက်မည်**

API နှင့် business logic (`PATCH /api/orders/:id/status` → `CANCELLED`) မပြောင်းပါ။ View modal အတွင်းရှိ Cancel ခလုတ်သည် ယခင်အတိုင်း။

## Loading / နှစ်ခါနှိပ်ခြင်း ကာကွယ်

- Receipt ဒေတာ ယူနေစဉ် 🖨 ခလုတ်နှင့် menu item တွင် spinner ပြပြီး disable။
- PDF ထုတ်နေစဉ် ⋯ ခလုတ်တွင် spinner ပြ၊ disable ဖြစ်ပြီး tooltip သည် `PDF ပြုလုပ်နေသည်…`။
- Complete / Cancel သည် status update လုပ်နေစဉ် disable။

## မျက်နှာပြင် အရွယ်

- `sm` (640px) အောက်: **View** + **⋯** သာ — Print သည် menu ထဲတွင် ရှိပြီးသား။
- Mobile card (`md` အောက်) တွင်လည်း တူညီသော component ကို card အောက်ခြေ၌ ညာဘက်ကပ် ပြသည်။

## Keyboard / Accessibility

- Tab ဖြင့် ခလုတ်များကြား ရွှေ့၊ ⋯ ပေါ်တွင် Enter/Space ဖြင့် menu ဖွင့်၊ မြှားခလုတ်ဖြင့် item ရွေး၊ Enter ဖြင့် လုပ်ဆောင်၊ Esc ဖြင့် ပိတ်။
- Icon သာ ခလုတ်များတွင် `aria-label` နှင့် tooltip ပါ။

## i18n keys

`pos.orders.rowActions.*` (en / my): `printReceipt`, `moreActions`, `editOrder`, `downloadInvoicePdf`, `generatingPdf`, `cancelOrder`, `cancelTitle`, `keepOrder`, `confirmCancel`။
