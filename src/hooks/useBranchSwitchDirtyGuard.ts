import { useEffect } from "react";
import { registerBranchSwitchDirtyChecker } from "@/lib/branchSwitchRisk";

/** Register page-level unsaved state so branch switching can prompt when needed. */
export function useBranchSwitchDirtyGuard(isDirty: boolean): void {
  useEffect(() => {
    if (!isDirty) return undefined;
    return registerBranchSwitchDirtyChecker(() => isDirty);
  }, [isDirty]);
}