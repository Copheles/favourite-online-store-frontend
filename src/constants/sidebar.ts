import type { LucideIcon } from "lucide-react";
import {
  BarChart3,
  ClipboardList,
  FolderTree,
  KeyRound,
  LayoutDashboard,
  LifeBuoy,
  Package,
  Receipt,
  Settings,
  ShoppingCart,
  Store,
  UserCog,
  Users,
} from "lucide-react";
import type { Role } from "@/types/auth";

export interface SidebarChildItem {
  labelKey: string;
  path: string;
}

export interface SidebarMenuItem {
  labelKey: string;
  path: string;
  icon: LucideIcon;
  roles?: Role[];
  children?: SidebarChildItem[];
}

export interface SidebarSection {
  titleKey: string;
  items: SidebarMenuItem[];
}

/** Roles allowed to open /sale (matches NonMonitorRoute). */
export const SIDEBAR_SALE_ROLES: Role[] = [
  "super_admin",
  "owner",
  "co_owner",
  "admin",
  "staff",
];

export const sidebarMenuSections: SidebarSection[] = [
  {
    titleKey: "sidebar.sections.operations",
    items: [
      {
        labelKey: "sidebar.menu.dashboard",
        path: "/dashboard",
        icon: LayoutDashboard,
      },
      {
        labelKey: "sidebar.menu.sales",
        path: "/sale",
        icon: ShoppingCart,
        roles: SIDEBAR_SALE_ROLES,
      },
      {
        labelKey: "sidebar.menu.orders",
        path: "/orders",
        icon: ClipboardList,
        children: [
          { labelKey: "pos.modules.currentOrder", path: "/orders" },
          {
            labelKey: "pos.modules.orderHistory",
            path: "/orders/completed",
          },
        ],
      },
    ],
  },
  {
    titleKey: "sidebar.sections.catalogFinance",
    items: [
      {
        labelKey: "pos.modules.stockList",
        path: "/stock",
        icon: Package,
      },
      {
        labelKey: "pos.modules.categories",
        path: "/categories",
        icon: FolderTree,
      },
      {
        labelKey: "pos.modules.expenses",
        path: "/expenses",
        icon: Receipt,
      },
    ],
  },
  {
    titleKey: "sidebar.sections.peopleInsights",
    items: [
      {
        labelKey: "sidebar.menu.customers",
        path: "/customers",
        icon: Users,
        children: [
          { labelKey: "pos.modules.member", path: "/customers" },
          {
            labelKey: "pos.modules.outstanding",
            path: "/customers/outstanding",
          },
        ],
      },
      {
        labelKey: "sidebar.menu.reports",
        path: "/reports/sale",
        icon: BarChart3,
        children: [
          { labelKey: "pos.modules.saleReport", path: "/reports/sale" },
          { labelKey: "pos.modules.summaryReport", path: "/reports/summary" },
        ],
      },
    ],
  },
  {
    titleKey: "sidebar.sections.administration",
    items: [
      {
        labelKey: "pos.modules.ownerIntegration",
        path: "/owner/integration",
        icon: KeyRound,
        roles: ["owner", "super_admin"],
      },
      {
        labelKey: "pos.modules.userManagement",
        path: "/users",
        icon: UserCog,
        roles: ["super_admin"],
      },
      {
        labelKey: "pos.modules.branchManagement",
        path: "/branches",
        icon: Store,
        roles: ["super_admin"],
      },
    ],
  },
];

/** Pinned utility links rendered in the sidebar footer. */
export const sidebarFooterItems: SidebarMenuItem[] = [
  {
    labelKey: "sidebar.menu.settings",
    path: "/settings",
    icon: Settings,
  },
  {
    labelKey: "sidebar.menu.helpCenter",
    path: "/help",
    icon: LifeBuoy,
  },
];
