# Stock မှတ်တမ်း — ဝယ်စျေး ထည့် / ပြင်ဆင် (Admin)

## ဘယ်မှာ သုံးမလဲ

**Stock** → ကုန်ပစ္စည်းရွေး → **Stock movement history** (`ProductMovementHistory`)

- **IN** စာကြောင်း၌ ဝယ်စျေးရှိပြီး admin ဆိုရင် ✏️ ပြင်နိုင်သည်
- ဝယ်စျေး **မရှိ** သောက် IN များတွင် **စျေးထည့်** ခလုတ်
- **ပြင်ထား** badge နှိပ်ပြီး မှတ်တမ်း (ဘယ်သူ / ဘယ်အချိန် / အဟောင်း → အသစ်) ကြည့်နိုင်သည်
- Filter: **IN ဝယ်စျေးမဖြည့်** — ဖွင့်ထားပါက လှုပ်ရှားမှု type filter ပိတ်ပြီး IN သာ ပြသည်
- စာရင်းတစ်မျက် default **၂၅** ခု (`25` / `50` / `100` ရွေးနိုင်)
- ဤစာမျက်နှာ (`/stock/:productId`) သည် **document scroll** ကိုသုံးသည် — Sale (`/sale`) ကဲ့သို့ viewport အမြင့် ထားသော အတွင်းလှည့် scroll box မဟုတ်ပါ
- **Show sales** toggle (default **ပိတ်**) — ပိတ်ထားပါက API သို့ `includeSaleOut=false` ပို့၍ checkout မှ ထုတ်သော sale OUT များ ဖျောက်သည် (`type` filter နှင့် တွဲဖက်); ဖွင့်ပါက `includeSaleOut=true` ဖြစ်၍ ရောင်းချ OUT အပါ အရွေးထား `type` အတိုင်း ပြသည်
- လက်ဖြင့်ထုတ် OUT ပြင်ဆင်ခြင်း — `note` တွင် `Sale ` / `Edit order ` မသုံးရ (form နှင့် API validation)
- **Owner / admin / super_admin** ဝယ်စျေး နှင့် manual OUT ပြင်ဆင် action များ

သိမ်းမီ အတည်ပြု dialog — *"ဤကုန်ပစ္စည်းရဲ့ အရင်ရောင်းချမှုများအတွက် ကုန်ကျစရိတ်နှင့် အမြတ်ကို ပြန်တွက်ပါမည်"* (en/my)

## Backend docs

FIFO နမူန်များနှင့် null ဝယ်စျေး အပြုအမူ အသေးစိတ် — `backend/docs/fifo-cost.my.md`