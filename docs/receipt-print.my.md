# Thermal / A4 ဘောက်ချာ Print

## အကျဉ်းချုပ်

POS ဘောက်ချာ (**ReceiptTicket**) ကို browser print dialog ဖြင့် ထုတ်သည်။ Print သည် **သီးခြား iframe** တွင် receipt တစ်ခုတည်းကို normal document flow ဖြင့် ထားပြီး driver နှင့် Chrome settings နှင့် ကိုက်ညီအောင် ရည်မှန်းထားသည်။

### Print iframe

- `0×0` / `visibility: hidden` **မသုံးပါ** (layout အကျယ် မှားပြီး ဖောင့် မတင်နိုင်ပါ)။
- မျက်နှာပြင် ပြင်ပ `position: fixed; left: -10000px; top: 0` တွင် ထားပြီး **အကျယ် = စာရွက် အကျယ်** (thermal: `58mm` / `80mm` …၊ A4: `210mm`)၊ **အမြင့် ~1000px** (အလွန်မြင့် iframe မသုံးပါ — print မတိုင်မီ နှောင့်နှေးခြင်း လျော့ရန်)။
- အကြောင်းအရာ အကျယ်ကို **စာရွက်အကျယ် (paper width) မဟုတ်ဘဲ print လုပ်နိုင်သော အကျယ် (printable width)** ဖြင့် `html` / `body` / `.receipt-print-root` / `.receipt-ticket` တွင် `width` + `max-width` ထားပြီး ဘယ်ဘက်ကပ် (`margin: 0`)၊ `box-sizing: border-box` သုံးသည် (အောက်ပါ **Paper width vs Printable width** ကြည့်ပါ)။ iframe ကိုယ်တိုင်သာ စာရွက်အကျယ်အတိုင်း ရှိနိုင်သည်။ အရှည် (roll ဘယ်လောက် ထုတ်မလဲ) ကို **printer driver** က ဆုံးဖြတ်သည်။

### Stylesheet ရွေးချယ်ခြင်း (dev vs production)

- **Dev (Vite):** `.receipt-*` selector သို့မဟုတ် Noto Sans / Noto Sans Myanmar / Pyidaungsu `@font-face` ပါသော style များ၏ စာသားကို ကူးထည့်သည်။
- **Production:** hashed `/assets/*.css` — **ဖိုင်အမည် regex မသုံးဘဲ** rules အတွင်း receipt CSS / font-face ပါမပါ စစ်၍ link ထည့်သည်။
- စာရင်းကို cache လုပ်သည် — **`document.styleSheets.length` ပြောင်းလျှင်** ပြန်ရှာသည် (lazy `ReceiptTicket-<hash>.css` chunk ပါလာချိန်)။ ပထမ scan တွင် ဘာမှ မတွေ့ပြီး fallback ဖြင့် stylesheet အားလုံး ထည့်ခဲ့လျှင် **နောက်တိုင်း print တိုင်းပြန် ရှာပါ** (receipt CSS မပါဘဲ cache မထားပါ)။

### srcdoc load (blank print ကို ကာကွယ်)

1. iframe ကို DOM တွင် ထည့်ပြီး **`load` listener ချိတ်ပြီးမှ** `iframe.srcdoc = …` သတ်မှတ်ပါ။
2. about:blank ၏ `readyState === "complete"` ကို **ယုံကြည်မပါနှင့်** — srcdoc မတင်မီ complete ဖြစ်နိုင်သည်။
3. iframe အတွင်းရှိ **`.receipt-print-root`** (clone သည် id ဖယ်ပြီး class ထားသည်) မြင်မှ print အဆင့်ဆက်ပါ။

### ဖောင့် preload

Orders / POS (Sale) မျက်နှာဝင်ချိန် `preloadReceiptFonts()` — Noto Sans 400/700၊ Noto Sans Myanmar 400၊ Pyidaungsu 400 (font stack အရ) — print နှိပ်ချိန်တွင် cache ထဲ ရှိပြီးသား ဖြစ်စေရန်။

## Paper width vs Printable width

Thermal roll တစ်ခုလုံး (paper width) ကို printer က အကုန် print မလုပ်နိုင်ပါ — စုစုပေါင်း ~8mm မရိုက်နိုင်သော နေရာ ရှိသည် (driver paper အမည် `80(72.1) x 3276mm` ၏ `72.1` က print လုပ်နိုင်သော အကျယ်)။

| Roll (paper width) | Print လုပ်နိုင်သော အကျယ် (printable width) |
|--------------------|----------------------------------------|
| 80mm | **72mm** |
| 58mm | **48mm** |
| အခြား thermal (ဥပမာ 65mm) | paper − 8mm = **57mm** (အနည်းဆုံး 40mm) |
| A4 | မသက်ဆိုင် (A4 သည် `@page` margin 10mm ဖြင့် အကျယ်အပြည့်) |

- Code: `getPrintableWidthMm(paperWidthMm)` — `src/lib/receipt/buildReceiptPrintPageCss.ts`။ **Thermal အတွက်သာ** သုံးသည်။
- အကြောင်းအရာကို paper width (80mm) အတိုင်း ချဲ့ထားလျှင် driver က ညာဘက် ~8mm ကို ဖြတ်ပစ်သည် — **2026-12-11 ဖြစ်ခဲ့သော ပြဿနာ**: Amount ကော်လံ ညာဘက် ပြတ်ပြီး `50,000` က `50,0(` ဖြစ်ခဲ့သည် (Total / Net Total လည်း)။ ယခု ပင်မ အကြောင်းအရာကို printable width အတွင်းသာ ထားသည်။
- ဇယား အကျယ်ကို percent ဖြင့် ပေးထားသည် (`receiptTypography.ts`): Name / Qty / Price / Amount ≈ 33/11/28/28 (58mm) နှင့် 37/10/26.5/26.5 (80mm)။ ဂဏန်း ၇ လုံး (`1,250,000`၊ `9,999,999`) ကို font အကြီး/အသေး (small / medium / large) အားလုံးတွင် မဖြတ်ဘဲ ဆန့်ရန် ချိန်ထားသည်။ ပစ္စည်းအမည် ရှည်လျှင် ဆင်းကြောင်းခွဲ (`overflow-wrap: anywhere`)၊ Qty / Price / Amount က `nowrap` + ညာညှိ။ Totals ဇယား (Subtotal / Discount / Total) နှင့် Net Total / Pay Amount / Change ဇယားတို့သည် ပစ္စည်းဇယားနှင့် **တူညီသော fixed ကော်လံအကျယ်** (`<colgroup>` ဖြင့် `--receipt-col-*`) နှင့် တူညီသော padding ကို သုံးသည် — ထို့ကြောင့် Total/Subtotal ၏ အရေအတွက် (qty) သည် ပစ္စည်းများ၏ Qty ကော်လံအောက် တည့်တည့် ကျပြီး၊ ငွေပမာဏအားလုံး Amount ကော်လံ၏ ညာဘက်အစွန်တွင် ညှိသည်။ (ယခင် `table-layout: auto` ကြောင့် `Total :  2 59,000` လို qty သည် ငွေပမာဏနှင့် ကပ်ပြီး `259,000` ဟု ဖတ်ရသည့် ပြဿနာ ဖြစ်ခဲ့သည်။) qty မပါသော အတန်းများ (Item Discount / Order Discount / Delivery) နှင့် Net Total / Pay Amount / Change ၏ label များသည် `colSpan={3}` ဖြင့် Name+Qty+Price နေရာကို ယူသဖြင့် label ရှည်လည်း မခွဲပါ။ Totals စာလုံးသည် ပစ္စည်းစာလုံးထက် ကြီးသဖြင့် ဂဏန်း ၇ လုံးသည် Amount ကော်လံထက် ကျယ်နိုင်သည် — `<span class="receipt-amount-value">` ကို `float: right` ထား၍ ညာဘက်အစွန်ကို ကော်လံအစွန်တွင် ထိန်းပြီး ပိုသောအကျယ်ကို ဘယ်ဘက် (ဗလာ Price ကော်လံ) သို့ ဆန့်စေသည်၊ ညာဘက်သို့ မထွက်ပါ။
- 58mm တွင် item စာလုံးကို အနည်းငယ် လျှော့ထားသည် (item font ≈ 8.8px at 58mm; 80mm = 12.5px)။

## စာရွက် အမျိုးအစား (`@page`)

| Mode | `@page` |
|------|---------|
| Thermal (58 / 65 / 80 / shop default mm) | `@page { size: <paper အကျယ်>mm auto; margin: 0; }` ဥပမာ `size: 80mm auto` / `size: 58mm auto` |
| A4 | `@page { size: A4 portrait; margin: 10mm; }` — ပစ္စည်းများ စာမျက်နှာ များစွာ ဖြစ်နိုင် |

**ဘာကြောင့် အကျယ်ပါပြီး အမြင့် `auto`?**

- **အကျယ် ထည့်ရသည်:** `size` မပါလျှင် Chrome က driver ၏ default စာရွက်ကို သုံးပြီး (printable ~72mm) အကြောင်းအရာ ညာဘက် ပြတ်သွားနိုင်သည်။ ရွေးထားသော roll အကျယ်ကို `@page` ဖြင့် ပြောပြရသည်။
- **အမြင့်ကို `auto` ထားရသည်:** **ဂဏန်းအမြင့် (ဥပမာ `80mm 300mm`) မထည့်ပါနှင့်** — Xprinter စသော driver များက custom အမြင့်ကို မလက်ခံဘဲ max roll length ထုတ်ပြီး ကြေကွဲသော blank feed ရှည်ကြီး ဖြစ်ခဲ့သည်။ အရှည်ကို document အဆုံးအထိ driver/Chrome က ဆုံးဖြတ်သည်။

Thermal receipt **အရှည်** = browser + printer driver က document အဆုံးအထိ print လုပ်သည်။ Shop တွင် driver settings မှန်ကန်ရန် လိုအပ်သည် (အောက်ပါ **ဆိုင် printer ဆက်တင်** ကြည့်ပါ)။

## ဆိုင် printer ဆက်တင် (အားလုံး လိုအပ်)

Chrome print dialog နှင့် thermal driver မှာ အောက်ပါအတိုင်း ထားပါ — မထားပါက blank စာရွက် ရှည် feed ခံရနိုင် သို့မဟုတ် receipt ကို စာမျက်နှာ များစွာ ခွဲသွားနိုင်။

1. **Paper size / Media:** roll အတွက် **အရှည် အရှည်ဆုံး** ရွေးပါ — ဥပမာ **80(72.1) x 3276mm** (58mm roll ဆိုလျှင် driver ၏ 58 roll) သို့မဟုတ် driver အတွင်း **「Receipt」** / continuous roll ( **A4** သို့မဟုတ် **80×297mm** လို အရှည် တို စာရွက် ကို မရွေးပါ — receipt ရှည်လျှင် ခွဲသွားနိုင်)။
2. **Paper cut:** **Cut at end of document** (သို့မဟုတ် driver ဘာသာစကားအတိုင်း ပုံနှိပ်ပြီး အဆုံးတွင် ခုတ်)။
3. **Chrome print dialog:**
   - **Margins:** None
   - **Scale:** 100% (Actual size)
   - **Headers and footers:** Off
4. **A4 mode:** plain A4၊ portrait။

Settings → receipt paper **အကျယ်** ကို စက်ပေါ် roll အကျယ်နှင့် ကိုက်ညီအောင် ရွေးပါ (shop default / 58 / 65 / 80mm)။

## အော်ဒါ မှတ်ချက် (Order notes)

- ဒေတာ: checkout/exchange မှ `Order.notes` → `GET /api/orders/:id/receipt` က `notes`।
- **မရှိရင်** ဘာမှ မပြပါ (divider/label မပါ)။
- **အနေအထား:** `Change :` အတန်းအောက်၊ policy/shop footer မတိုင်မီ — divider + **`Note :`** (သို့မဟုတ် **`မှတ်ချက် :`**, i18n `pos.receipt.note`) + စာသား (`formatOrderNoteForPrint` — CRLF ပုံမှန်၊ မျဉ်း ၃+ လွတ် ကို ၁ လွတ်သို့ ကျဉ်း)။
- ရှည်သော မှတ်ချက်များ စာရွက်ပြတ်နိုင်သည် (ပုံမှန် စီးဆင်းမှု); မှတ်ချိုက်တို (≤120 chars၊ ≤3 လိုင်း) တွင် `break-inside: avoid`။

## ရှည်သော ဘောက်ချာ (multi-page)

- **Thermal:** row မဖြတ် (`break-inside: avoid`), totals/footer ကို `receipt-print-closing` တွင် တစ်ခုအနက် ထိန်းထား — driver က document အဆုံးအထိ တစ်ကြောင်းဆက် print မျှော်မှန်း။
- **A4:** item ဇယား header ကို စာမျက်နှာတိုင်း ထပ်ပြခြင်း (`thead { display: table-header-group }`), row မဖြတ်, totals + policy + footer ကို အတူ ရွှေ့ (`receipt-print-closing`).

## Print လုပ်ချိန် (မြန်ဆန်ရေး)

`srcdoc` သတ်မှတ်ပြီးနောက် **တစ်ခုတည်း deadline 800ms** — iframe ထဲ receipt document (`.receipt-print-root`) + stylesheet link + fonts + logo ပုံ အားလုံး ပါဝင်။ အချိန်ကျလျှင် print ဆက်လုပ်သည် ( indefinite မစောင့်)။

- **800ms ကျပြီး receipt root မရှိသေးပါက** `load` event ကို **`srcdoc` ပြီးချိန်မှ စုစုပေါင်း အများဆုံး 3000ms** အထိ ထပ်စောင့်ပါ။
- **3000ms ကျပြီး `.receipt-print-root` မရှိသေးပါက** `RECEIPT_PRINT_NOT_READY` ဖြင့် ရပ်ပြီး print dialog **မဖွင့်ပါ** (လွတ်/မပြီး document မထုတ်) — Orders/Sale တွင် toast **`pos.orders.printFailed`** ပြသည်။
- ပထမ `load` listener သည် `RECEIPT_IFRAME_MAX_TOTAL_WAIT_MS` (3000ms) နဲ့ ကန့်သတ်ထားသည် (listener မကျန်ပါ)။
- Timeout timer များကို resolve ချိန် **clear** လုပ်သည်။

1. `load` listener → `srcdoc` → `.receipt-print-root` စောင့် (အထက်ပါ budget)
2. `win.print()` — dev တွင် `click→print: …ms` (production တွင် log မရှိ)
3. `afterprint` တွင် iframe ဖယ်ရှား (ပြန် မပွင့်ခဲ့လျှင် 60s fallback, ပြီးရင် timer clear)

## လက်တွေ့ စမ်းသပ်စာရင်း (manual)

**မှန်ကန်ရမည်:** တစ်ကြောင်းလုံး မဖြတ်၊ footer ပြီးနောက် **ကြေကွဲသော blank roll အရှည်** မရှိ၊ အဆုံး၌ Net Total / Pay Amount ရှိခြင်း၊ print dialog **၁ စက္ကန့်အတွင်း** ပေါ်လာခြင်း (fonts preload ပြီး)။

| စုံစမ်းမှု | Thermal 58mm | Thermal 80mm | A4 |
|-------------|--------------|--------------|-----|
| ပစ္စည်း 5 | ☐ | ☐ | ☐ |
| ပစ္စည်း 20 | ☐ | ☐ | ☐ |
| ပစ္စည်း 100 | ☐ | ☐ | — |
| မြန်မာအမည် အလျား ၂–၃ လိုင်း | ☐ | ☐ | ☐ |
| Production build (`npm run build && npm run preview`) တွင် ဖောင့်/စတိုင် မှန် | ☐ | ☐ | ☐ |
| Driver: Receipt roll + cut at end of document | ☐ | ☐ | — |

### Print အကျယ် ပြင်ဆင်ပြီးနောက် စစ်ရန် (Amount မပြတ်ရ)

ထုတ်ထားသော ဘောက်ချာ၏ **ညာဘက်အစွန်** (Amount, Total, Net Total, Pay Amount, Change နှင့် ဆိုင်အမည်) မဖြတ်ရ။ `50,000` ကို `50,0(` လို မမြင်ရ။

| စုံစမ်းမှု | 58mm | 80mm |
|-------------|------|------|
| ပစ္စည်း 3 ခု (စာရင်းတို) | ☐ | ☐ |
| ပစ္စည်း 60+ ခု (စာရင်းရှည်) | ☐ | ☐ |
| `1,250,000` ကဲ့သို့ ဂဏန်း ၇ လုံး (Price + Amount + Total + Net Total) | ☐ | ☐ |
| မြန်မာအမည် အလျား ရှည် (၂–၃ လိုင်း ခွဲ) | ☐ | ☐ |
| Settings → font small / medium / large | ☐ | ☐ |
| Printer: paper `80(72.1) x 3276mm`၊ Margins None၊ Scale 100%၊ Headers/footers Off၊ Cut at end | ☐ | ☐ |

**မှတ်ချက်:** `npm run preview` (production build) တွင် ပစ္စည်း ၅ / ၁၀၀၊ 58mm နှင့် 80mm — preview တွင် **ဘောက်ချာ အပြည့်** (လွတ်/စတိုင် မပါ)၊ dialog **~၁ စက္ကန့်**၊ dev တွင် `click→print` **< 1000ms** မျှော်မှန်းပါ။

## နည်းပညာ

- Component: `src/components/receipt/ReceiptTicket.tsx`
- Print entry: `printWhenFontsReady()` → `printReceiptInIframe()`
- Page / printable width CSS: `src/lib/receipt/buildReceiptPrintPageCss.ts` (`getPrintableWidthMm`, `buildReceiptAtPageRule`, `buildReceiptIframePrintLayoutCss`) — test: `buildReceiptPrintPageCss.test.ts`
- ဇယား ကော်လံ % / font: `src/lib/receiptTypography.ts`၊ `src/components/receipt/receipt-print.css`
- Iframe ready: `src/lib/receipt/waitForReceiptIframeDocument.ts` (`.receipt-print-root`)
- Prepare budget: `src/lib/receipt/receiptPrintPrepare.ts` (800ms + 3000ms max)
- Styles cache: `src/lib/receipt/collectReceiptPrintStyles.ts`
- Font preload: `src/lib/receipt/preloadReceiptFonts.ts`