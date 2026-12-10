# Thermal / A4 ဘောက်ချာ Print

## အကျဉ်းချုပ်

POS ဘောက်ချာ (**ReceiptTicket**) ကို browser print dialog ဖြင့် ထုတ်သည်။ ရှည်လျားသော order (ပစ္စည်းအများအပြား) အတွက် print သည် **သီးခြား iframe** တွင် receipt တစ်ခုတည်းကို normal document flow ဖြင့် ထားပြီး `@page` အရွယ်ကို တိုင်းတာနိုင်ပါသည်။

### Print iframe

- `0×0` / `visibility: hidden` **မသုံးပါ** (layout အကျယ် မှားပြီး ဖောင့် မတင်နိုင်ပါ)။
- မျက်နှာပြင် ပြင်ပ `position: fixed; left: -10000px; top: 0` တွင် ထားပြီး **အကျယ် = စာရွက် အကျယ်** (thermal: `58mm` / `80mm` …၊ A4: `210mm`)၊ **အမြင့် 10000px** — ရှည်သော ဘောက်ချာလည်း အပြည့် layout ဖြစ်သည်။
- အမြင့်ကို receipt root (`.receipt-print-root`) မှသာ တိုင်းသည် (`body.scrollHeight` မသုံး — iframe အမြင့်ကြီး/`height:100%` ကြောင့် စာရွက် အလွန်ရှည်မသွားစေရန်)။

### Stylesheet ရွေးချယ်ခြင်း (dev vs production)

- **Dev (Vite):** CSS module တစ်ခုစီသည် `<style data-vite-dev-id>` ဖြစ်သည် — `.receipt-*` selector သို့မဟုတ် Noto Sans / Noto Sans Myanmar / Pyidaungsu `@font-face` ပါသော style များ၏ စာသားကို ကူးထည့်သည်။
- **Production:** CSS သည် hash ပါသော `/assets/*.css` (ဥပမာ `ReceiptTicket-<hash>.css`၊ `index-<hash>.css`) ဖြစ်ပြီး ဖိုင်အမည်သည် chunk ခွဲပုံပေါ် မူတည်သည် — ထို့ကြောင့် **ဖိုင်အမည် regex မသုံးဘဲ** stylesheet ၏ rules အတွင်း receipt CSS / font-face ပါမပါ စစ်၍ link ထည့်သည်။
- ဘာမှ မတွေ့ပါက stylesheet အားလုံး ထည့်သည်။

## စာရွက် အမျိုးအစား

| Mode | `@page` |
|------|---------|
| Thermal (58 / 65 / 80 / shop default mm) | `size: <width>mm <height>mm; margin: 0` — တစ်စောင်တည်းဆက်တိုက် roll |
| A4 | `size: A4 portrait; margin: 10mm` — ပစ္စည်းများ စာမျက်နှာ များစွာ ဖြစ်နိုင် |

Thermal အမြင့် တွက်ပုံ (ဖောင့် + logo/ပုံ load ပြီး၊ layout frame တစ်ခု စောင့်ပြီးမှ တိုင်း):

```text
height = max( ceil₀.₁mm( measured + 3mm padding + 1mm safety ), 40mm )
```

- `measured` = receipt root ၏ `getBoundingClientRect().height` နှင့် `scrollHeight` အကြီး (mm သို့ ပြောင်း)
- 0.1mm အထိ အပေါ် ဝိုင်း၊ အနည်းဆုံး **40mm**

## ရှည်သော ဘောက်ချာ (multi-page)

- **Thermal:** တစ်ခုလုံးကို တစ်စက်တည်း roll အဖြစ် ရည်ရွယ် — row မဖြတ် (`break-inside: avoid`), totals/footer ကို `receipt-print-closing` တွင် တစ်ခုအနက် ထိန်းထား။
- **A4:** item ဇယား header ကို စာမျက်နှာတိုင်း ထပ်ပြခြင်း (`thead { display: table-header-group }`), row မဖြတ်, totals + policy + footer ကို အတူ ရွှေ့ (`receipt-print-closing`).

## Printer driver အကြံပြုချက်

1. **Paper / media:** thermal printer တွင် **roll** သို့မဟုတ် driver ၏ **Receipt** / **58mm** (သို့မဟုတ် သင် သတ်မှတ်ထားသော အကျယ်) ကို ရွေးပါ။
2. **Margins:** **None** (သို့မဟုတ် အနည်းဆုံး)။
3. **Scale:** **100%** / “Actual size” — shrink မလုပ်ပါနှင့်။
4. **A4 mode:** plain A4၊ portrait၊ margins browser default (layout က 10mm `@page` margin သုံးသည်)။

Settings → receipt paper အကျယ်မှာ စက်ပေါ် roll အကျယ်နှင့် ကိုက်ညီအောင် ရွေးပါ (shop default သို့မဟုတ် 58 / 65 / 80mm)။

## Print လုပ်ချိန်

1. iframe အတွင်း stylesheet များ load
2. `document.fonts.ready` နှင့် receipt ဖောင့် preload
3. Logo (`/receipt/logo.png`) နှင့် ပုံများ load ပြီး
4. Layout frame တစ်ခု စောင့်ပြီး အမြင့်တိုင်း → `@page` ပြင်ဆင် (thermal)
5. `afterprint` တွင် iframe ဖယ်ရှား

## လက်တွေ့ စမ်းသပ်စာရင်း (manual)

အောက်ပါအတိုင်း browser print preview / စက်မှာတိုက်ရိုက် စစ်ပါ — **မှန်ကန်ရမည်:** တစ်ကြောင်းလုံး မဖြတ်၊ footer ပြီးနောက် လွတ်နေသော စာရွက်/ကွက်လပ် မရှိ၊ အဆုံး၌ Net Total / Pay Amount ရှိခြင်း။

| စုံစမ်းမှု | Thermal 58mm | Thermal 80mm | A4 |
|-------------|--------------|--------------|-----|
| ပစ္စည်း 1 ခု (စာရွက် ≥ 40mm) | ☐ | ☐ | ☐ |
| ပစ္စည်း 20 | ☐ | ☐ | ☐ |
| ပစ္စည်း 50 | ☐ | ☐ | ☐ |
| ပစ္စည်း 100 | ☐ | ☐ | — |
| မြန်မာအမည် အလျား ၂–၃ လိုင်း | ☐ | ☐ | ☐ |
| Production build (`npm run build && npm run preview`) တွင် ဖောင့်/စတိုင် မှန် | ☐ | ☐ | ☐ |

**မှတ်ချက်:** ဒီ checklist ကို developer က မူလ စမ်းသပ်ပြီး ရလဒ် မှတ်သားရန် — CI တွင် auto print test မပါပါ။

## နည်းပညာ

- Component: `src/components/receipt/ReceiptTicket.tsx`
- Print entry: `printWhenFontsReady()` → `printReceiptInIframe()`
- `@page` helper: `src/lib/receipt/buildReceiptPrintPageCss.ts` (+ unit tests)