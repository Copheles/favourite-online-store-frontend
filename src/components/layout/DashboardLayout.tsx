import { Outlet, useMatch } from "react-router-dom";
import { cn } from "@/lib/utils";
import { PosHeader } from "./PosHeader";

export function DashboardLayout() {
  const saleRouteMatch = useMatch({ path: "/sale", end: true });
  const isSaleWorkspace = saleRouteMatch != null;

  return (
    <div
      className={cn(
        "flex flex-col bg-app-gradient",
        isSaleWorkspace
          ? "h-dvh overflow-hidden"
          : "min-h-dvh",
      )}
    >
      <PosHeader />

      <main
        className={cn(
          "flex flex-1 flex-col",
          isSaleWorkspace && "min-h-0 overflow-y-auto",
        )}
      >
        <Outlet />
      </main>
    </div>
  );
}