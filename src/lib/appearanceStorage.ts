const APPEARANCE_KEY = "fos-layout-mode";

export type AppLayoutMode = "sidebar" | "modules";

export const DEFAULT_LAYOUT_MODE: AppLayoutMode = "modules";

export function getStoredLayoutMode(): AppLayoutMode {
  try {
    const raw = localStorage.getItem(APPEARANCE_KEY);
    if (raw === "sidebar" || raw === "modules") return raw;
  } catch {
    // ignore
  }
  return DEFAULT_LAYOUT_MODE;
}

export function saveLayoutMode(mode: AppLayoutMode) {
  try {
    localStorage.setItem(APPEARANCE_KEY, mode);
  } catch {
    // ignore quota errors
  }
}