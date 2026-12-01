import { useCallback, useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { getStoreSettings } from "@/apis/settings.api";
import { queryKeys } from "@/lib/queryKeys";
import {
  clearReceiptPaper,
  getStoredReceiptPrintPreferences,
  resolvePaperWidthMm,
  saveReceiptPrintPreferences,
  type ReceiptFontSize,
  type ReceiptPaperSetting,
  type ReceiptPrintPreferences,
} from "@/lib/printSettingsStorage";

const RECEIPT_PAPER_CHANGED_EVENT = "pos-receipt-paper-changed";

export function useReceiptPrintSettings() {
  const [prefs, setPrefs] = useState<ReceiptPrintPreferences>(() =>
    getStoredReceiptPrintPreferences(),
  );

  useEffect(() => {
    const sync = () => setPrefs(getStoredReceiptPrintPreferences());
    window.addEventListener(RECEIPT_PAPER_CHANGED_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(RECEIPT_PAPER_CHANGED_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  const settingsQuery = useQuery({
    queryKey: queryKeys.settings.store(),
    queryFn: getStoreSettings,
  });

  const shopDefaultWidthMm = settingsQuery.data?.receiptPaperWidthMm;
  const setting = prefs.paper;
  const fontSize = prefs.fontSize;

  const paperWidthMm = useMemo(
    () => resolvePaperWidthMm(setting, shopDefaultWidthMm),
    [setting, shopDefaultWidthMm],
  );

  const save = useCallback((next: ReceiptPrintPreferences) => {
    saveReceiptPrintPreferences(next);
    setPrefs(getStoredReceiptPrintPreferences());
    window.dispatchEvent(new Event(RECEIPT_PAPER_CHANGED_EVENT));
  }, []);

  const savePaper = useCallback(
    (paper: ReceiptPaperSetting, nextFontSize?: ReceiptFontSize) => {
      save({
        paper,
        fontSize: nextFontSize ?? getStoredReceiptPrintPreferences().fontSize,
      });
    },
    [save],
  );

  const reset = useCallback(() => {
    clearReceiptPaper();
    setPrefs(getStoredReceiptPrintPreferences());
    window.dispatchEvent(new Event(RECEIPT_PAPER_CHANGED_EVENT));
  }, []);

  return {
    setting,
    fontSize,
    paperWidthMm,
    isA4: setting.kind === "a4",
    shopDefaultWidthMm,
    save,
    savePaper,
    reset,
  };
}