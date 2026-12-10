# A4 Invoice PDF ဒေါင်းလုဒ်

## အသုံးပြုနည်း

Orders မျက်နှာစာ (`/orders`, `/orders/pending`, `/orders/completed`) ဇယားတွင် အတန်းတစ်ခုချင်း၏ **⋯** menu → **Invoice ဒေါင်းလုဒ် (PDF)** ကို နှိပ်ပါ။ View / Receipt modal များတွင်လည်း **Invoice PDF ဒေါင်းလုဒ်** ခလုတ် ရှိသည်။

- ဖိုင် အမည်: `Invoice_<orderNumber>.pdf`
- **Thermal print** (`ReceiptTicket`) သည် မပြောင်းပါ။
- `CANCELLED` order အတွက် အနီရောင် **CANCELLED** အမှတ်အသား ပါသည်။

## Branch ဆက်တင်များ

Settings → **Branch receipt info:**

- **Invoice Facebook** — တန်ဖိုး ရှိမှ ညာဘက် ပြပါသည်
- **Invoice payment line** — KPay / Wave စသည်
- **Invoice footer note** — PDF အောက်ခြေ policy စာ (မရှိလျှင် thermal နှင့် တူသော ပုံသေ policy စာ သုံးသည်)

## အပြင်အဆင် (A4 — sample အတိုင်း)

- **စာမျက်နှာ:** 210×297 mm၊ padding အပေါ် 14 mm / ဘေး 15 mm / အောက် 20 mm၊ အဖြူ နောက်ခံ
- **Fonts:** Arial, Helvetica, Noto Sans Myanmar, Pyidaungsu — body နှင့် table header သာမာန်အထူ (400); Total / Net Total / Pay Amount သာ 600
- **ခေါင်းစီး:** ဆိုင်အမည် #E31B23, 30px, line-height 1.2, padding-bottom 10px — အောက်တွင် ခွဲထားသော **2px** rule (`<div class="invoice-rule">`)၊ rule အောက် 12px (အမည်နှင့် မထိ)
- **ဆိုင်အချက်အလက်:** #1F3FBF, 12px — ဘယ် 55% လိပ်စာ / ညာ 45% Tel၊ Facebook (တန်ဖိုး ရှိမှ)
- **INVOICE:** အလယ် 22px, အထူ 500
- **Meta:** ညာဘက် ~62% — label 110px, line-height 1.3, row gap 8px; Currency အောက်နှင့် ဇယား မျဉ်းကြား **14px**
- **Payment Type:** order တွင် ရှိလျှင် CASH စသည့် အစစ်အမှန် တန်ဖိုး (payments မှ ဖတ်နိုင်)
- **ဇယား border:** `border-collapse: separate`, အပေါ်/ဘယ် table border + cell ညာ/အောက် #333 (double/thick မဖြစ်အောင်)
- **ဇယားအတွင်း စာသား:** တစ်ဆယ်တွဲ `line-height 1.3`; ကဏ္ဍတိုင်းတွင် `.invoice-cell` (flex, align-items center, min-height 30px) — Burmese အမည် wrap ပြီး အလယ် စာသားညှိ
- **html2canvas:** capture အချိန်သာ `.invoice--capturing` ဖြင့် cell padding အပေါ်/အောက် ပြင် (Myanmar font မညီမှု)
- **Policy စာ:** ဇယားအောက် 12px ကြား — thermal receipt နှင့် တူသော ကျေးဇူးပြု policy (သို့ branch footer note)
- **လက်မှတ်:** Seller / Buyer တူညီ baseline၊ dashed မျဉ်း တိའတိ 60px အောက်၊ ဝယ်သူ ဖုန်း clip မလုပ်
- **Page footer:** စာမျက်နှာ flex အောက်ဆုံး (capture အတွင်းမှ ပါမည်) — `Print :` | `Invoice_<No>` | `Page X of Y` (11px)

## အော်ဒါ မှတ်ချက် (remark block)

- receipt API ရဲ့ `notes` ကို နောက်ဆုံး စာမျက်နှာတွင်သာ — summary ဇယား (Pay Amount / Balance အပါမ်း) **အောက်**၊ policy စာနှင့် Seller/Buyer လက်မှတ် **အပေါ်** (policy မတိုင်မီ margin-bottom **14px**)။
- ဒီဇိုင်း (**`InvoiceOrderNote`** — grid သင်္ချာ၊ အတွင်း မျဉ်းမပါ):
  - ပုံး: အကျယ် 100%၊ margin-top **12px**၊ padding **8×12px**၊ border **1px #BDBDBD** + **border-left 3px #333**၊ နောက်ခံ **#FAFAFA**။
  - **`grid-template-columns: auto 1fr`**, column-gap **10px** — ဘယ်: **`Note :`** / **`မှတ်ချက် :`** (i18n `pos.receipt.note`, 12px/600/#111)၊ ညာ: စာသား (12px/400/#222, line-height **1.5**, `pre-wrap`, `overflow-wrap: anywhere`) — များလိုင်း ဆိုလျှင် စာကြောင်း ညာကော်လံ အောက်သို့ ပြန်လှည့် (label အောက်မစိုး)။
  - html2canvas capture (`invoice--capturing`) တွင် label/စာသား	cell padding ညီအောင် အနည်းငယ် ပြင်သည်။
  - Font: invoice အတိုင်း Arial/Helvetica + Noto Sans Myanmar/Pyidaungsu။
- မှတ်ချက် မရှိရင် block တစ်ခုလုံး မပါ။
- `InvoiceLayoutMeasurer` closing block တွင် ထည့်တိုင်းသည် — padding/margin ပြောင်းလျှင် pagination ပြန် တိုင်းမည်။

## လျှော့စျေး

- **Price** = line discount ပြီးသော unit price
- **Total** = item များ ပေါင်း
- **Discount** = order-level မျှသာ (>0 မှ), နှင့် `-` လက္ခဏာ
- **Net Total** = backend `netTotal` (delivery/tax ပါဝင်၊ ဇယားတွင် သီးသန့် အတန်း မပြပါ)

## စာမျက်နှာ အများအပြား (တိုင်းတာပြီး ခွဲခြင်း)

794px layout တွင် ဖောင့် တင်ပြီးနောက် အစိတ်အပိုင်း တစ်ခုချင်းကို `getBoundingClientRect()` ဖြင့် တိုင်းပြီး (margin ပါဝင်အောင် wrapper များကို `display: flow-root` ထား) စာမျက်နှာ (**1123px**) ကို ဖြည့်သည်။

### သုံးနိုင်သော အမြင့် (usable body height)

```text
usable      = 1123 − paddingTop(28) − paddingBottom(24) − footerHeight − footerGap(12) − safetyBuffer(12)
rowCapacity = usable − header − tableMarginTop(8) − tableHeader − (နောက်ဆုံးစာမျက်နှာ ဆိုလျှင် closingBlock)
```

- `header` = စာမျက်နှာ ၁ တွင် **ခေါင်းစီး အပြည့်**၊ စာမျက်နှာ ၂..N တွင် **ကျဉ်းသော continuation header**။
- `footerHeight` ကို တိုင်းသည် (အနည်းဆုံး 16px)။ page padding နှင့် table margin ကိုပါ ထည့်တွက်သဖြင့် အတန်း ဖြတ်တောက်ခံရခြင်း / footer ပေါ် ထပ်ခြင်း မဖြစ်တော့ပါ။
- တန်ဖိုးအားလုံးကို `InvoicePackMetrics` (`pagePaddingTop`, `pagePaddingBottom`, `pageFooterHeight`, `footerGap`, `safetyBuffer`, `tableMarginTop`, `pageHeaderHeight`, `continuationHeaderHeight`, `tableHeaderHeight`, `closingBlockHeight`) တွင် ထင်ရှားစွာ ထားသည်။

### Continuation header (စာမျက်နှာ ၂..N)

- ဆိုင်အမည် (အနီ၊ 18px) + ညာဘက် **`Invoice <orderNumber> (continued)`** / မြန်မာ **`Invoice <orderNumber> (ဆက်လက်)`** (i18n key `pos.orders.invoiceContinued`)၊ အောက်တွင် 2px မျဉ်း။
- စာမျက်နှာ ၁ သာ ခေါင်းစီး အပြည့် (ဆိုင်အချက်အလက်၊ INVOICE၊ meta) ပြသည်။

### စည်းမျဉ်းများ

- ဇယား header အတန်းကို စာမျက်နှာ တိုင်းမှာ ထပ်ပြသည်။ အမှတ်စဉ် (No.) သည် စာမျက်နှာကြား ဆက်တိုက်။
- Summary၊ policy စာ၊ Seller/Buyer လက်မှတ် သည် **နောက်ဆုံး စာမျက်နှာတွင်သာ**။
- နောက်ဆုံးစာမျက်နှာတွင် closing block မဆံ့ပါက **နောက်ဆုံး item တစ်ကြောင်း** ကို စာမျက်နှာသစ်သို့ ရွှေ့ပြီး summary နှင့် အတူ ထားသည်။
- ထို item တစ်ကြောင်း + closing ပင် မဆံ့ပါက closing block ကို သီးသန့် နောက်ဆုံး စာမျက်နှာ (item မပါ) တွင် ထားသည်။
- Closing block တစ်ခုတည်းက (သို့) item တစ်ကြောင်းတည်းက စာမျက်နှာထက် မြင့်ပါက ထိုစာမျက်နှာကို `overflows: true` ဖြင့် အမှတ်အသားပြုသည် (dev console warning)။
- တစ်ကြောင်းကို စာမျက်နှာ နှစ်ခု မခွဲပါ။

### Render ပြီးနောက် စစ်ဆေးခြင်း

PDF မထုတ်မီ render ပြီးသော စာမျက်နှာ တိုင်းတွင် content အောက်ခြေသည် `footer top − 12px` ကို ကျော်မကျော် တိုင်းသည်။ ကျော်ပါက `safetyBuffer` ကို ကျော်သည့် px + 4 တိုး၍ ပြန်ခွဲပြီး ပြန် render (အများဆုံး ၃ ကြိမ်)။

### Unit tests

`src/lib/invoice/packInvoicePages.test.ts` — exact fit၊ တစ်ကြောင်း ကျော်၊ summary အတွက် row ရွှေ့၊ closing သီးသန့် စာမျက်နှာ၊ closing က စာမျက်နှာထက် မြင့်၊ 65/80 items၊ 120px အမြင့် row များ၊ item မရှိ — case တိုင်းတွင် capacity မကျော်၊ index အားလုံး တစ်ကြိမ်စီ အစဉ်လိုက်၊ summary နောက်ဆုံးစာမျက်နှာတွင်သာ၊ စာမျက်နှာ အရေအတွက် မှန်ကြောင်း စစ်သည်။

### Manual စစ်ဆေးစာရင်း

| Items | မျှော်မှန်း | စစ်ရန် |
| --- | --- | --- |
| 1 | ၁ စာမျက်နှာ | header အပြည့်၊ summary + လက်မှတ်၊ footer နှင့် မထပ် |
| 15 | ၁ စာမျက်နှာ (ပုံမှန် အမြင့်) | နောက်ဆုံး row နှင့် summary မဖြတ်၊ footer အထက် ≥12px |
| 30 | ၂ စာမျက်နှာ | စာမျက်နှာ ၂ တွင် continuation header၊ ဇယား header ထပ်ပြ၊ No. ဆက်တိုက်၊ summary စာမျက်နှာ ၂ တွင်သာ |
| 80 | ၃ စာမျက်နှာ | row ဖြတ်မခံရ၊ `Page X of 3` မှန်၊ မြန်မာအမည် ရှည် (၂–၃ လိုင်း) ပါသော order လည်း စမ်းပါ |

## နည်းပညာ

- ဒေတာ: `GET /api/orders/:id/receipt`
- ရက်စွဲ/Print အချိန်: `Asia/Yangon`, `DD-MM-YY` / `HH:mm DD-MM-YY`
- `document.fonts.ready` → `html2canvas` (scale 2) → `jspdf` JPEG ~0.92, A4 aspect ratio ထိန်း၍ ထည့်ခြင်း
