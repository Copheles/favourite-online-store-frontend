# Stock Entry Modal — Barcode / Code Copy

## အကျဉ်းချုပ်

**Record stock movement** modal (`src/components/shared/pos/RestockModal.tsx`) တွင် product တစ်ခု ရွေးလိုက်သည်နှင့် Product အကွက်အောက်တွင် ထို product ၏ **Barcode** ကို ပြသပြီး **Copy** ခလုတ်ဖြင့် ကူးယူနိုင်သည်။ ဘေးရှိ dropdown ဖြင့် **Barcode** နှင့် **Code** ကို ပြောင်းကြည့်နိုင်သည်။ Default မှာ **Barcode** ဖြစ်သည်။

## အသုံးပြုပုံ

1. Stock entry modal ကို ဖွင့်ပြီး Product ကို ရွေးပါ။
2. Product အကွက်အောက်တွင် Barcode တန်ဖိုး၊ **Copy** ခလုတ်နှင့် **Barcode / Code** dropdown ပေါ်လာပါမည်။
3. **Copy** နှိပ်ပါက ပြနေသော တန်ဖိုးကို clipboard ထဲ ကူးယူပြီး ခဏ (၁.၅ စက္ကန့်ခန့်) **Copied** ဟု ပြပါမည်။
4. Code ကို ကူးချင်ပါက dropdown ကို **Code** သို့ ပြောင်းပြီး **Copy** နှိပ်ပါ။
5. အခြား product ကို ရွေးပါက (သို့မဟုတ် Branch ပြောင်း၍ product ရှင်းသွားပါက) dropdown သည် **Barcode** သို့ ပြန်သွားပါမည်။
6. Product မရွေးရသေးပါက ဤအတန်း မပေါ်ပါ။

## Barcode မရှိသော product

- Product တွင် barcode မရှိပါက (null သို့မဟုတ် အလွတ်) Barcode mode တွင် **No barcode** ဟု မှိန်မှိန် ပြပြီး **Copy** ခလုတ်ကို ပိတ်ထားပါမည်။
- Dropdown ကို **Code** သို့ ပြောင်းပါက product code ကို ပြပြီး Copy လုပ်နိုင်ပါသည်။

## ကြိုရွေးပြီးသား product ဖြင့် ဖွင့်ခြင်း

Stock စာရင်း၏ Restock ခလုတ် သို့မဟုတ် product edit စာမျက်နှာမှ modal ကို ဖွင့်ပါက product သည် ကြိုရွေးပြီးသား ဖြစ်သည်။ `RestockInitialProduct` တွင် `barcode: string | null` ထည့်ထားပြီး `StockPage.tsx` နှင့် `ProductStockEditPage.tsx` မှ `barcode` ကို ပို့ပေးသဖြင့် ထိုအခြေအနေတွင်လည်း barcode ပေါ်ပါမည်။

## နည်းပညာ အသေးစိတ်

- Component အသစ်: `src/components/shared/pos/ProductIdentifierCopyRow.tsx`
- `RestockModal` သည် ရွေးထားသော product ၏ `code` နှင့် `barcode` ကို state တွင် သိမ်းသည်။ Row ကို `key={productId}` ဖြင့် ထားသဖြင့် product ပြောင်းတိုင်း mode သည် Barcode သို့ ပြန်သွားသည်။
- Copy အတွက် `navigator.clipboard.writeText` ကို သုံးပြီး မအောင်မြင်ပါက error မတက်စေဘဲ တန်ဖိုးကို ဆက်ပြထားသည်။
- Stock movement submit payload နှင့် backend ခေါ်ဆိုမှုများ မပြောင်းပါ။
- i18n key များ: `pos.stock.identifier.barcode`, `pos.stock.identifier.code`, `pos.stock.identifier.name`, `pos.stock.identifier.copy`, `pos.stock.identifier.copied`, `pos.stock.identifier.noBarcode`, `pos.stock.identifier.toggleLabel` (en / my)။ Dropdown အစဉ်: Barcode → Code → Name (default Barcode)။

Stock movement history တွင် owner/admin/super_admin သည် IN ဝယ်စျေးပြင်ခြင်းနှင့် လက်ဖြင့်ထုတ် OUT ညှိနှိုင်းမှု (`StockManualOutAdjustmentDialog`) ကို ပြင်နိုင်သည် — Sale OUT တွင် edit မပြ။
