# Sale Cart — စျေးနှုန်း လိုင်းတစ်ကြောင်း နည်းလမ်း

## ရည်ရွယ်ချက်

Cart လိုင်းကို **`productId + ရောင်းစျေး (unitPrice) + လိုင်းလျှော့ (discount)`** ဖြင့် ခွဲထားသည်။ Catalog နှိပ်ခြင်း = catalog စျေးတူလိုင်းသို့ qty ပေါင်း။ `+` / `-` သည် **ထိုလိုင်း** တွင် qty သာ ပြောင်း (စျေးပြင်ထားသော လိုင်းအပါအဝင်)။ Product grid နှိပ်ခြင်းသာ catalog စည်းမျဉ်း။

## စတော့ (client ဆုံးဖြတ်ချက်)

**စတော့ ၀ သို့မဟုတ် အနှုတ်သို့ သွားခွင့်ပြု** — cart ထည့်၊ qty ပြင်၊ checkout မဘောင်ခံ။ စတော့ထက် qty ကျော်သောအခါ **amber badge** နှင့် တစ်ကြိမ်သာ info toast ပြသည်။ Exchange modal တွင် သတိပေးချက်သည် **အော်ဒါမူလ qty ထက် တိုးသော ပမာဏ (net increase)** ကိုသာ စဉ်းစားသည်။

Draft ပြန်တက်သည့်အခါ **လိုင်းများကို ချက်ချင်း cart သို့ ထည့်ပြီး** checkout သည် ယခင် cart မသုံးနိုင်ကြောင်း သေချာသည်။ product snapshot ပြန်လည်ရှင်ခြင်းကို နောက်မှ လုပ်သည် — တစ်ပြိုင်နက် cart ပြောင်းသွားလျှင် qty မပြောင်းဘဲ `product` snapshot သာ sync လုပ်သည်။

Drafts localStorage — validation မအောင်သော array element များကို **orphan** အဖြစ် ထားပြီး နောက်မှ save တွင် ပေါင်းရေးသည်။ JSON မပြန့်နိုင်လျှင် raw string ကို အလိုအလျောက် `removeItem` မလုပ်ပါ။ persist effect သည် drafts array reference မပြောင်းလျှင် (React StrictMode ထပ်ခေါ်မှု အပါအဝင်) မသိမ်းပါ။

## Checkout

`toCheckoutItems()` သည် cart လိုင်းတစ်ကြောင်းချင်း order item ပို့သည်။

## Code

- Logic: `src/lib/cart.ts`  
- UI: `src/pages/SalePage.tsx`  
- Persist / drafts: `src/lib/sale.ts`