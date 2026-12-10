# A4 Invoice PDF ဒေါင်းလုဒ်

## အသုံးပြုနည်း

Orders မျက်နှာစာ (`/orders`, `/orders/pending`, `/orders/completed`) တွင် order တစ်ခုချင်းစီ၌ **Invoice PDF ဒေါင်းလုဒ်** ခလုတ်ကို နှိပ်ပါ။ View / Receipt modal များတွင်လည်း တူညီသော ခလုတ် ရှိသည်။

- ဖိုင် အမည်: `Invoice_<orderNumber>.pdf`
- **Thermal print** (`ReceiptTicket`) သည် မပြောင်းပါ — print သည် ယခင်အတိုင်းသာ။
- `CANCELLED` order များအတွက်လည်း PDF ထုတ်နိုင်ပြီး အနီရောင် **CANCELLED** အမှတ်အသား ပါသည်။
- ဒေတာ မရပါက / PDF မထုတ်နိုင်ပါက Orders မျက်နှာစာ toast ဖြင့် ခွဲပြ (မြန်မာ/အင်္ဂလိပ်)။

## Branch ဆက်တင်များ

Settings → **Branch receipt info** တွင် အောက်ပါ အကွက်များ (branch တစ်ခုချင်းစီ):

- **Invoice Facebook pages** — ညာဘက် Facebook လိုင်
- **Invoice payment line** — KPay / Wave နှင့် အကောင့်အမည်
- **Invoice footer note** — အောက်ခြေ မြန်မာစာသား (italic)

အကွက် **ရှင်းလိုက်ပါက** (`""` ပို့ပြီး DB တွင် `null`) backend ပုံသေ စာသားများ ပြန်သုံးသည်။ ဖောင့် မပြည့်တိုင်မီ တွင် warning toast ဖြစ်နိုင်သည်။

## လျှော့စျေး (Discount) အတိုင်း

- ကော်လံ **Price** သည် line discount ပြီးသော unit price။
- **Total** = ပစ္စည်းတစ်ကြောင်း `lineTotal` များ ပေါင်း (item discount ပြီးသား)။
- **Discount** အတန်းသည် **order-level discount သာ** (မဟုတ်ပါက မပြပါ)။
- **Net Total** = backend `netTotal` (သင်္ချာ: Total − order discount + delivery + tax)။

## စာမျက်နှာ အများအပြား (တိုင်းတာပြီး ခွဲခြင်း)

794px layout တွင် ဖောင့် တင်ပြီးနောက် တစ်ကြောင်း `offsetHeight` တိုင်းပြီး စာမျက်နှာ (1123px) ကို ယူနစ်အလိုက် ဖြည့်သည်။ ပထမ စာမျက်နှာ header အပြည့်၊ နောက်စာမျက်နှာများတွင် header ကျဉ်းသည်။ နောက်ဆုံး စာမျက်နှာတွင် summary၊ footer note၊ လက်မှတ်နေရာ သီးသန့် နေရာ ထားသည် — မလုံးဝပါလျှင် နောက်စာမျက်နှာသို့ ရွှေ့ပြီး table header နှင့် အနည်းဆုံး item တစ်ကြောင်း ပါရမည် (total သီးသန့် စာမျက်နှာ မရှိ)။

## နည်းပညာ

- ဒေတာ: `GET /api/orders/:id/receipt`
- ရက်စွဲ/အချိန်: `Asia/Yangon` — server က UTC သို့မဟုတ် Yangon သို့မဆို order `orderDate` ISO instant ကို Yangon နေ့ရက်အဖြစ် **DD-MM-YY** ပြပါသည် (ဥပမာ `2026-12-10T00:00:00.000Z` နှင့် `2026-12-09T17:30:00.000Z` နှစ်ခုလုံး **10-12-26**)
- `@fontsource/noto-sans-myanmar` နှင့် `public/fonts/Pyidaungsu`
- `html2canvas` + `jspdf` (dynamic import)