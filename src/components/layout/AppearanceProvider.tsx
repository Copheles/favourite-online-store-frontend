import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  DEFAULT_LAYOUT_MODE,
  getStoredLayoutMode,
  saveLayoutMode,
  type AppLayoutMode,
} from "@/lib/appearanceStorage";

interface AppearanceState {
  layoutMode: AppLayoutMode;
  setLayoutMode: (mode: AppLayoutMode) => void;
  isModulesLayout: boolean;
}

const AppearanceContext = createContext<AppearanceState>({
  layoutMode: DEFAULT_LAYOUT_MODE,
  setLayoutMode: () => undefined,
  isModulesLayout: true,
});

export function AppearanceProvider({ children }: { children: ReactNode }) {
  const [layoutMode, setLayoutModeState] = useState<AppLayoutMode>(() =>
    getStoredLayoutMode(),
  );

  const setLayoutMode = useCallback((mode: AppLayoutMode) => {
    saveLayoutMode(mode);
    setLayoutModeState(mode);
  }, []);

  const value = useMemo(
    () => ({
      layoutMode,
      setLayoutMode,
      isModulesLayout: layoutMode === "modules",
    }),
    [layoutMode, setLayoutMode],
  );

  return (
    <AppearanceContext.Provider value={value}>
      {children}
    </AppearanceContext.Provider>
  );
}

export function useAppearance() {
  return useContext(AppearanceContext);
}