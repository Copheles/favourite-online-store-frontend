import { Suspense, useEffect, useState } from "react";
import { Outlet, useMatch } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { LoadingState } from "@/components/shared/PageStates";
import { cn } from "@/lib/utils";
import { useAppearance } from "@/components/layout/AppearanceProvider";
import {
  desktopLayoutQuery,
  isDesktopLayoutViewport,
} from "@/lib/layoutBreakpoints";
import { PosHeader } from "./PosHeader";
import { Sidebar } from "./Sidebar";

function DashboardRouteFallback() {
  const { t } = useTranslation();
  return <LoadingState label={t("pos.common.loading")} />;
}

export function DashboardLayout() {
  const { isModulesLayout } = useAppearance();
  const saleRouteMatch = useMatch({ path: "/sale", end: true });
  const isSaleWorkspace = saleRouteMatch != null;
  const fixedHeightShell = isSaleWorkspace || !isModulesLayout;
  const [sidebarOpen, setSidebarOpen] = useState(() =>
    isDesktopLayoutViewport(),
  );

  useEffect(() => {
    const mq = window.matchMedia(desktopLayoutQuery);
    const syncSidebar = () => {
      setSidebarOpen(mq.matches);
    };
    syncSidebar();
    mq.addEventListener("change", syncSidebar);
    return () => mq.removeEventListener("change", syncSidebar);
  }, []);

  return (
    <div
      className={cn(
        "flex bg-app-gradient",
        fixedHeightShell ? "h-dvh overflow-hidden" : "min-h-dvh",
      )}
    >
      {!isModulesLayout && (
        <Sidebar
          isOpen={sidebarOpen}
          onClose={() => setSidebarOpen(false)}
        />
      )}

      <div
        className={cn(
          "flex min-w-0 flex-1 flex-col items-stretch transition-[padding-left] duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] motion-reduce:transition-none",
          !isModulesLayout &&
            (sidebarOpen
              ? "lg:pl-[var(--layout-sidebar-width)]"
              : "lg:pl-0"),
        )}
      >
        <PosHeader
          layoutMode={isModulesLayout ? "modules" : "sidebar"}
          sidebarOpen={sidebarOpen}
          onMenuToggle={() => setSidebarOpen((open) => !open)}
        />
        <main
          className={cn(
            "flex min-h-0 w-full min-w-0 flex-1 flex-col *:min-w-0 *:w-full",
            fixedHeightShell && "overflow-y-auto",
          )}
        >
          <Suspense fallback={<DashboardRouteFallback />}>
            <Outlet />
          </Suspense>
        </main>
      </div>
    </div>
  );
}