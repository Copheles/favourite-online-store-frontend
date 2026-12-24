import { useState, useCallback, useEffect } from "react";
import { NavLink, useLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { ChevronDown } from "lucide-react";
import { isDesktopLayoutViewport } from "@/lib/layoutBreakpoints";
import { cn } from "@/lib/utils";
import { useAuth } from "@/hooks/useAuth";
import { BrandLogo } from "@/components/layout/BrandLogo";
import {
  sidebarMenuSections,
  sidebarFooterItems,
  type SidebarMenuItem,
} from "@/constants/sidebar";

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
}

const itemBase =
  "group/nav relative flex h-9 w-full items-center gap-3 rounded-[9px] px-3 text-sm font-medium tracking-[-0.01em] outline-none transition-all duration-150 focus-visible:ring-2 focus-visible:ring-blue-500/40";
const itemIdle =
  "text-zinc-700 hover:bg-zinc-100 hover:text-zinc-950 dark:text-zinc-300 dark:hover:bg-white/[0.06] dark:hover:text-white";
const itemActive =
  "bg-primary font-semibold text-primary-foreground shadow-[var(--shadow-primary)] hover:bg-primary hover:text-primary-foreground";
const itemParentActive =
  "bg-zinc-100/90 font-medium text-zinc-900 hover:bg-zinc-100 dark:bg-white/[0.06] dark:text-white dark:hover:bg-white/[0.08]";

export function Sidebar({ isOpen, onClose }: SidebarProps) {
  const { t } = useTranslation();
  const location = useLocation();
  const { user } = useAuth();
  const [expandedItems, setExpandedItems] = useState<Record<string, boolean>>({});
  const [userToggled, setUserToggled] = useState<Set<string>>(new Set());

  const role = user?.role ?? "staff";

  const toggleExpand = useCallback((path: string) => {
    setUserToggled((prev) => new Set(prev).add(path));
    setExpandedItems((prev) => ({
      ...prev,
      [path]: !prev[path],
    }));
  }, []);

  const handleNavigate = useCallback(() => {
    if (!isDesktopLayoutViewport()) {
      onClose();
    }
  }, [onClose]);

  const isChildActive = useCallback(
    (children?: { path: string }[]) => {
      return children?.some((child) => location.pathname === child.path) ?? false;
    },
    [location.pathname],
  );

  // Auto-expand parents when their child route becomes active
  // (unless the user has manually toggled that parent)
  useEffect(() => {
    setExpandedItems((prev) => {
      const next = { ...prev };
      let changed = false;
      sidebarMenuSections.forEach((section) => {
        section.items.forEach((item) => {
          if (item.children && !userToggled.has(item.path)) {
            const childActive = item.children.some(
              (child) => location.pathname === child.path,
            );
            if (childActive && next[item.path] !== true) {
              next[item.path] = true;
              changed = true;
            }
          }
        });
      });
      return changed ? next : prev;
    });
  }, [location.pathname, userToggled]);

  const filteredSections = sidebarMenuSections
    .map((section) => ({
      ...section,
      items: section.items.filter(
        (item) => !item.roles || item.roles.includes(role),
      ),
    }))
    .filter((section) => section.items.length > 0);

  const renderLeaf = (item: SidebarMenuItem) => {
    const isActive = location.pathname === item.path;
    const Icon = item.icon;
    return (
      <NavLink
        to={item.path}
        onClick={handleNavigate}
        aria-current={isActive ? "page" : undefined}
        className={cn(itemBase, isActive ? itemActive : itemIdle)}
      >
        <Icon
          className={cn(
            "size-4 shrink-0 transition-colors",
            isActive
              ? "text-white"
              : "text-zinc-500 group-hover/nav:text-zinc-900 dark:text-zinc-400 dark:group-hover/nav:text-white",
          )}
          strokeWidth={1.65}
          aria-hidden
        />
        <span className="truncate">{t(item.labelKey)}</span>
      </NavLink>
    );
  };

  return (
    <>
      {/* Mobile overlay */}
      {isOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/45 backdrop-blur-sm lg:hidden"
          onClick={onClose}
        />
      )}

      {/* Sidebar */}
      <aside
        className={cn(
          "fixed left-0 top-0 z-50 flex h-full w-[var(--layout-sidebar-width)] flex-col border-r border-zinc-200/80 bg-white text-zinc-900 transition-transform duration-300 ease-in-out dark:border-zinc-800/90 dark:bg-[#1b1b1f] dark:text-zinc-100",
          isOpen ? "translate-x-0" : "-translate-x-full",
        )}
      >
        {/* Brand header — matches Modules header */}
        <div className="flex h-[var(--layout-header-height)] shrink-0 items-center border-b border-zinc-200/80 px-4 sm:px-5 dark:border-zinc-800/90">
          <BrandLogo compact={false} variant="header" />
        </div>

        {/* Menu */}
        <nav className="flex-1 overflow-y-auto px-3.5 pb-4 pt-4">
          {filteredSections.map((section, sectionIndex) => (
            <div key={section.titleKey} className={cn(sectionIndex > 0 && "mt-5")}>
              <p className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-[0.06em] text-zinc-500 dark:text-zinc-400">
                {t(section.titleKey)}
              </p>
              <ul className="space-y-1">
                {section.items.map((item) => {
                  const hasChildren = item.children && item.children.length > 0;
                  if (!hasChildren) {
                    return <li key={item.path}>{renderLeaf(item)}</li>;
                  }

                  const isExpanded = expandedItems[item.path] ?? false;
                  const isParentOfActive = isChildActive(item.children);
                  const collapsedActive = isParentOfActive && !isExpanded;
                  const Icon = item.icon;

                  return (
                    <li key={item.path}>
                      <button
                        type="button"
                        onClick={() => toggleExpand(item.path)}
                        aria-expanded={isExpanded}
                        className={cn(
                          itemBase,
                          "justify-between",
                          collapsedActive
                            ? itemActive
                            : isParentOfActive
                              ? itemParentActive
                              : itemIdle,
                        )}
                      >
                        <span className="flex min-w-0 items-center gap-3">
                          <Icon
                            className={cn(
                              "size-4 shrink-0 transition-colors",
                              collapsedActive
                                ? "text-white"
                                : isParentOfActive
                                  ? "text-primary dark:text-blue-400"
                                  : "text-zinc-500 group-hover/nav:text-zinc-900 dark:text-zinc-400 dark:group-hover/nav:text-white",
                            )}
                            strokeWidth={1.65}
                            aria-hidden
                          />
                          <span className="truncate">{t(item.labelKey)}</span>
                        </span>
                        <ChevronDown
                          className={cn(
                            "size-3.5 shrink-0 transition-transform duration-200",
                            isExpanded && "rotate-180",
                            collapsedActive
                              ? "text-white/85"
                              : isParentOfActive
                                ? "text-zinc-700 dark:text-zinc-200"
                                : "text-zinc-400 dark:text-zinc-500",
                          )}
                          strokeWidth={1.75}
                          aria-hidden
                        />
                      </button>

                      {isExpanded && (
                        <ul className="mb-1.5 ml-[20px] mt-1 space-y-0.5 border-l border-zinc-200 pl-3.5 dark:border-zinc-700/80">
                          {item.children!.map((child) => {
                            const isChildActiveItem =
                              location.pathname === child.path;
                            return (
                              <li key={child.path}>
                                <NavLink
                                  to={child.path}
                                  onClick={handleNavigate}
                                  aria-current={isChildActiveItem ? "page" : undefined}
                                  className={cn(
                                    "flex h-[34px] items-center rounded-[8px] px-3 text-[13.5px] font-medium tracking-[-0.01em] outline-none transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-blue-500/40",
                                    isChildActiveItem
                                      ? "bg-primary/12 font-semibold text-primary dark:bg-primary/20 dark:text-blue-300"
                                      : "text-zinc-600 hover:bg-zinc-100 hover:text-zinc-950 dark:text-zinc-300 dark:hover:bg-white/[0.06] dark:hover:text-white",
                                  )}
                                >
                                  <span className="truncate">{t(child.labelKey)}</span>
                                </NavLink>
                              </li>
                            );
                          })}
                        </ul>
                      )}
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </nav>

        {/* Pinned utility footer */}
        <div className="shrink-0 space-y-1 border-t border-zinc-200/80 px-3.5 py-3 dark:border-zinc-800/90">
          {sidebarFooterItems.map((item) => (
            <div key={item.path}>{renderLeaf(item)}</div>
          ))}
        </div>
      </aside>
    </>
  );
}
