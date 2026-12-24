import { loadPersistedCart } from "@/lib/sale";

const dirtyCheckers = new Set<() => boolean>();

export function registerBranchSwitchDirtyChecker(checker: () => boolean): () => void {
  dirtyCheckers.add(checker);
  return () => {
    dirtyCheckers.delete(checker);
  };
}

export function hasActiveSaleCart(): boolean {
  return loadPersistedCart().length > 0;
}

export function hasUnsavedFormWork(): boolean {
  for (const checker of dirtyCheckers) {
    if (checker()) return true;
  }
  return false;
}

/** True when switching branch may discard in-progress sale or unsaved edits. */
export function shouldConfirmBranchSwitch(): boolean {
  return hasActiveSaleCart() || hasUnsavedFormWork();
}